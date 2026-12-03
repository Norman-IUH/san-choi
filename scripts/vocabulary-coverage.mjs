import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

// Node 24 runs the catalog's TypeScript directly. Resolve its app-style relative imports here.
registerHooks({ resolve(specifier, context, next) {
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const source = new URL(specifier + ".ts", context.parentURL);
    if (existsSync(fileURLToPath(source))) return next(source.href, context);
  }
  return next(specifier, context);
} });

const { vocabularyCatalog } = await import("../lib/vocabulary-catalog.ts");
const { vocabularyBatchB2 } = await import("../lib/vocabulary-batch-b2.ts");
const { accents, dialogueClip, legacyPronunciationRepairs, pronunciationDialogues, vocabularyClip } = await import("../lib/pronunciation-samples.ts");
const { phonicsClips } = await import("../lib/phonics-samples.ts");
const { cambridgeAudioJobs } = await import("../lib/cambridge-papers.ts");
const { bankWordSchema } = await import("../lib/vocabulary-bank.ts");
const { levels, normalize } = await import("../lib/game.ts");
const expectedParts = new Set(["noun", "number", "adjective", "preposition", "adverb", "verb phrase", "verb"]);
const issues = [];
const ids = new Set();
const senses = new Set();
const batchIds = new Set();
const variants = new Map();
const spellings = new Map([["color", "colour"], ["gray", "grey"], ["yogurt", "yoghurt"], ["apologize", "apologise"]]);
const publicRoot = new URL("../public/", import.meta.url);
const fields = ["meaning", "part", "topic", "ipa", "ipa_us", "example", "example_vi", "image", "uk", "us", "related"];
const mediaFields = ["image", "uk", "us"];

function verifyAsset(path, field) {
  if (!path?.startsWith("/")) return false;
  const file = new URL(path.slice(1), publicRoot);
  if (!existsSync(file)) return false;
  if (field === "image") return true;
  const data = readFileSync(file);
  if (path.endsWith(".mp3")) {
    const offset = data.subarray(0, 3).toString() === "ID3"
      ? 10 + data.subarray(6, 10).reduce((size, byte) => (size << 7) | byte, 0) : 0;
    return data.length > offset + 4 && data[offset] === 0xff && (data[offset + 1] & 0xe0) === 0xe0;
  }
  return data.length >= 44 && data.subarray(0, 4).toString() === "RIFF" && data.subarray(8, 12).toString() === "WAVE";
}

if (!vocabularyBatchB2.source.trim() || !vocabularyBatchB2.rights.trim()) issues.push("Cần ghi nguồn và quyền dùng của lô V1.5B2.");
for (const [id, ipa, example] of vocabularyBatchB2.entries) {
  if (batchIds.has(id)) issues.push(`Mục lặp trong lô: ${id}`);
  if (!/^\/[\p{L}\p{M}ˈˌː .]+\/$/u.test(ipa) || !/^[A-Z].*[.!?]$/.test(example)) issues.push(`IPA hoặc ví dụ cần kiểm tra định dạng: ${id}`);
  batchIds.add(id);
}
for (const word of vocabularyCatalog) {
  const schema = bankWordSchema.safeParse(word);
  if (!schema.success || !expectedParts.has(word.part) || !word.meaning.trim() || !word.topic.trim()) issues.push(`Kiểm tra nghĩa, từ loại, chủ đề và schema: ${word.id}`);
  if (![word.ipa, word.ipa_us].every(ipa => ipa && /^\/[\p{L}\p{M}ˈˌː .]+\/$/u.test(ipa)) ||
    !/^[A-Z].*[.!?]$/.test(word.example) || !word.example_vi?.trim()) issues.push(`Thiếu IPA, ví dụ hoặc bản dịch hợp lệ: ${word.id}`);
  if (ids.has(word.id)) issues.push(`ID lặp: ${word.id}`);
  const sense = [word.level, normalize(word.word), normalize(word.meaning)].join("|");
  if (senses.has(sense)) issues.push(`Từ và nghĩa trùng trong cấp độ: ${word.id}`);
  const compact = normalize(word.word).replace(/[\s-]/g, "");
  const base = spellings.get(compact) ?? compact;
  if (!variants.has(base)) variants.set(base, []);
  variants.get(base).push(word.id);
  ids.add(word.id);
  senses.add(sense);
  for (const field of mediaFields) if (word[field] && !verifyAsset(word[field], field)) issues.push(`Thiếu hoặc sai tệp ${field}: ${word.id}`);
  for (const accent of accents) for (const kind of ["word", "example"]) {
    if (!verifyAsset(vocabularyClip(word.id, kind, accent), "audio")) issues.push(`Thiếu clip ${kind} ${accent}: ${word.id}`);
  }
}
for (const dialogue of pronunciationDialogues) for (const accent of accents) {
  if (!verifyAsset(dialogueClip(dialogue.id, accent), "audio")) issues.push(`Thiếu clip hội thoại ${dialogue.id} ${accent}`);
}
for (const [path] of [...phonicsClips, ...cambridgeAudioJobs, ...legacyPronunciationRepairs]) {
  if (!verifyAsset(path, "audio")) issues.push(`Thiếu clip bài luyện hoặc bài đã lưu: ${path}`);
}
for (const id of batchIds) if (!ids.has(id)) issues.push(`Mục lô không có trong danh mục: ${id}`);
if (issues.length) throw new Error(issues.join("\n"));

function coverage(label, entries) {
  const counts = fields.map(field => entries.filter(word => !!word[field]).length);
  return `| ${[label, entries.length, ...counts].join(" | ")} |`;
}
const variantGroups = [...variants.values()].filter(group => group.length > 1);
const text = [
  "# Độ phủ học liệu V1.8", "", "Tệp sinh từ danh mục và tệp media trong repo bằng `npm run vocabulary:coverage`.", "",
  "| Cấp độ | Tổng | Nghĩa VI | Từ loại | Chủ đề | IPA UK | IPA US | Ví dụ EN | Ví dụ VI | Ảnh theo từ | Audio UK | Audio US | Từ liên quan |",
  "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
  ...levels.map(level => coverage(level, vocabularyCatalog.filter(word => word.level === level))),
  coverage("Tổng", vocabularyCatalog), "",
  "Mốc V1.7 có 440 mục, 230 IPA và ví dụ, 57 cặp audio và 2 ảnh. V1.8A giữ 440 ID và thêm bốn mục theo chủ đề.", "",
  `Audio V1.8B gồm ${vocabularyCatalog.length} cặp từ, ${vocabularyCatalog.length} cặp ví dụ và ${pronunciationDialogues.length} cặp hội thoại. Các đường dẫn WAV cũ phục vụ bài đã lưu.`, "",
  `Bộ kiểm tra cũng xác minh ${phonicsClips.length} clip Phonics, ${cambridgeAudioJobs.length} clip Listening Cambridge Bộ 2 và ${legacyPronunciationRepairs.length} WAV khôi phục cho đường dẫn cũ.`, "",
  "Từ điển tranh V1.8E dùng minh họa gốc của Sân Chơi. Ba hình phương tiện mới cho Movers tạo bằng `scripts/vocabulary-v18-illustrations.py`.", "",
  "IPA bổ sung sinh bằng eSpeak NG 1.0.2 từ vựng tách riêng. Một số cách đọc đã hiệu chỉnh theo nghĩa, phần còn lại thuộc bản nháp cần giáo viên rà soát cách phát âm, trọng âm và cách đọc cụm từ. Câu ví dụ và bản dịch mới do Sân Chơi biên soạn.", "",
  `Lô B2 bổ sung ${batchIds.size} mục với IPA và ví dụ. Trạng thái duyệt của từng giáo viên được lưu trong database và hiển thị ở Thư viện → Duyệt học liệu. Bảng này đo độ phủ kỹ thuật của repo.`, "",
  `Nguồn lô B2. ${vocabularyBatchB2.source} IPA đã được hiệu chỉnh một số quy ước và cách đọc Anh–Anh sau khi tạo. ` +
    "Công cụ kiểm tra định dạng và tệp. Giáo viên xác nhận nghĩa, từ loại, chủ đề, ví dụ và phát âm bằng lượt rà soát riêng. [eSpeak NG](https://github.com/espeak-ng/espeak-ng)", "",
  `Quyền sử dụng. ${vocabularyBatchB2.rights} Ba hình nhận diện táo, sách và thước do Sân Chơi vẽ cho Listen and Choose. ` +
    "Hai ảnh liên kết sẵn trong kho thuộc bộ minh họa Sân Chơi. Audio của các bản trước giữ nguồn theo tài liệu dự án.", "",
  `Đã kiểm tra ID và nghĩa lặp chính xác trong cùng cấp độ. Có ${variantGroups.length} nhóm trùng mặt chữ hoặc biến thể chính tả để đối chiếu: ` +
    (variantGroups.map(group => group.map(id => `\`${id}\``).join(" ↔ ")).join(", ") || "không có") + ".", "",
  "Trong Duyệt học liệu, kiểm tra nghĩa, từ loại, chủ đề, IPA, câu ví dụ và clip hiện có. Lưu nhận xét cùng trạng thái Chưa duyệt, Cần chỉnh sửa hoặc Đã duyệt. Chỉnh nội dung kho riêng đưa mục về Chưa duyệt. Kiểm tra độ phủ trong repo bằng `npm run vocabulary:check`.",
].join("\n") + "\n";
const report = new URL("../docs/VOCABULARY_COVERAGE.md", import.meta.url);
if (process.argv.includes("--check")) {
  if (readFileSync(report, "utf8").replace(/\r\n/g, "\n") !== text) throw new Error("Chạy npm run vocabulary:coverage để cập nhật báo cáo.");
} else writeFileSync(report, text);
console.log(`Đã kiểm tra ${ids.size} mục từ, ${batchIds.size} mục lô B2.`);

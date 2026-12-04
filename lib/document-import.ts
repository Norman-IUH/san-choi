import { contentSchema, type Item } from "./game";
import { vocabularyItems } from "./vocabulary-import";

export const documentSize = 4 * 1024 * 1024;
export const documentTextLimit = 64_000;
export const importRowLimit = 60;
export const importColumnLimit = 26;

export const importFields = {
  prompt: ["Câu hỏi / từ", "question", "prompt", "word", "từ", "câu hỏi"],
  answer: ["Đáp án / nghĩa", "answer", "correct answer", "meaning", "nghĩa", "đáp án"],
  options: ["Phương án (dấu | hoặc xuống dòng)", "options", "choices", "phương án"],
  a: ["Phương án A", "a", "option a", "option 1", "choice 1"],
  b: ["Phương án B", "b", "option b", "option 2", "choice 2"],
  c: ["Phương án C", "c", "option c", "option 3", "choice 3"],
  d: ["Phương án D", "d", "option d", "option 4", "choice 4"],
  example: ["Ví dụ", "example", "ví dụ"],
  ipa: ["IPA", "ipa"],
  passage: ["Đoạn đọc", "passage", "reading passage", "đoạn đọc"],
};
type ImportField = keyof typeof importFields;
export type ColumnMapping = Partial<Record<ImportField, number>>;

export const importFormats = {
  "flash-cards": "Flashcards (từ vựng)", "match-up": "Match Up (từ vựng)",
  quiz: "Quiz (trắc nghiệm)", "type-answer": "Type the Answer", reading: "Reading (đoạn đọc và trắc nghiệm)",
} as const;
export type ImportFormat = keyof typeof importFormats;
export type ImportSheet = { name: string; rows: string[][]; header: boolean; passage?: string };
export type ImportRow = { prompt: string; answer: string; options: string; example: string; ipa: string };

export function checkSheet(sheet: ImportSheet) {
  if (sheet.rows.length > importRowLimit + Number(sheet.header) || sheet.rows.some(row => row.length > importColumnLimit)) {
    throw new Error(`Mỗi bảng tối đa ${importRowLimit} dòng nội dung và ${importColumnLimit} cột.`);
  }
  return sheet;
}

export function suggestColumns(header: string[]) {
  const names = header.map(name => name.normalize("NFC").trim().toLowerCase().replace(/[_-]+/g, " "));
  const map: ColumnMapping = {};
  for (const field of Object.keys(importFields) as ImportField[]) {
    const column = names.findIndex(name => importFields[field].slice(1).includes(name));
    if (column >= 0) map[field] = column;
  }
  return map;
}

export function extractTextSheet(text: string, name: string): ImportSheet {
  const source = text.replace(/\r\n?/g, "\n").trim();
  if (!source || source.length > documentTextLimit) throw new Error(`Văn bản cần từ 1 đến ${documentTextLimit.toLocaleString("vi")} ký tự.`);
  const blocks = source.split(/^(?:(?:Q(?:uestion)?(?:[ \t]+\d+)?[ \t]*[:.]|Câu(?: hỏi)?(?:[ \t]+\d+)?[ \t]*:)[ \t]*|\d+[.)][ \t]+)/gim);
  if (blocks.length > 1) {
    const rows = blocks.slice(1).map(block => {
      const [prompt, ...lines] = block.trim().split("\n");
      const answer = lines.find(line => /^(?:Answer|Đáp án)\s*:/i.test(line.trim()));
      const letterOptions = lines.filter(line => /^[A-D][.)]\s+/i.test(line.trim()));
      const textOptions = lines.find(line => /^(?:Options|Phương án)\s*:/i.test(line.trim()));
      return [prompt.trim(), answer?.slice(answer.indexOf(":") + 1).trim() ?? "",
        textOptions ? textOptions.slice(textOptions.indexOf(":") + 1).trim() : letterOptions.join("\n")];
    });
    const passage = blocks[0].trim().replace(/^(?:Passage|Đoạn đọc)\s*:\s*/i, "");
    return checkSheet({ name, rows: [["Question", "Answer", "Options"], ...rows], header: true, passage });
  }
  const lines = source.split("\n").filter(line => line.trim());
  const delimiter = ["\t", "|", " – ", " - "].find(separator => lines.every(line => line.includes(separator)));
  if (!delimiter) return { name, rows: [], header: false, passage: source.replace(/^(?:Passage|Đoạn đọc)\s*:\s*/i, "") };
  const rows = lines.map(line => line.split(delimiter).map(cell => cell.trim()));
  return checkSheet({ name, rows, header: Object.keys(suggestColumns(rows[0])).length > 0 });
}

export function mapImportRows(sheet: ImportSheet, mapping: ColumnMapping, header: boolean) {
  const rows = sheet.rows.slice(Number(header));
  const value = (row: string[], key: ImportField) => row[mapping[key] ?? -1]?.trim() ?? "";
  const mapped = rows.map(row => ({ prompt: value(row, "prompt"), answer: value(row, "answer"),
    options: [value(row, "options"), ...(["a", "b", "c", "d"] as const).map((key, i) => {
      const choice = value(row, key);
      return choice ? `${"ABCD"[i]}. ${choice}` : "";
    })].filter(Boolean).join("\n"), example: value(row, "example"), ipa: value(row, "ipa") }));
  const passages = [...new Set(rows.map(row => value(row, "passage")).filter(Boolean))];
  return { rows: mapped, passage: [sheet.passage, ...passages].filter(Boolean).join("\n\n") };
}

export function importedActivity(format: ImportFormat, rows: ImportRow[], passage: string) {
  const template = format === "reading" ? "quiz" : format;
  if (!rows.length || rows.length > importRowLimit) throw new Error("Cần từ 1 đến 60 dòng đã duyệt.");
  let items: Item[];
  if (template === "flash-cards" || template === "match-up") {
    items = vocabularyItems([["word", "meaning", "example", "ipa"], ...rows.map(row => [row.prompt, row.answer, row.example, row.ipa])]);
  } else {
    items = rows.map((row, index) => {
      const choices = row.options.split(/[|\n]/).map(text => text.trim()).filter(Boolean).map(text => {
        const label = text.match(/^([A-D])[.)]\s+/i);
        return { label: label?.[1].toUpperCase(), value: label ? text.slice(label[0].length) : text };
      });
      const rawAnswer = row.answer.trim();
      const letter = rawAnswer.match(/^([A-D])[.)]?$/i)?.[1].toUpperCase();
      const selected = choices.find(choice => choice.label && choice.label === letter) ??
        (letter && choices.every(choice => !choice.label) ? choices["ABCD".indexOf(letter)] : undefined);
      const answer = template !== "quiz" || choices.some(choice => choice.value === rawAnswer) ? rawAnswer : selected?.value ?? rawAnswer;
      if (!row.prompt.trim() || !answer) throw new Error(`Dòng ${index + 1} thiếu câu hỏi hoặc đáp án.`);
      return { version: 2, prompt: row.prompt, answers: [answer], options: template === "quiz" ? choices.map(choice => choice.value) : [],
        ...(format === "reading" && { practice: { version: 1 as const, mode: "reading-choice" as const,
          maxPlays: 0, reviewedAudio: false, showTranscript: false,
          ...(index === 0 && { stimulusKind: "passage" as const, stimulus: passage.trim() }) } }) };
    });
  }
  const parsed = contentSchema(template).safeParse(items);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const location = typeof issue.path[0] === "number" ? `Dòng ${issue.path[0] + 1} · ` : "";
    throw new Error(location + issue.message);
  }
  return { template, items: parsed.data };
}

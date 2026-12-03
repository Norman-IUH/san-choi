import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import QRCode from "qrcode";
import sharp from "sharp";
import { worksheet, canPrint, paperOptions, type PaperDocument } from "../lib/worksheet";
import { renderWorksheet, type PrintImage } from "../lib/worksheet-pdf";
import { flyerPaper } from "../lib/flyers-paper";
import { moverPaper } from "../lib/movers-paper";
import { starterPaper } from "../lib/starters-paper";
import { demoContent } from "../lib/demo";
import { templateIds } from "../lib/game";
import { cambridgeAudioJobs, cambridgeMaterial } from "../lib/cambridge-papers";
import transcripts from "../lib/cambridge-transcripts.json";

test("worksheet and teacher key use separate projections", () => {
  const item = { prompt: "Điền từ", answers: ["hidden-answer"], options: [], explanation: "private-explanation",
    english: { ipa: "/ˈtʃɪldrən/" } };
  expect(JSON.stringify(worksheet("Bài tập", "sentence", [item], "worksheet"))).not.toMatch(/hidden-answer|private-explanation/);
  expect(JSON.stringify(worksheet("Bài tập", "sentence", [item], "key"))).toMatch(/hidden-answer.*private-explanation/);
  expect(canPrint("maze-chase", [])).toBe(false);
  const crossword = demoContent("crossword");
  expect(worksheet("Ô chữ", "crossword", crossword, "worksheet").blocks[0].grid?.cells.every(cell => !cell.value)).toBe(true);
  expect(worksheet("Ô chữ", "crossword", crossword, "key").blocks[0].grid?.cells.every(cell => !!cell.value)).toBe(true);
  const wordsearch = demoContent("wordsearch");
  expect(worksheet("Tìm từ", "wordsearch", wordsearch, "key").blocks[0].grid?.cells.some(cell => cell.marked)).toBe(true);
});

test("all 34 templates produce a paper exercise and a separate key from their existing demos", () => {
  for (const template of templateIds) {
    const items = demoContent(template);
    expect(canPrint(template, items)).toBe(true);
    const student = worksheet(template, template, items, "worksheet");
    const key = worksheet(template, template, items, "key");
    expect(student.blocks.length).toBeGreaterThanOrEqual(items.length);
    expect(student.blocks).not.toEqual(key.blocks);
    expect(student.cards).toBe(template === "flash-cards");
  }
});

test("new diagram and arcade formats print the task without revealing the correct option", async () => {
  const diagram = worksheet("Sơ đồ", "labelled-diagram", demoContent("labelled-diagram"), "worksheet");
  expect(diagram.blocks[0].figures?.[0].pins).toEqual([{ id: "1", x: 22, y: 42 }]);
  const items = demoContent("airplane");
  const student = worksheet("Bài tập máy bay", "airplane", items, "worksheet");
  const key = worksheet("Bài tập máy bay", "airplane", items, "key");
  expect(student.blocks[0].text).toContain("Khoanh đáp án");
  expect(key.blocks[0].text).toBe(items[0].answers[0]);
  expect(student.blocks[1].text).toContain("A.");
  const pdf = await renderWorksheet(student, paperOptions.parse({ colour: false }));
  expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
  const folder = process.env.WORKSHEET_PDF_EVIDENCE;
  if (folder) {
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "airplane-worksheet.pdf"), pdf);
  }
});

test("all Cambridge papers have a student handout and original transcripts are teacher-only", () => {
  for (const paper of [starterPaper, moverPaper, flyerPaper]) {
    for (const skill of ["listening", "reading", "speaking"] as const) {
      const { title, template, items } = paper(skill)!;
      const student = worksheet(title, template, items, "worksheet", transcripts);
      expect(student.blocks.length).toBeGreaterThan(items.length);
      const teacher = worksheet(title, template, items, "key", transcripts);
      expect(student.blocks).not.toEqual(teacher.blocks);
      if (skill === "listening") {
        const script = worksheet(title, template, items, "transcript", transcripts);
        expect(script.blocks.every(block => !block.text?.startsWith("Chưa có"))).toBe(true);
        expect(JSON.stringify(student)).not.toContain(script.blocks[0].text);
      }
      if (skill === "speaking") expect(JSON.stringify(student)).not.toContain(items[0].practice?.starters?.teacher);
    }
  }
});

test("PDFKit renders a multi-page handout with an embedded Unicode font", async () => {
  const labels = Array.from({ length: 32 }, (_, i) => ({
    prompt: `Câu hỏi số ${i + 1} · Điền vào chỗ trống`, answers: ["secret-key"], options: [], english: { ipa: "/ˈtʃɪldrən/ /θɜːd/" },
  }));
  const versions: { name: string; doc: PaperDocument; version: "worksheet" | "key" }[] = [
    { name: "worksheet-sample", doc: worksheet("Tiếng Việt và phiên âm quốc tế", "sentence", labels, "worksheet"), version: "worksheet" },
    { name: "answer-key-sample", doc: worksheet("Tiếng Việt và phiên âm quốc tế", "sentence", labels, "key"), version: "key" },
  ];
  const folder = process.env.WORKSHEET_PDF_EVIDENCE;
  if (folder) mkdirSync(folder, { recursive: true });
  for (const { name, doc, version } of versions) {
    const pdf = await renderWorksheet(doc, paperOptions.parse({ version, colour: false, fontSize: "16" }));
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    const objects = pdf.toString("latin1");
    expect(objects.match(/\/Type \/Page\b/g)?.length).toBeGreaterThan(1);
    expect(objects).toContain("/FontFile2");
    if (folder) writeFileSync(join(folder, name + ".pdf"), pdf);
  }
});

test("real mixed Cambridge material prints with original illustrations, IPA, private key and QR", async () => {
  const paper = cambridgeMaterial("flyers", "reading", undefined, "2")!;
  const listening = cambridgeMaterial("flyers", "listening", 1, "2")!;
  const scripts = Object.fromEntries(cambridgeAudioJobs.map(([path, script]) => [path, script]));
  const student = worksheet(paper.title, paper.template, paper.items, "worksheet", scripts);
  student.blocks.push({ heading: "Ôn phát âm và mở bài trực tuyến", text: "children /ˈtʃɪldrən/ · third /θɜːd/",
    figures: [{ path: "qr", label: "Quét mã bằng camera để mở bài luyện." }] });
  const key = worksheet(paper.title, paper.template, paper.items, "key", scripts);
  const transcript = worksheet(listening.title, listening.template, listening.items, "transcript", scripts);
  const longTranscript = { ...transcript, blocks: [{ heading: "Bản nghe đầy đủ", text: cambridgeAudioJobs
    .filter(([path]) => path.startsWith("/audio/flyers/"))
    .map(([, script]) => script).join("\n\n") }] };
  expect(student.blocks.some(block => block.figures?.some(figure => figure.path !== "qr"))).toBe(true);
  expect(JSON.stringify(student)).not.toContain(transcript.blocks[0].text);
  const images = new Map<string, PrintImage>();
  const figures = new Set(student.blocks.flatMap(block => block.figures?.map(figure => figure.path) ?? []));
  for (const path of figures) {
    const source = path === "qr" ? await QRCode.toBuffer("https://example.test/samples/cambridge-flyers", { width: 512 })
      : readFileSync(join("public", path));
    const { data, info } = await sharp(source).resize({ width: 900, withoutEnlargement: true }).png().toBuffer({ resolveWithObject: true });
    images.set(path, { bytes: data, width: info.width, height: info.height });
  }
  const folder = process.env.WORKSHEET_PDF_EVIDENCE;
  if (folder) mkdirSync(folder, { recursive: true });
  for (const [version, document] of [["worksheet", student], ["key", key], ["transcript", transcript]] as const) {
    const pdf = await renderWorksheet(document, paperOptions.parse({ version, title: "Bờ biển và những chuyến đi",
      instructions: version === "worksheet" ? "Đọc kỹ yêu cầu mỗi phần. Viết rõ đáp án vào dòng trống." : "" }), images);
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    const objects = pdf.toString("latin1");
    expect(objects).toContain("/FontFile2");
    if (version === "worksheet") expect(objects.match(/\/Subtype \/Image\b/g)?.length).toBeGreaterThan(1);
    if (folder) writeFileSync(join(folder, `flyers-${version}.pdf`), pdf);
  }
  const long = await renderWorksheet(longTranscript, paperOptions.parse({ fontSize: "16", version: "transcript" }));
  expect(long.toString("latin1").match(/\/Type \/Page\b/g)?.length).toBeGreaterThan(1);
  if (folder) writeFileSync(join(folder, "flyers-long-transcript.pdf"), long);
});

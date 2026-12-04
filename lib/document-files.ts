import { checkSheet, documentSize, documentTextLimit, extractTextSheet, importColumnLimit, type ImportSheet } from "./document-import";
import { readCsvRows } from "./vocabulary-import";

const decode = (input: Uint8Array) => new TextDecoder("utf-8", { fatal: true }).decode(input);

async function officeXml(bytes: Uint8Array, extension: "docx" | "xlsx") {
  const { unzipSync } = await import("fflate");
  let unpacked = 0;
  let count = 0;
  return unzipSync(bytes, { filter: entry => {
    unpacked += entry.originalSize;
    count += 1;
    if (count > 200 || unpacked > 16 * 1024 * 1024 || entry.size > bytes.length) {
      throw new Error("Tài liệu Office chứa quá nhiều dữ liệu sau khi giải nén.");
    }
    return extension === "docx" ? entry.name === "word/document.xml" : /\.xml$/i.test(entry.name);
  } });
}

async function readWord(bytes: Uint8Array, name: string): Promise<ImportSheet[]> {
  const zip = await officeXml(bytes, "docx");
  const main = zip["word/document.xml"];
  if (!main) throw new Error("Tệp DOCX thiếu nội dung chính.");
  const xml = decode(main);
  if (/<!DOCTYPE\b/i.test(xml)) throw new Error("DOCX có khai báo XML chưa hỗ trợ.");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const body = doc.getElementsByTagNameNS("*", "body")[0];
  if (!body || doc.querySelector("parsererror")) throw new Error("Tệp DOCX có XML không hợp lệ.");
  const elementText = (node: Element) => Array.from(node.getElementsByTagNameNS("*", "t"), child => child.textContent).join("");
  const passages: string[] = [];
  const tables: ImportSheet[] = [];
  for (const node of body.children) {
    if (node.localName === "p") passages.push(elementText(node));
    if (node.localName === "tbl") {
      const rows = Array.from(node.children).filter(row => row.localName === "tr").map(row =>
        Array.from(row.children).filter(cell => cell.localName === "tc").map(cell =>
          Array.from(cell.children).filter(paragraph => paragraph.localName === "p").map(elementText).join("\n").trim()));
      if (rows.length) tables.push(checkSheet({ name: `Bảng ${tables.length + 1}`, rows, header: true }));
    }
  }
  if (tables.length > 12) throw new Error("DOCX hỗ trợ tối đa 12 bảng.");
  const prose = passages.join("\n").trim();
  if (prose) tables.push(extractTextSheet(prose, "Văn bản trong DOCX"));
  if (!tables.length) throw new Error(`${name} không có văn bản hoặc bảng để nhập.`);
  return tables;
}

async function readWorkbook(bytes: Uint8Array): Promise<ImportSheet[]> {
  const archive = await officeXml(bytes, "xlsx");
  if (!archive["xl/workbook.xml"]) throw new Error("Tệp XLSX thiếu workbook.");
  for (const value of Object.values(archive)) {
    const xml = decode(value);
    if (/<!DOCTYPE\b/i.test(xml)) throw new Error("XLSX có khai báo XML chưa hỗ trợ.");
    if (!/<(?:[\w.-]+:)?worksheet\b/.test(xml)) continue;
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    if (doc.querySelector("parsererror")) throw new Error("XLSX có sheet với XML không hợp lệ.");
    for (const cell of doc.getElementsByTagNameNS("*", "c")) {
      const address = cell.getAttribute("r")?.match(/^([A-Z])(\d+)$/i);
      if (!address || Number(address[2]) > 500) throw new Error(`Chỉ đọc vùng A–${String.fromCharCode(64 + importColumnLimit)} và 500 dòng đầu của mỗi sheet.`);
    }
  }
  const { default: readXlsxFile } = await import("read-excel-file/browser");
  const sheets = await readXlsxFile(bytes);
  if (!sheets.length || sheets.length > 12) throw new Error("XLSX cần từ 1 đến 12 sheet.");
  return sheets.map(({ sheet, data }) => ({ name: sheet, header: true,
    rows: data.map(row => row.map(cell => cell instanceof Date ? cell.toISOString().slice(0, 10) : String(cell ?? "").trim())) }));
}

async function readPdf(bytes: Uint8Array, name: string) {
  if (String.fromCharCode(...bytes.subarray(0, 5)) !== "%PDF-") throw new Error("Tệp PDF không hợp lệ.");
  const { getDocument, PDFWorker } = await import("pdfjs-dist");
  const port = new Worker(new URL("../node_modules/pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
  const worker = PDFWorker.create({ port });
  const task = getDocument({ data: bytes, worker, useWasm: false, stopAtErrors: true, verbosity: 0 });
  let deadline: ReturnType<typeof setTimeout> | undefined;
  const read = async () => {
    const pdf = await task.promise;
    if (pdf.numPages > 30) throw new Error("PDF hỗ trợ tối đa 30 trang.");
    let source = "";
    let emptyPages = 0;
    for (let index = 1; index <= pdf.numPages; index++) {
      const page = await pdf.getPage(index);
      const content = await page.getTextContent();
      let text = "";
      let previousY: number | undefined;
      for (const line of content.items) {
        if (!("str" in line)) continue;
        const y: number = line.transform[5];
        if (previousY !== undefined && Math.abs(previousY - y) > 2 && !text.endsWith("\n")) text += "\n";
        text += line.str + (line.hasEOL ? "\n" : " ");
        previousY = y;
        if (source.length + text.length > documentTextLimit) throw new Error("PDF có quá nhiều văn bản.");
      }
      page.cleanup();
      if (!text.trim()) emptyPages += 1;
      source += text.trim() + "\n\n";
    }
    if (!source.trim()) throw new Error("PDF không có lớp chữ. Với bản scan, hãy dùng bản có văn bản hoặc dán nội dung đã trích xuất.");
    return { sheets: [extractTextSheet(source, name)], warning: emptyPages ? `Bỏ qua ${emptyPages} trang PDF không có lớp chữ.` : "" };
  };
  try {
    return await Promise.race([read(), new Promise<never>((_, reject) => {
      const interrupted = () => reject(new Error("Không khởi động được trình đọc PDF."));
      port.addEventListener("error", interrupted, { once: true });
      deadline = setTimeout(() => reject(new Error("PDF không xử lý kịp. Hãy chia tài liệu thành phần nhỏ hơn.")), 15_000);
    })]);
  } catch (error) {
    if (error instanceof Error && error.name === "PasswordException") throw new Error("Hãy mở khóa PDF trước khi nhập.");
    throw error;
  } finally {
    clearTimeout(deadline);
    // Destroying the PDF task can wait on a worker that has stopped responding.
    void task.destroy().catch(() => undefined);
    worker.destroy();
    port.terminate();
  }
}

export async function readDocument(file: File): Promise<{ sheets: ImportSheet[]; warning: string }> {
  if (!file.size || file.size > documentSize) throw new Error("Tệp cần có nội dung và tối đa 4 MiB.");
  const extension = file.name.split(".").at(-1)?.toLowerCase();
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (extension === "pdf") return readPdf(bytes, file.name);
  if (extension === "docx" || extension === "xlsx") {
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error("Tệp Office không hợp lệ.");
    return { sheets: extension === "xlsx" ? await readWorkbook(bytes) : await readWord(bytes, file.name), warning: "" };
  }
  if (extension === "csv" || extension === "txt") {
    const text = decode(bytes);
    if (text.includes("\0") || text.length > documentTextLimit) throw new Error("Tệp cần là văn bản UTF-8 tối đa 64.000 ký tự.");
    const sheet = extension === "csv" ? checkSheet({ name: file.name, header: true, rows: await readCsvRows(text, 12_000) }) :
      extractTextSheet(text, file.name);
    return { sheets: [sheet], warning: "" };
  }
  throw new Error("Chọn DOCX, XLSX, CSV, PDF hoặc TXT.");
}

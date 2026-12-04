import { expect, test, type Page } from "@playwright/test";
import { strToU8, zipSync } from "fflate";
import PDFDocument from "pdfkit";
import writeXlsxFile from "write-excel-file/node";

const path = "/activities/import";
const picker = (page: Page) => page.getByLabel("Chọn tệp (DOCX, XLSX, CSV, PDF hoặc TXT)");
const preview = (page: Page) => page.getByRole("region", { name: "Duyệt nội dung" });
const importAlert = (page: Page) => page.getByRole("main").getByRole("alert");

async function pdfBytes(text?: string) {
  const pdf = new PDFDocument();
  const parts: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    pdf.on("data", part => parts.push(part));
    pdf.once("end", () => resolve(Buffer.concat(parts)));
    pdf.once("error", reject);
  });
  if (text) pdf.text(text);
  else pdf.rect(40, 40, 120, 100).fill("black");
  pdf.end();
  return done;
}

test.beforeEach(async ({ context, baseURL }) => {
  const cookie = process.env.RANDOMIZER_FIXTURE_COOKIE;
  test.skip(!cookie, "Requires the loopback teacher fixture.");
  await context.addCookies([{ name: "sb-127-auth-token", value: cookie!, url: baseURL!, sameSite: "Lax" }]);
});

test("teachers import customized CSV columns, repair a row and save from the existing editor", async ({ page, browser, baseURL }) => {
  const guest = await browser.newContext();
  try {
    const signedOut = await guest.newPage();
    await signedOut.goto(new URL(path, baseURL).href);
    await expect(signedOut).toHaveURL(/\/login/);
  } finally { await guest.close(); }
  await page.goto("/activities/new");
  await page.getByRole("navigation", { name: "Cách tạo hoạt động" }).getByRole("link", { name: /^Nhập tài liệu/ }).click();
  await expect(picker(page)).toBeEnabled();
  await picker(page).setInputFiles({ name: "Lớp mẫu.csv", mimeType: "text/csv",
    buffer: Buffer.from("English,Vietnamese\n`spoon,thìa\nbook,") });
  await page.getByRole("combobox", { name: "Câu hỏi / từ", exact: true }).selectOption("0");
  await page.getByRole("combobox", { name: "Đáp án / nghĩa", exact: true }).selectOption("1");
  await page.getByRole("button", { name: "Xem trước nội dung" }).click();
  await preview(page).getByLabel("Câu hỏi / từ").first().fill("spoon");
  await page.getByRole("button", { name: "Mở trình soạn" }).click();
  await expect(importAlert(page)).toContainText("Dòng dữ liệu 2");
  await preview(page).getByLabel("Đáp án / nghĩa").nth(1).fill("quyển sách");
  await page.getByRole("button", { name: "Mở trình soạn" }).click();
  await expect(page.getByLabel("Tên hoạt động", { exact: true })).toHaveValue("Lớp mẫu");
  await page.getByLabel("Tên hoạt động", { exact: true }).fill("Lớp mẫu đã sửa");
  await page.reload();
  await page.getByRole("button", { name: "Tiếp tục soạn" }).click();
  await expect(page.getByLabel("Tên hoạt động", { exact: true })).toHaveValue("Lớp mẫu đã sửa");
  await page.locator('button[value="publish"]').click();
  await expect(page.getByRole("status").filter({ hasText: "Đã lưu thay đổi" })).toBeVisible();
  await expect(page.locator("#activity-play").getByRole("heading", { name: "Lớp mẫu đã sửa" })).toBeVisible();
});

test("the teacher can select an XLSX sheet and import a DOCX table", async ({ page }) => {
  await page.goto(path);
  await expect(picker(page)).toBeEnabled();
  const xlsx = await writeXlsxFile([
    { sheet: "First", data: [["word", "meaning"], ["cat", "mèo"]] },
    { sheet: "Second", data: [["word", "meaning"], ["kite", "diều"]] },
  ]).toBuffer();
  await picker(page).setInputFiles({ name: "Sheets.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: xlsx });
  await page.getByRole("combobox", { name: "Bảng hoặc sheet" }).selectOption({ label: "Second" });
  await page.getByRole("button", { name: "Xem trước nội dung" }).click();
  await expect(preview(page).getByLabel("Câu hỏi / từ")).toHaveValue("kite");

  const table = [["word", "meaning"], ["bell", "chuông"]].map(row => `<w:tr>${row.map(cell =>
    `<w:tc><w:p><w:r><w:t>${cell}</w:t></w:r></w:p></w:tc>`).join("")}</w:tr>`).join("");
  const xml = `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:tbl>${table}</w:tbl></w:body></w:document>`;
  const docx = Buffer.from(zipSync({ "word/document.xml": strToU8(xml) }));
  await picker(page).setInputFiles({ name: "Words.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: docx });
  await page.getByRole("button", { name: "Xem trước nội dung" }).click();
  await expect(preview(page).getByLabel("Đáp án / nghĩa")).toHaveValue("chuông");
});

test("extracts a text PDF, rejects a PDF without text and recovers with TXT or pasted text", async ({ page }) => {
  await page.goto(path);
  await expect(picker(page)).toBeEnabled();
  await picker(page).setInputFiles({ name: "Passage.pdf", mimeType: "application/pdf", buffer: await pdfBytes("Mina took a map to school.") });
  await page.getByRole("button", { name: "Xem trước nội dung" }).click();
  await expect(preview(page).getByLabel("Đoạn đọc")).toHaveValue("Mina took a map to school.");
  await picker(page).setInputFiles({ name: "Scan.pdf", mimeType: "application/pdf", buffer: await pdfBytes() });
  await expect(importAlert(page)).toContainText("không có lớp chữ");
  await picker(page).setInputFiles({ name: "Broken.docx", mimeType: "application/octet-stream", buffer: Buffer.from("not a DOCX") });
  await expect(importAlert(page)).toContainText("Office không hợp lệ");
  await picker(page).setInputFiles({ name: "Large.txt", mimeType: "text/plain", buffer: Buffer.alloc(4 * 1024 * 1024 + 1) });
  await expect(importAlert(page)).toContainText("tối đa 4 MiB");
  await picker(page).setInputFiles({ name: "Words.txt", mimeType: "text/plain", buffer: Buffer.from("word | meaning\napple | táo") });
  await page.getByRole("button", { name: "Xem trước nội dung" }).click();
  await expect(preview(page).getByLabel("Đáp án / nghĩa")).toHaveValue("táo");
  await page.getByLabel("Dán văn bản").fill("Question: Which is a colour?\nA. Red\nB. Cat\nAnswer: A");
  await page.getByRole("button", { name: "Đọc văn bản" }).click();
  await page.getByRole("button", { name: "Xem trước nội dung" }).click();
  await page.getByRole("button", { name: "Mở trình soạn" }).click();
  await expect(page.getByLabel("Tên hoạt động", { exact: true })).toHaveValue("Hoạt động nhập từ văn bản");
});

import { expect, test } from "@playwright/test";
import { vocabularyWorkbook } from "../../lib/vocabulary-workbook";
import { vocabularyCatalog } from "../../lib/vocabulary-catalog";
import { readVocabularyRows } from "../../lib/vocabulary-import";

test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Dùng fixture loopback.");

test("teacher imports and exports English content and opens an activity draft", async ({ page, context, baseURL }, testInfo) => {
  const xlsx = "/library/export?format=xlsx";
  expect((await page.request.get(xlsx, { maxRedirects: 0 })).ok()).toBe(false);
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  const name = "sample " + testInfo.project.name;
  const word = { ...vocabularyCatalog[0], word: name, topic: "Fixture", related: "=2+3" };
  const bytes = await vocabularyWorkbook([word]).toBuffer();
  await page.goto("/library");
  await page.getByText("Nhập CSV hoặc XLSX", { exact: true }).click();
  await page.getByLabel("Chủ đề mặc định").fill("Fixture");
  await page.getByLabel("Tệp từ vựng").setInputFiles({
    name: "fixture.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: bytes,
  });
  await page.getByRole("button", { name: "Nhập từ vựng", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Đã nhập từ mới" })).toBeVisible();
  await page.getByRole("link", { name: "Duyệt học liệu", exact: true }).click();
  const search = page.getByRole("searchbox", { name: "Từ hoặc nghĩa", exact: true });
  await expect(search).toHaveAttribute("name", "q");
  await search.fill(name);
  await expect(search).toHaveValue(name);
  await page.getByRole("button", { name: "Lọc học liệu" }).click();
  const entry = page.locator("article").filter({ has: page.getByRole("heading", { name, exact: true }) });
  await expect(entry.locator("strong")).toHaveText("Chưa duyệt");
  await entry.getByRole("button", { name: "Cần chỉnh sửa", exact: true }).click();
  await expect(entry.locator("strong")).toHaveText("Cần chỉnh sửa");
  await entry.getByRole("button", { name: "Đã duyệt", exact: true }).click();
  await expect(entry.locator("strong")).toHaveText("Đã duyệt");
  await expect(page.getByRole("heading", { name: "Độ phủ và trạng thái duyệt" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("teacher-review.png"), fullPage: true, animations: "disabled" });
  const response = await page.request.get(xlsx);
  expect(response.headers()["cache-control"]).toBe("private, no-store");
  const rows = await readVocabularyRows(new File([new Uint8Array(await response.body())], "export.xlsx"));
  const saved = rows.find(row => row[0] === name);
  expect(saved).toContain("=2+3");
  expect(saved).toContain(word.example_vi);
  expect(await (await page.request.get("/library/export")).text()).toContain("'=2+3");
  await page.goto("/samples/learning/dictation");
  await page.getByRole("link", { name: "Soạn từ bài mẫu" }).click();
  await expect(page.getByLabel("Tên hoạt động")).toHaveValue("Nghe và viết câu");
  await expect(page.getByRole("button", { name: "Xuất bản", exact: true })).toBeVisible();
});

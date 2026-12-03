import { expect, test } from "@playwright/test";

test("the picture dictionary switches levels and loads original transport media", async ({ page }, testInfo) => {
  await page.goto("/samples/learning");
  await page.getByRole("link", { name: "Từ điển tranh" }).click();
  await page.getByRole("link", { name: "A1 Movers", exact: true }).click();
  const card = page.locator("article").filter({ has: page.getByRole("heading", { name: "tram", exact: true }) });
  await expect(card.getByText("xe điện mặt đất")).toBeVisible();
  await expect.poll(() => card.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await card.getByText("Ví dụ và phát âm", { exact: true }).click();
  await expect(card.getByText("The tram stops in front of the library.")).toBeVisible();
  await card.getByRole("button", { name: "Nghe từ" }).click();
  await expect.poll(() => card.locator("audio").evaluate((audio: HTMLAudioElement) => audio.currentTime)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("picture-dictionary.png"), fullPage: true, animations: "disabled" });
});

test("a forgotten word stays in the local review queue after reload", async ({ page }, testInfo) => {
  await page.goto("/samples/learning/review");
  await page.getByRole("button", { name: "Bắt đầu ôn" }).click();
  await expect(page.getByRole("heading", { name: "book", exact: true })).toBeVisible();
  await expect(page.getByText("quyển sách", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Hiện nghĩa" }).press("Enter");
  await expect(page.getByText("quyển sách", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Chưa nhớ" }).click();
  await expect(page.getByRole("status")).toContainText("10 phút");
  await page.reload();
  await page.getByRole("checkbox", { name: "Chỉ ôn từ chưa nhớ" }).check();
  await page.getByRole("button", { name: "Bắt đầu ôn" }).click();
  await expect(page.getByRole("heading", { name: "book", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Hiện nghĩa" }).click();
  await page.screenshot({ path: testInfo.outputPath("vocabulary-review.png"), fullPage: true, animations: "disabled" });
  await page.getByRole("button", { name: "Đã nhớ lần này" }).click();
  await expect(page.getByRole("heading", { name: "Đã hết thẻ trong lượt ôn" })).toBeVisible();
});

test("dictation plays a real clip and reviews a missed sentence in fullscreen", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/samples/learning/dictation");
  await page.getByRole("button", { name: "Bắt đầu", exact: true }).click();
  await page.getByRole("button", { name: "Toàn màn hình", exact: true }).click();
  await expect(page.getByRole("button", { name: "Thoát toàn màn hình", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Nghe", exact: true }).click();
  await expect.poll(() => page.locator(".practice-round audio").evaluate((audio: HTMLAudioElement) => audio.currentTime)).toBeGreaterThan(0);
  await page.getByRole("textbox", { name: "Câu trả lời" }).fill("I put a carrot in the soup");
  await page.getByRole("button", { name: "Tiếp theo", exact: true }).click();
  await page.getByRole("textbox", { name: "Câu trả lời" }).fill("wrong");
  await page.getByRole("button", { name: "Tiếp theo", exact: true }).click();
  await page.getByRole("button", { name: "Nộp và để trống" }).click();
  await expect(page.getByText("1/3 điểm", { exact: true })).toBeVisible();
  await page.getByText("Xem lại câu sai (2)", { exact: true }).click();
  await expect(page.getByText(/We can see the sky through the window/)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("dictation-review.png"), fullPage: true, animations: "disabled" });
});

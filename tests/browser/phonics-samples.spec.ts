import { expect, test } from "@playwright/test";
import { phonicsLessonIds, phonicsSample } from "../../lib/phonics-samples";

test("phonics lessons load clips, build a word and show feedback for a wrong response", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/samples/phonics");
  for (const mode of phonicsLessonIds) {
    await expect(page.getByRole("link", { name: `Luyện ${phonicsSample(mode).title} · 2 câu`, exact: true })).toBeVisible();
  }
  await page.getByRole("link", { name: "Luyện Blending · 2 câu" }).click();
  await expect(page.getByRole("link", { name: "Dùng mẫu trong Editor" })).toHaveAttribute("href", "/activities/new?practice=blending");
  await page.getByRole("button", { name: "Bắt đầu", exact: true }).click();
  await page.getByRole("button", { name: "Nghe", exact: true }).click();
  await expect.poll(() => page.locator(".practice-round audio").evaluate((element: HTMLAudioElement) => element.currentTime)).toBeGreaterThan(0);
  const go = page.getByRole("button", { name: "Tiếp theo", exact: true });
  await page.getByRole("button", { name: "a", exact: true }).press("Enter");
  await expect(go).toBeDisabled();
  await page.getByRole("button", { name: "Bỏ nhóm chữ cuối" }).click();
  for (const letter of ["c", "a", "t"]) await page.getByRole("button", { name: letter, exact: true }).click();
  await expect(page.getByLabel("Từ đang ghép")).toHaveText("cat");
  await page.screenshot({ path: testInfo.outputPath("phonics.png"), fullPage: true, animations: "disabled" });
  await go.click();
  for (const letter of ["sh", "i", "f"]) await page.getByRole("button", { name: letter, exact: true }).click();
  await page.getByRole("button", { name: "Hoàn thành", exact: true }).click();
  await expect(page.getByText("1/2 điểm", { exact: true })).toBeVisible();
  await page.getByText("Xem lại câu sai (1)", { exact: true }).click();
  await expect(page.getByText("fish", { exact: false }).last()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

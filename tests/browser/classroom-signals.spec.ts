import { expect, test } from "@playwright/test";

test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Dùng fixture loopback.");

test("signals keep each custom message, have a clock and work with keyboard in fullscreen", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/teaching/tools/signals");
  await expect(page.locator("time")).toHaveText(/\d\d:\d\d/);
  await expect(page.getByRole("status")).toContainText("Giữ yên lặng");
  await page.getByText("Cài đặt tín hiệu").click();
  await expect(page.getByLabel("Âm báo", { exact: true })).toHaveValue("off");
  await page.getByRole("button", { name: "Thảo luận nhóm", exact: true }).press("Enter");
  await page.getByLabel("Thông điệp").fill("Thảo luận bằng tiếng Anh");
  await expect(page.getByRole("status")).toContainText("Thảo luận bằng tiếng Anh");
  await page.getByRole("button", { name: "Làm bài", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Bắt đầu làm bài.");
  await page.getByRole("button", { name: "Thảo luận nhóm", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Thảo luận bằng tiếng Anh");
  await page.getByRole("button", { name: "Toàn màn hình", exact: true }).click();
  await expect(page.getByRole("button", { name: "Thoát toàn màn hình" })).toBeFocused();
  await page.getByRole("button", { name: "Nghỉ giải lao", exact: true }).press("Enter");
  await expect(page.getByRole("status")).toContainText("Đến giờ nghỉ giải lao.");
  await page.screenshot({ path: info.outputPath("signals.png"), scale: "css", caret: "initial" });
});

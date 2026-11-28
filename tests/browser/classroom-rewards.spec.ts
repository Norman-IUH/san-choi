import { expect, test } from "@playwright/test";

test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Dùng fixture loopback.");

test("rewards only add points and can present opt-in effects without the board", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/teaching/tools/rewards");
  await expect(page.getByRole("button", { name: "Tuyệt vời", exact: true })).toBeDisabled();
  await page.getByLabel("Tên để khen").fill("Nhóm Cầu vồng");
  await page.getByLabel("Đối tượng", { exact: true }).selectOption("team");
  await page.getByRole("button", { name: "Thêm vào bảng khen" }).click();
  await page.getByLabel("Điểm khen mỗi lượt").fill("-1");
  const award = page.getByRole("button", { name: "Khen Nhóm Cầu vồng · 1" });
  await expect(award).toBeDisabled();
  await page.getByLabel("Điểm khen mỗi lượt").fill("3");
  await page.getByLabel("Hiệu ứng", { exact: true }).selectOption("medal");
  await page.getByLabel("Bật chuyển động").check();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await award.press("Enter");
  await expect(page.getByText("Đội · Nhóm Cầu vồng · 3 điểm")).toBeVisible();
  await expect(page.locator(".reward-mark")).toHaveCSS("animation-name", "none");
  await page.getByRole("button", { name: "Chỉ trình chiếu lời khen" }).click();
  await expect(page.getByRole("heading", { name: "Bảng khen", exact: true })).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText("Nhóm Cầu vồng");
  await page.screenshot({ path: info.outputPath("rewards.png"), scale: "css", caret: "initial" });
});

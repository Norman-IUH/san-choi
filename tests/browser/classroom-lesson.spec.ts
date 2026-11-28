import { expect, test } from "@playwright/test";

test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Dùng fixture loopback.");

test("lesson saves tool steps and preserves a rolled result across steps and fullscreen", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/library/new");
  await page.getByLabel("Tên giáo án").fill("Tiết học có công cụ");
  await page.getByLabel("Chủ đề").fill("Lớp học");
  await page.getByLabel("Unit", { exact: true }).fill("Unit 1");
  const choice = page.getByLabel("Công cụ lớp học", { exact: true });
  await choice.selectOption("dice");
  await page.getByRole("button", { name: "Thêm công cụ", exact: true }).click();
  await choice.selectOption("timer");
  await page.getByRole("button", { name: "Thêm công cụ", exact: true }).click();
  await page.getByRole("button", { name: "Lưu giáo án", exact: true }).click();
  await expect(page.getByText("Đã lưu giáo án.")).toBeVisible();
  await page.getByRole("link", { name: "Trình chiếu", exact: true }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  const roll = page.getByRole("button", { name: "Tung xúc xắc" });
  await roll.click();
  const result = page.locator("[data-face]");
  await expect(result).toHaveCount(1);
  const face = await result.getAttribute("data-face");
  await page.getByRole("button", { name: "Bước tiếp theo" }).click();
  await expect(page.getByRole("timer")).toHaveText("05:00");
  await page.getByRole("button", { name: "Bước trước" }).click();
  await expect(result).toHaveAttribute("data-face", face!);
  await page.getByRole("button", { name: "Toàn màn hình", exact: true }).click();
  await expect(result).toHaveAttribute("data-face", face!);
  await page.screenshot({ path: info.outputPath("lesson-presentation.png"), scale: "css", caret: "initial" });
});

import { expect, test } from "@playwright/test";

test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Dùng fixture loopback.");

test("catalog groups all routes and keeps favorites with accent-insensitive search", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/teaching/randomizer");
  await expect(page.getByRole("list", { name: "Công cụ chọn ngẫu nhiên" }).getByRole("link")).toHaveCount(5);
  await expect(page.getByRole("list", { name: "Quản lý lớp học" }).getByRole("link")).toHaveCount(6);
  await expect(page.getByRole("list", { name: "Tương tác trong lớp" }).getByRole("link")).toHaveCount(4);
  await page.screenshot({ path: info.outputPath("classroom-catalog.png"), scale: "css", caret: "initial", fullPage: true });
  const input = page.getByRole("searchbox", { name: "Tìm công cụ" });
  await input.fill("dong ho");
  const timer = page.getByRole("button", { name: "Yêu thích Đồng hồ lớp học", exact: true });
  await expect(timer).toBeVisible();
  await expect(page.getByRole("link", { name: "Mở vòng quay" })).toHaveCount(0);
  await timer.click();
  await input.clear();
  await expect(page.getByRole("navigation", { name: "Truy cập nhanh" }).getByRole("link", { name: "Đồng hồ lớp học" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("navigation", { name: "Truy cập nhanh" })).toBeVisible();
  await page.getByLabel("Danh mục", { exact: true }).selectOption("favorites");
  await expect(page.getByRole("link", { name: "Mở vòng quay" })).toHaveCount(0);
  await expect(timer).toHaveAttribute("aria-pressed", "true");
  await timer.click();
  await expect(page.getByText("Chưa có công cụ yêu thích.")).toBeVisible();
  await page.getByLabel("Danh mục", { exact: true }).selectOption("interactive");
  await expect(page.getByRole("link", { name: "Tạo giáo án trình chiếu" })).toHaveAttribute("href", "/library/new");
  await input.fill("không tồn tại qzx");
  await expect(page.getByText("Không tìm thấy công cụ phù hợp.")).toBeVisible();
  expect(await page.locator("body").evaluate(body => body.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});

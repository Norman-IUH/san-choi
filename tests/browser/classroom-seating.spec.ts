import { expect, test } from "@playwright/test";

test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Dùng fixture loopback.");

test("seating skips absent students and supports keyboard swap, lock, undo and export", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/teaching/tools/seating");
  if (page.viewportSize()!.width <= 760) await page.getByText("Danh sách tham gia", { exact: true }).tap();
  await page.getByRole("textbox", { name: "Tên người tham gia, mỗi dòng một tên" }).fill("Minh\nMinh\nÁnh\nBình");
  await page.getByRole("button", { name: "Thêm tên", exact: true }).click();
  await page.getByRole("button", { name: "Đánh dấu vắng Bình", exact: true }).click();
  if (page.viewportSize()!.width <= 760) await page.getByText("Danh sách tham gia", { exact: true }).tap();
  await page.getByLabel("Số hàng").fill("2");
  await page.getByLabel("Số cột").fill("2");
  await page.getByRole("button", { name: "Xếp chỗ ngẫu nhiên" }).click();
  const seat1 = page.locator("[data-seat='1']");
  const seat2 = page.locator("[data-seat='2']");
  await expect(page.locator("[data-student-id]")).toHaveCount(3);
  const original = (await seat1.getAttribute("data-student-id"))!;
  const other = (await seat2.getAttribute("data-student-id"))!;
  await seat1.getByRole("button").press("Enter");
  await seat2.getByRole("button").press("Enter");
  await expect(seat1).toHaveAttribute("data-student-id", other);
  await page.getByRole("button", { name: "Hoàn tác sơ đồ" }).click();
  await expect(seat1).toHaveAttribute("data-student-id", original);
  if (info.project.name === "desktop") {
    await seat1.dragTo(seat2);
    await expect(seat1).toHaveAttribute("data-student-id", other);
    await page.getByRole("button", { name: "Hoàn tác sơ đồ" }).click();
  }
  await page.getByLabel("Khóa chỗ 1").check();
  await page.getByRole("button", { name: "Xếp chỗ ngẫu nhiên" }).click();
  await expect(seat1).toHaveAttribute("data-student-id", original);
  await page.getByLabel("Bố cục", { exact: true }).selectOption("groups");
  await expect(page.getByRole("heading", { name: "Bàn 1" })).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Xuất sơ đồ CSV" }).click()]);
  expect(file.suggestedFilename()).toBe("san-choi-so-do-lop.csv");
  await page.screenshot({ path: info.outputPath("seating.png"), scale: "css", caret: "initial" });
});

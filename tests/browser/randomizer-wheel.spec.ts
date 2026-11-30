import { expect, test, type Page } from "@playwright/test";

const app = "/teaching/randomizer";
const own = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Chạy qua node scripts/randomizer-e2e.mjs với fixture loopback.");

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
});

test("wheel starts from the hub, animates to the actual winner and records a single draw", async ({ page }, info) => {
  test.setTimeout(60_000);
  await page.goto(app);
  await page.getByRole("link", { name: "Mở vòng quay" }).click();
  await expect(page).toHaveURL(app + "/wheel");
  const spin = button(page, "Quay vòng");
  const stage = page.locator(".wheel-stage");
  await expect(spin).toBeDisabled();
  if (page.viewportSize()!.width <= 760) await page.getByText("Danh sách tham gia", { exact: true }).tap();
  const names = page.getByRole("textbox", { name: "Tên người tham gia, mỗi dòng một tên" });
  await names.fill("Minh\nMinh\nÁnh Nguyễn\nPhương Anh\nLinh\nBình");
  await button(page, "Thêm tên").click();
  await expect(page.getByRole("checkbox", { name: "Chọn Minh", exact: true })).toHaveCount(2);
  await expect(stage.locator("[data-segment-id]")).toHaveCount(6);
  const settings = page.locator("summary").getByText("Cài đặt phiên", { exact: true });
  await settings.click();
  await page.getByLabel("Thời lượng quay").selectOption("7");
  await page.getByLabel("Hiệu ứng giấy màu").check();
  await settings.click();
  if (page.viewportSize()!.width <= 760) await page.getByText("Danh sách tham gia", { exact: true }).tap();
  expect(await page.locator("body").evaluate(body => body.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  await stage.evaluate(node => node.scrollIntoView({ block: "center" }));
  const face = (await stage.locator("svg").boundingBox())!;
  const needle = (await stage.locator(".wheel-needle").boundingBox())!;
  expect(Math.abs(needle.x + needle.width / 2 - (face.x + face.width / 2))).toBeLessThan(1);
  await page.screenshot({ path: info.outputPath("wheel-before.png"), caret: "initial", scale: "css" });
  await spin.click({ clickCount: 2 });
  await expect(button(page, "Đang quay…")).toBeDisabled();
  await page.waitForFunction(() => Number.parseFloat(
    document.querySelector<SVGGElement>(".wheel-face > g")?.style.transform.slice(7) ?? "",
  ) > 20);
  await page.screenshot({ path: info.outputPath("wheel-spinning.png"), caret: "initial", scale: "css" });
  const dialog = page.locator(".wheel-winner");
  await expect(dialog).toBeVisible({ timeout: 15_000 });
  await expect(button(page, "Đóng kết quả")).toBeFocused();
  await expect(stage).toHaveAttribute("data-pointer-id", (await dialog.getAttribute("data-winner-id"))!);
  await expect(stage).toContainText("5 người có thể được chọn");
  const resultBox = (await dialog.boundingBox())!;
  expect(Math.abs(resultBox.x + resultBox.width / 2 - page.viewportSize()!.width / 2)).toBeLessThan(1);
  await page.screenshot({ path: info.outputPath("wheel-result.png"), caret: "initial", scale: "css" });
  await button(page, "Loại khỏi lượt sau").click();
  await expect(dialog).toHaveCount(0);
  await expect(stage).toBeFocused();
  await expect(stage).toContainText("5 người có thể được chọn");
  await page.getByText("Lịch sử phiên", { exact: true }).click();
  await expect(page.locator(".wheel-history li")).toHaveCount(1);
  await settings.click();
  await button(page, "Hoàn tác").click();
  await expect(page.locator(".wheel-history li")).toHaveCount(0);
  await expect(stage).toContainText("6 người có thể được chọn");
});

test("fixture duplicates, weighted draw, reduced motion, reset and fullscreen", async ({ page }, info) => {
  test.setTimeout(60_000);
  await page.goto(app + "/wheel");
  if (page.viewportSize()!.width <= 760) await page.getByText("Danh sách tham gia", { exact: true }).tap();
  await page.getByLabel("Lớp học", { exact: true }).selectOption(own);
  await button(page, "Dùng danh sách lớp").click();
  await expect(page.getByText("Đã tải 2 học sinh.")).toBeVisible();
  await page.getByText("Cài đặt phiên", { exact: true }).click();
  await page.getByLabel("Xác suất chọn").selectOption("weighted");
  const weight = page.getByLabel("Trọng số Minh · 2", { exact: true });
  await weight.fill("0");
  await expect(page.getByRole("alert").filter({ hasText: "Trọng số" })).toBeVisible();
  await expect(button(page, "Quay vòng")).toBeDisabled();
  await weight.fill("3");
  await page.getByLabel("Chọn có hoàn lại").check();
  await page.getByLabel("Hiệu ứng giấy màu").check();
  await page.emulateMedia({ reducedMotion: "reduce" });
  const reduced = page.getByLabel("Giảm chuyển động", { exact: true });
  await expect(reduced).toBeChecked();
  await expect(reduced).toBeDisabled();
  if (info.project.name === "tablet") await page.evaluate(() => {
    Object.defineProperty(Element.prototype, "requestFullscreen", { value: undefined, configurable: true });
  });
  await button(page, "Toàn màn hình").click();
  await expect(button(page, "Thoát toàn màn hình")).toBeFocused();
  const stage = page.locator(".wheel-stage");
  for (let count = 0; count < 2; count++) {
    await button(page, "Quay vòng").press("Enter");
    const dialog = page.locator(".wheel-winner");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading")).toHaveText(/Minh · [12]/);
    await expect(stage).toHaveAttribute("data-pointer-id", (await dialog.getAttribute("data-winner-id"))!);
    await expect(stage).toHaveAttribute("data-spinning", "false");
    await expect(dialog.locator(".wheel-confetti")).toHaveCount(0);
    const native = count === 0 && await page.evaluate(() => Boolean(document.fullscreenElement));
    if (count === 0) await page.keyboard.press("Escape");
    else await button(page, "Loại khỏi lượt sau").click();
    await expect(stage).toBeFocused();
    if (native && !await page.evaluate(() => document.fullscreenElement !== null)) {
      await button(page, "Toàn màn hình").click();
      await expect(button(page, "Thoát toàn màn hình")).toBeFocused();
    }
  }
  await button(page, "Thoát toàn màn hình").click();
  await expect(button(page, "Toàn màn hình")).toBeFocused();
  await expect(stage).toContainText("1 người có thể được chọn");
  await page.getByText("Lịch sử phiên", { exact: true }).click();
  await expect(page.locator(".wheel-history li")).toHaveCount(2);
  page.once("dialog", dialog => dialog.dismiss());
  await button(page, "Đặt lại phiên").click();
  await expect(page.locator(".wheel-history li")).toHaveCount(2);
  page.once("dialog", dialog => dialog.accept());
  await button(page, "Đặt lại phiên").click();
  await expect(page.locator(".wheel-history li")).toHaveCount(0);
  await expect(stage).toContainText("2 người có thể được chọn");
});

test("cancel discards the pending draw and an exhausted wheel stays exhausted", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop");
  await page.goto(app + "/wheel");
  await page.getByRole("textbox", { name: "Tên người tham gia, mỗi dòng một tên" }).fill("Học sinh kiểm thử");
  await button(page, "Thêm tên").click();
  await button(page, "Quay vòng").click();
  await expect(button(page, "Thêm tên")).toBeDisabled();
  await button(page, "Hủy lượt quay").click();
  await expect(page.getByText("Đã hủy lượt quay.", { exact: true })).toBeAttached();
  await page.getByText("Lịch sử phiên", { exact: true }).click();
  await expect(page.locator(".wheel-history li")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await button(page, "Quay vòng").click();
  await button(page, "Giữ lại").click();
  await expect(button(page, "Quay vòng")).toBeEnabled();
  await button(page, "Quay vòng").click();
  await button(page, "Đóng kết quả").click();
  await expect(button(page, "Quay vòng")).toBeDisabled();
  await expect(page.getByText(/Hết người để quay/)).toBeVisible();
  await page.locator(".wheel-details").getByRole("button", { name: "Khôi phục Học sinh kiểm thử" }).click();
  await expect(button(page, "Quay vòng")).toBeEnabled();
});

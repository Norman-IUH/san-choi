import { expect, test, type Page } from "@playwright/test";

const app = "/teaching/randomizer";
const own = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const foreign = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Chạy qua node scripts/randomizer-e2e.mjs với fixture loopback.");

test("teacher tool hub, accessible participant controls and responsive layout", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto(app);
  await expect(page.getByRole("heading", { name: "Công cụ lớp học" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Công cụ chọn ngẫu nhiên" }).getByRole("link")).toHaveCount(5);
  await expect(page.getByRole("link", { name: "Mở vòng quay" })).toHaveAttribute("href", app + "/wheel");
  await expect(page.getByRole("link", { name: "Mở công cụ gọi tên" })).toHaveAttribute("href", app + "/picker");
  await expect(page.getByRole("link", { name: "Mở đua ngựa" })).toHaveAttribute("href", app + "/horse");
  await expect.poll(() => page.locator(".randomizer-art-wheel img").evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.screenshot({ path: info.outputPath("tools-hub.png"), fullPage: true, caret: "initial" });
  const names = page.getByRole("textbox", { name: "Tên người tham gia, mỗi dòng một tên" });
  await names.fill("Minh\nMinh\nAn");
  await button(page, "Thêm tên").click();
  await expect(page.getByRole("checkbox", { name: "Chọn Minh", exact: true })).toHaveCount(2);
  await button(page, "Bỏ chọn tất cả").click();
  await expect(page.getByRole("status").filter({ hasText: "0 tham gia · 3 bị loại" })).toBeVisible();
  await button(page, "Chọn tất cả").click();
  await button(page, "Đánh dấu vắng Minh").first().click();
  await button(page, "Chọn tất cả").click();
  await expect(page.getByRole("status").filter({ hasText: "2 tham gia · 1 bị loại" })).toBeVisible();
  await button(page, "Khôi phục Minh").click();
  await button(page, "Hoàn tác vắng mặt").click();
  await expect(button(page, "Khôi phục Minh")).toBeVisible();
  await button(page, "Đặt lại phiên").click();
  await expect(page.getByRole("status").filter({ hasText: "3 tham gia · 0 bị loại" })).toBeVisible();
  const name = page.getByRole("textbox", { name: "Tên hiển thị của Minh", exact: true }).last();
  await name.fill("Minh B");
  await name.press("Enter");
  await expect(page.getByRole("checkbox", { name: "Chọn Minh B", exact: true })).toBeChecked();
  await page.getByRole("searchbox", { name: "Tìm người tham gia" }).fill("Minh B");
  await expect(page.getByRole("list", { name: "Danh sách người tham gia" }).getByRole("listitem")).toHaveCount(1);
  await button(page, "Xóa Minh B").click();
  await expect(page.getByRole("searchbox", { name: "Tìm người tham gia" })).toBeFocused();
  await page.getByRole("searchbox", { name: "Tìm người tham gia" }).clear();
  await names.fill("x".repeat(121));
  await button(page, "Thêm tên").click();
  await expect(page.getByRole("alert").filter({ hasText: "120 ký tự" })).toBeVisible();
  await names.clear();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("checkbox", { name: "Giảm chuyển động" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Giảm chuyển động" })).toBeDisabled();
  expect(await page.locator("body").evaluate(body => body.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  if (info.project.name === "tablet") await page.evaluate(() => {
    Object.defineProperty(Element.prototype, "requestFullscreen", { value: undefined, configurable: true });
  });
  await button(page, "Toàn màn hình").click();
  await expect(button(page, "Thoát toàn màn hình")).toBeFocused();
  if (info.project.name === "tablet") await expect(page.getByRole("dialog", { name: "Sân khấu toàn màn hình" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("presentation.png"), caret: "initial" });
  await button(page, "Thoát toàn màn hình").click();
  await expect(button(page, "Toàn màn hình")).toBeFocused();
});

test("roster ownership, minimal response, pending state and 200-person limit", async ({ page, context, baseURL, browser }, info) => {
  test.skip(info.project.name !== "desktop");
  const anon = await browser.newContext({ baseURL });
  try { expect((await anon.request.get(app + "/roster/" + own, { maxRedirects: 0 })).status()).toBe(307); }
  finally { await anon.close(); }
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  expect((await page.request.get(app + "/roster/" + foreign)).status()).toBe(404);
  const response = await page.request.get(app + "/roster/" + own);
  expect(response.headers()["cache-control"]).toBe("private, no-store");
  const { participants } = await response.json();
  expect(participants).toHaveLength(2);
  expect(new Set(participants.map((row: {id: string}) => row.id)).size).toBe(2);
  expect(Object.keys(participants[0]).sort()).toEqual(["id", "name"]);
  await page.goto(app);
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/roster/" + own, async route => { await held; await route.continue(); });
  await page.getByLabel("Lớp học", { exact: true }).selectOption(own);
  await button(page, "Dùng danh sách lớp").click();
  try { await expect(page.getByText("Đang tải danh sách lớp…")).toBeVisible(); }
  finally { release(); }
  await expect(page.getByText("Đã tải 2 học sinh.")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Chọn Minh", exact: true })).toHaveCount(2);
  const names = page.getByRole("textbox", { name: "Tên người tham gia, mỗi dòng một tên" });
  await names.fill("Học sinh\n".repeat(199));
  await button(page, "Thêm tên").click();
  await expect(page.getByRole("alert").filter({ hasText: "Tối đa 200" })).toBeVisible();
  await names.fill("Học sinh\n".repeat(198));
  await button(page, "Thêm tên").click();
  await expect(page.getByRole("status").filter({ hasText: "200 tham gia" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: "0 tham gia · 0 bị loại" })).toBeVisible();
});

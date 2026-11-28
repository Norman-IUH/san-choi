import { expect, test } from "@playwright/test";

test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Dùng fixture loopback.");

test("screen moves and resizes real widgets and preserves unsaved content through fullscreen", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/teaching/tools/screen");
  const editable = page.getByLabel("Nội dung trình chiếu", { exact: true });
  await editable.fill("Nội dung mẫu trong phiên");
  const text = page.getByRole("region", { name: "Văn bản", exact: true });
  await text.getByRole("button", { name: "Lên", exact: true }).click();
  await text.getByRole("button", { name: "Mở rộng", exact: true }).click();
  await expect(text).toHaveAttribute("data-wide", "true");
  await page.getByLabel("Tiện ích", { exact: true }).selectOption("dice");
  await page.getByRole("button", { name: "Thêm tiện ích" }).click();
  await page.getByRole("button", { name: "Tung xúc xắc" }).click();
  await expect(page.locator("[data-face]")).toHaveCount(1);
  await page.getByRole("button", { name: "Lưu bố cục" }).click();
  const saved = await page.evaluate(() => localStorage.getItem("sanch-classroom-screen-v1"));
  expect(saved).toContain("dice");
  expect(saved).not.toContain("Nội dung mẫu");
  if (info.project.name === "tablet") await page.evaluate(() => {
    Object.defineProperty(Element.prototype, "requestFullscreen", { value: undefined, configurable: true });
  });
  await page.getByRole("button", { name: "Toàn màn hình", exact: true }).click();
  await expect(page.getByRole("button", { name: "Thoát toàn màn hình" })).toBeFocused();
  await expect(editable).toHaveValue("Nội dung mẫu trong phiên");
  await expect(page.locator("[data-face]")).toHaveCount(1);
  await page.getByRole("button", { name: "Chế độ trình chiếu 16:9" }).click();
  await expect(text.getByRole("paragraph")).toHaveText("Nội dung mẫu trong phiên");
  await page.screenshot({ path: info.outputPath("classroom-screen.png"), scale: "css", caret: "initial" });
  await page.getByRole("button", { name: "Thoát toàn màn hình" }).click();
  await expect(page.getByRole("button", { name: "Toàn màn hình", exact: true })).toBeFocused();
});

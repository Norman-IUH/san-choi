import { expect, test } from "@playwright/test";

test.use({ trace: "off", reducedMotion: "reduce" });

test("release screens render without horizontal page overflow", async ({ page, context, baseURL }, info) => {
  test.setTimeout(60_000);
  test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Requires the isolated release UI fixture.");
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  for (const [name, path, heading] of [
    ["home", "/", "Học mà chơi."], ["dashboard", "/activities", "Hoạt động của tôi"],
    ["library", "/library", "Thư viện tiếng Anh"], ["editor", "/activities/new?practice=dictation", "Dictation"],
    ["player", "/demo/quiz", "Khám phá hệ Mặt Trời"], ["cambridge", "/samples/cambridge", "Cambridge Practice"],
    ["classroom-tools", "/teaching/randomizer", "Công cụ lớp học"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: new RegExp(heading) })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
    if (name === "home") {
      for (const thumbnail of await page.locator("[data-thumbnail]").all()) {
        await thumbnail.scrollIntoViewIfNeeded();
        const image = thumbnail.locator("img");
        await expect(image).toBeVisible();
        await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      }
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    }
    await page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true, animations: "disabled", caret: "initial", scale: "css" });
  }
});

test("mobile navigation exposes every link and the skip link moves keyboard focus", async ({ page }) => {
  await page.goto("/");
  const main = page.getByRole("main");
  await page.getByRole("link", { name: "Đến nội dung" }).press("Enter");
  await expect(main).toBeFocused();
  const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
  const links = await nav.getByRole("link").all();
  for (const link of links) {
    const box = (await link.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
  await page.goto("/samples/learning/pictures");
  const contrast = await page.locator('[aria-current="page"]').evaluate(element => {
    function luminance(color: string) {
      const [r, g, b] = color.match(/[\d.]+/g)!.slice(0, 3).map(value => {
        const channel = Number(value) / 255;
        return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
      });
      return .2126 * r + .7152 * g + .0722 * b;
    }
    const style = getComputedStyle(element);
    const [light, dark] = [luminance(style.color), luminance(style.backgroundColor)].sort((a, b) => b - a);
    return (light + .05) / (dark + .05);
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
});

test("template gallery filters hydrated cards and keeps demo links", async ({ page }) => {
  await page.goto("/#mau");
  await expect(page.locator(".game-gallery .template-card")).toHaveCount(34);
  await page.getByLabel("Nhóm trò chơi").selectOption("arcade");
  await expect(page.locator(".game-gallery .template-card")).toHaveCount(7);
  await page.getByRole("searchbox", { name: "Tìm mẫu" }).fill("lantern");
  await expect(page.getByRole("link", { name: /Lantern Fair/ })).toHaveAttribute("href", "/demo/balloon-pop");
  await expect(page.locator(".game-gallery .template-card")).toHaveCount(1);
});

test("private responses are frame-restricted and failed auth callbacks are not cacheable", async ({ request }) => {
  const callback = await request.get("/auth/callback", { maxRedirects: 0 });
  expect(callback.status()).toBe(307);
  expect(callback.headers()["cache-control"]).toBe("private, no-store");
  expect(new URL(callback.headers().location).pathname).toBe("/login");
  const results = await request.get("/results", { maxRedirects: 0 });
  expect(results.status()).toBe(307);
  expect(results.headers()["content-security-policy"]).toBe("frame-ancestors 'none'");
});

import { expect, test } from "@playwright/test";

test.use({ trace: "off", reducedMotion: "reduce" });

test("teacher can present and print a private arcade activity without a class or student session", async ({ page, context, baseURL }) => {
  test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Requires the isolated release UI fixture.");
  const id = "11111111-2222-4333-8444-555555555555";
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/activities/" + id);
  await page.getByRole("link", { name: "Trình chiếu", exact: true }).click();
  await expect(page).toHaveURL(/mode=present/);
  await expect(page.getByRole("navigation", { name: "Điều hướng chính" })).toBeHidden();
  await expect(page.getByLabel(/Biệt danh|Mã tham gia cá nhân/)).toHaveCount(0);
  await page.getByRole("button", { name: "Bắt đầu", exact: true }).press("Enter");
  await expect(page.getByText("Which one is a fruit?", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Quay lại học liệu" }).click();
  await page.getByRole("link", { name: "In bài tập", exact: true }).click();
  const pdfResponse = () => page.waitForResponse(response => new URL(response.url()).pathname.endsWith(`/${id}/pdf`));
  const [worksheet] = await Promise.all([pdfResponse(), page.getByRole("button", { name: "Xem trước PDF" }).click()]);
  await expect(page.getByTitle("Xem trước phiếu PDF")).toBeVisible();
  const [key, download] = await Promise.all([pdfResponse(), page.waitForEvent("download", download => download.suggestedFilename() === "dap-an.pdf"),
    page.getByRole("button", { name: "Tải đáp án PDF" }).click()]);
  expect(download.suggestedFilename()).toBe("dap-an.pdf");
  for (const response of [worksheet, key]) {
    expect(response.ok()).toBe(true);
    expect(response.headers()["cache-control"]).toBe("private, no-store");
    expect((await response.body()).subarray(0, 4).toString()).toBe("%PDF");
  }
});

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
  const create = page.getByRole("link", { name: "Tạo hoạt động", exact: true });
  await expect(create).toHaveAttribute("href", "/activities/new");
  await create.click();
  await expect(page).toHaveURL(/\/login(?:\?.*)?$/);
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

test("opt-in diagnostics record only numeric web vitals in the tab", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium" || process.env.NEXT_PUBLIC_RELEASE_DIAGNOSTICS !== "1", "Requires opt-in and Chromium Event Timing.");
  await page.addInitScript(() => {
    new PerformanceObserver(list => {
      if (list.getEntries().length) performance.mark("qa:lcp-candidate");
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });
  await page.goto("/samples/learning/pictures");
  await expect.poll(() => page.evaluate(() => performance.getEntriesByName("qa:lcp-candidate").length)).toBeGreaterThan(0);
  const pronunciation = page.getByText("Ví dụ và phát âm", { exact: true }).first();
  await pronunciation.evaluate(element => element.addEventListener("click", () => {
    const deadline = performance.now() + 55;
    // Chromium can omit fast input samples. Exercise a real interaction above its sampling threshold.
    while (performance.now() < deadline) { /* simulated work */ }
  }, { once: true }));
  await pronunciation.click();
  await expect(page.getByRole("button", { name: /Nghe từ/ }).first()).toBeVisible();
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const metrics = () => page.evaluate(() => Object.fromEntries(performance.getEntriesByType("mark")
    .filter(entry => entry.name.startsWith("sanchoi:")).map(entry => [entry.name, (entry as PerformanceMark).detail])));
  await expect.poll(metrics).toEqual({ "sanchoi:LCP": expect.any(Number), "sanchoi:INP": expect.any(Number), "sanchoi:CLS": expect.any(Number) });
});

test("teacher tool routes keep authorization when opened after a signed-in visit", async ({ page, context, browser, baseURL }) => {
  test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Requires the isolated release UI fixture.");
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/teaching/randomizer");
  await expect(page.getByRole("heading", { name: "Công cụ lớp học", exact: true })).toBeVisible();
  await expect(page.locator("#randomizer-session").getByRole("heading", { name: "Chuẩn bị phiên", exact: true })).toBeVisible();
  const anonymous = await browser.newContext();
  try {
    const guest = await anonymous.newPage();
    for (const [path, title] of [["/teaching/randomizer", "Công cụ lớp học"], ["/teaching/tools/screen", "Màn hình lớp học"]]) {
      await guest.goto(new URL(path, baseURL!).href);
      await expect(guest).toHaveURL(/\/login(?:[?#]|$)/);
      await expect(guest.getByRole("heading", { name: title, exact: true })).toHaveCount(0);
    }
  } finally {
    await anonymous.close();
  }
});

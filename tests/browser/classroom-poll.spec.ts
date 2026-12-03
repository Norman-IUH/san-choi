import { expect, test, type Page } from "@playwright/test";

test.use({ trace: "off" });
const fixtureCookie = process.env.RANDOMIZER_FIXTURE_COOKIE;

const stagingPreview = (baseURL?: string) => baseURL && baseURL === process.env.E2E_STAGING_ORIGIN &&
  /^https:\/\/san-choi-[a-z0-9-]+\.vercel\.app$/.test(baseURL) && process.env.E2E_TEACHER_EMAIL && process.env.E2E_TEACHER_PASSWORD;

test("two guests vote once, totals update for host and stay hidden until publication", async ({ page, context, browser, baseURL }, info) => {
  const hosted = !fixtureCookie && Boolean(stagingPreview(baseURL));
  test.skip(!fixtureCookie && !hosted, "Requires loopback or approved Vercel staging preview and synthetic teacher.");
  if (hosted) test.setTimeout(90_000);
  const responseTimeout = hosted ? 20_000 : 5_000;
  if (fixtureCookie) {
    await context.addCookies([{ name: "sb-127-auth-token", value: fixtureCookie, url: baseURL!, sameSite: "Lax" }]);
  } else {
    await page.goto("/login");
    await page.getByLabel("Email").fill(process.env.E2E_TEACHER_EMAIL!);
    const password = page.getByLabel("Mật khẩu");
    await password.fill(process.env.E2E_TEACHER_PASSWORD!);
    try {
      await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Hoạt động của tôi" })).toBeVisible({ timeout: 30_000 });
    } catch (failure) {
      if (await password.isVisible()) await password.clear();
      throw failure;
    }
  }
  await page.goto("/teaching/tools/poll", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Câu hỏi", { exact: true }).fill("Which words do you remember?");
  await page.getByLabel("Kiểu bình chọn", { exact: true }).selectOption("multiple");
  await page.getByRole("textbox", { name: /Các phương án/ }).fill("Apple\nBook\nTrain");
  await page.getByRole("button", { name: "Tạo bình chọn" }).click();
  await expect(page.getByRole("heading", { name: "Điều khiển bình chọn" })).toBeVisible({ timeout: 20_000 });
  const code = (await page.locator("p").filter({ hasText: "Mã tham gia" }).locator("strong").textContent())!;
  await page.getByRole("button", { name: "Mở mã QR" }).click();
  await expect(page.getByRole("img", { name: "Mã QR bài giao" })).toBeVisible({ timeout: responseTimeout });
  await page.getByRole("button", { name: "Mở bình chọn" }).click();
  await expect(page.getByRole("button", { name: "Đóng bình chọn" })).toBeEnabled({ timeout: 15_000 });
  const contexts = await Promise.all([browser.newContext({ baseURL }), browser.newContext({ baseURL })]);
  try {
    const guests = await Promise.all(contexts.map(user => user.newPage()));
    async function vote(guest: Page, choices: string[]) {
      await guest.goto("/poll/" + code);
      await guest.getByRole("button", { name: "Tham gia", exact: true }).click();
      if (hosted) await expect(guest.getByRole("status").filter({ hasText: "Đã kết nối trực tiếp" })).toBeVisible({ timeout: 15_000 });
      for (const choice of choices) await guest.getByRole("checkbox", { name: choice, exact: true }).check();
      await guest.getByRole("button", { name: "Gửi phiếu" }).click();
      await expect(guest.getByText("Đã nhận phiếu của bạn.")).toBeVisible({ timeout: responseTimeout });
      await expect(guest.getByRole("heading", { name: "Kết quả bình chọn" })).toHaveCount(0);
    }
    await vote(guests[0], ["Apple", "Book"]);
    await vote(guests[1], ["Book"]);
    await guests[0].reload();
    await expect(guests[0].getByText("Đã nhận phiếu của bạn.")).toBeVisible({ timeout: responseTimeout });
    await expect(guests[0].getByRole("button", { name: "Gửi phiếu" })).toHaveCount(0);
    await expect(page.getByText("Book · 2 (100%)", { exact: true })).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: info.outputPath("live-poll.png"), scale: "css", caret: "initial" });
    await contexts[0].setOffline(true);
    const metric = (name: string) => guests[0].evaluate(name =>
      (performance.getEntriesByName(name, "mark").at(-1) as PerformanceMark | undefined)?.detail ?? 0, "sanchoi:" + name);
    if (!hosted && process.env.NEXT_PUBLIC_RELEASE_DIAGNOSTICS === "1") {
      await expect.poll(() => metric("api-error-count"), { timeout: 9_000 }).toBeGreaterThan(0);
    }
    await page.getByRole("button", { name: "Đóng bình chọn" }).click();
    await expect(page.getByRole("button", { name: "Công bố kết quả" })).toBeEnabled({ timeout: 15_000 });
    await page.getByRole("button", { name: "Công bố kết quả" }).click();
    if (hosted) await expect(guests[1].getByRole("status").filter({ hasText: "Đã nhận cập nhật trực tiếp" })).toBeVisible({ timeout: 15_000 });
    await expect(guests[0].getByRole("heading", { name: "Kết quả bình chọn" })).toHaveCount(0);
    await contexts[0].setOffline(false);
    await expect(guests[0].getByText("Book · 2 (100%)", { exact: true })).toBeVisible({ timeout: 12_000 });
    if (!hosted && process.env.NEXT_PUBLIC_RELEASE_DIAGNOSTICS === "1") {
      await expect.poll(() => metric("api-recovery-ms")).toBeGreaterThan(0);
      expect(await metric("socket-reconnect-ms")).toBe(0);
    }
  } finally { await Promise.all(contexts.map(user => user.close())); }
});

test("class polls require a personal code and keep a single ballot across browsers", async ({ page, context, browser, baseURL }, info) => {
  test.skip(info.project.name !== "desktop" || !fixtureCookie);
  await context.addCookies([{ name: "sb-127-auth-token", value: fixtureCookie!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/teaching/tools/poll");
  await page.getByLabel("Câu hỏi", { exact: true }).fill("Bắt đầu chưa?");
  await page.getByLabel("Kiểu bình chọn", { exact: true }).selectOption("yes_no");
  await page.getByLabel("Quyền tham gia", { exact: true }).selectOption("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
  await page.getByRole("button", { name: "Tạo bình chọn" }).click();
  await expect(page.getByRole("heading", { name: "Điều khiển bình chọn" })).toBeVisible();
  const code = (await page.locator("p").filter({ hasText: "Mã tham gia" }).locator("strong").textContent())!;
  await page.getByRole("button", { name: "Mở bình chọn" }).click();
  await expect(page.getByRole("button", { name: "Đóng bình chọn" })).toBeVisible();
  const contexts = await Promise.all([browser.newContext({ baseURL }), browser.newContext({ baseURL })]);
  try {
    const [guest, guest2] = await Promise.all(contexts.map(user => user.newPage()));
    for (const browserPage of [guest, guest2]) {
      await browserPage.goto("/poll/" + code);
      await expect(browserPage.getByRole("heading", { name: "Bắt đầu chưa?" })).toHaveCount(0);
      if (browserPage === guest) {
        await browserPage.getByLabel("Mã cá nhân").fill("IncorrectStudentCode");
        await browserPage.getByRole("button", { name: "Tham gia", exact: true }).click();
        await expect(browserPage.getByRole("alert").filter({ hasText: "mã cá nhân hợp lệ" })).toBeVisible();
      }
      await browserPage.getByLabel("Mã cá nhân").fill("FixtureStudentCode01");
      await browserPage.getByRole("button", { name: "Tham gia", exact: true }).click();
      if (browserPage === guest) {
        await browserPage.getByRole("radio", { name: "Có", exact: true }).check();
        await browserPage.getByRole("button", { name: "Gửi phiếu" }).click();
      }
      await expect(browserPage.getByText("Đã nhận phiếu của bạn.")).toBeVisible();
    }
    await guest.reload();
    await expect(guest.getByRole("heading", { name: "Tham gia bình chọn" })).toBeVisible();
  } finally { await Promise.all(contexts.map(user => user.close())); }
});

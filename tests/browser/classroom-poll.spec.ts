import { expect, test, type Page } from "@playwright/test";

test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Dùng fixture loopback.");

test("two guests vote once, totals update for host and stay hidden until publication", async ({ page, context, browser, baseURL }, info) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/teaching/tools/poll");
  await page.getByLabel("Câu hỏi", { exact: true }).fill("Which words do you remember?");
  await page.getByLabel("Kiểu bình chọn", { exact: true }).selectOption("multiple");
  await page.getByRole("textbox", { name: /Các phương án/ }).fill("Apple\nBook\nTrain");
  await page.getByRole("button", { name: "Tạo bình chọn" }).click();
  await expect(page.getByRole("heading", { name: "Điều khiển bình chọn" })).toBeVisible();
  const code = (await page.locator("p").filter({ hasText: "Mã tham gia" }).locator("strong").textContent())!;
  await page.getByRole("button", { name: "Mở mã QR" }).click();
  await expect(page.getByRole("img", { name: "Mã QR bài giao" })).toBeVisible();
  await page.getByRole("button", { name: "Mở bình chọn" }).click();
  const contexts = await Promise.all([browser.newContext({ baseURL }), browser.newContext({ baseURL })]);
  try {
    const guests = await Promise.all(contexts.map(user => user.newPage()));
    async function vote(guest: Page, choices: string[]) {
      await guest.goto("/poll/" + code);
      await guest.getByRole("button", { name: "Tham gia", exact: true }).click();
      for (const choice of choices) await guest.getByRole("checkbox", { name: choice, exact: true }).check();
      await guest.getByRole("button", { name: "Gửi phiếu" }).click();
      await expect(guest.getByText("Đã nhận phiếu của bạn.")).toBeVisible();
      await expect(guest.getByRole("heading", { name: "Kết quả bình chọn" })).toHaveCount(0);
    }
    await vote(guests[0], ["Apple", "Book"]);
    await vote(guests[1], ["Book"]);
    await guests[0].reload();
    await expect(guests[0].getByText("Đã nhận phiếu của bạn.")).toBeVisible();
    await expect(guests[0].getByRole("button", { name: "Gửi phiếu" })).toHaveCount(0);
    await expect(page.getByText("Book · 2 (100%)", { exact: true })).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: info.outputPath("live-poll.png"), scale: "css", caret: "initial" });
    await contexts[0].setOffline(true);
    await page.getByRole("button", { name: "Đóng bình chọn" }).click();
    await page.getByRole("button", { name: "Công bố kết quả" }).click();
    await expect(guests[0].getByRole("heading", { name: "Kết quả bình chọn" })).toHaveCount(0);
    await contexts[0].setOffline(false);
    await expect(guests[0].getByText("Book · 2 (100%)", { exact: true })).toBeVisible({ timeout: 12_000 });
  } finally { await Promise.all(contexts.map(user => user.close())); }
});

test("class polls require a personal code and keep a single ballot across browsers", async ({ page, context, browser, baseURL }, info) => {
  test.skip(info.project.name !== "desktop");
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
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

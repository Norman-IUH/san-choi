import { expect, test } from "@playwright/test";

test("Cambridge set 2 has separate listening audio, saved mock state and a working timer", async ({ page }, testInfo) => {
  await page.clock.install();
  await page.goto("/samples/cambridge");
  await page.getByRole("link", { name: "Bộ 2 · A1 Movers" }).click();
  await expect(page.getByRole("link", { name: "Bộ 2 · The school market" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Thi thử · 25 phút" }).click();
  await page.getByRole("button", { name: "Bắt đầu", exact: true }).click();
  await expect(page.getByRole("timer")).toHaveText(/25:00|24:59/);
  await page.getByRole("button", { name: "Nghe đoạn hội thoại" }).click();
  await expect.poll(() => page.locator(".starter-audio audio").evaluate((audio: HTMLAudioElement) => audio.currentTime)).toBeGreaterThan(0);
  await expect(page.locator(".starter-audio audio")).toHaveAttribute("src", "/audio/movers/v18/l1.mp3?v=v21-kokoro-1");
  await page.getByRole("button", { name: "Person 6", exact: true }).click();
  await page.screenshot({ path: testInfo.outputPath("cambridge-listening.png"), fullPage: true, animations: "disabled" });
  await page.clock.fastForward(60_000);
  await page.reload();
  await page.getByRole("button", { name: "Bắt đầu", exact: true }).click();
  await expect(page.getByRole("timer")).toHaveText(/24:00|23:5\d/);
  await expect(page.getByRole("button", { name: "Person 6", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.clock.fastForward(25 * 60_000);
  await expect(page.getByText("1/25 điểm", { exact: true })).toBeVisible();
});

test("Flyers set 2 images are served and examiner answers remain private", async ({ page }, testInfo) => {
  await page.goto("/samples/cambridge-flyers/reading?part=7&set=2");
  await page.getByRole("button", { name: "Bắt đầu", exact: true }).click();
  await expect(page.locator('.starter-sheet img[src*="v18-day-"]')).toHaveCount(3);
  for (const image of await page.locator('.starter-sheet img[src*="v18-day-"]').all()) {
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  }
  await page.getByLabel("Your answer").fill("Two friends walked to a garden. It started to rain, so they went inside and drew pictures of the flowers.");
  await page.screenshot({ path: testInfo.outputPath("cambridge-writing.png"), fullPage: true, animations: "disabled" });
  await page.getByRole("button", { name: "Nộp bài", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Hoàn thành!" })).toBeVisible();
  await page.goto("/samples/cambridge-flyers/speaking?part=2&set=2");
  await page.getByRole("button", { name: "Bắt đầu", exact: true }).click();
  await page.getByRole("button", { name: "Ask the examiner" }).click();
  await expect(page.getByText("Harbour Sketch Tour", { exact: true })).toBeVisible();
  await expect(page.getByText("Wednesday", { exact: true })).toHaveCount(0);
  expect(await page.content()).not.toContain("at quarter to three, by the ticket desk");
});

test("Cambridge set 2 transcript PDF requires the teacher session", async ({ page, context, baseURL }) => {
  test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Dùng fixture loopback.");
  const url = "/teaching/print/cambridge/starters/pdf?paper=listening&part=2&set=2";
  const guest = await page.request.post(url, { data: { version: "transcript" }, maxRedirects: 0 });
  expect(guest.ok()).toBe(false);
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  const response = await page.request.post(url, { data: { version: "transcript" } });
  expect(response.headers()["content-type"]).toBe("application/pdf");
  expect(response.headers()["cache-control"]).toBe("private, no-store");
  expect((await response.body()).subarray(0, 4).toString()).toBe("%PDF");
});

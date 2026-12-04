import { expect, test } from "@playwright/test";

test("dialogue plays both accents, slows down and can be replayed", async ({ page }, testInfo) => {
  await page.goto("/samples");
  await page.getByRole("link", { name: "Luyện phát âm và hội thoại" }).click();
  const section = page.locator("section").filter({ has: page.getByRole("heading", { name: "The red crayon" }) });
  const audio = section.locator("audio");
  const playback = () => audio.evaluate(element => {
    const { currentTime, paused, playbackRate } = element as HTMLAudioElement;
    return { currentTime, paused, playbackRate };
  });
  const play = section.getByRole("button", { name: "Nghe hội thoại" });
  await play.focus();
  await play.press("Enter");
  await expect.poll(async () => (await playback()).currentTime).toBeGreaterThan(0);
  await expect(audio).toHaveAttribute("src", /red-crayon-uk\.mp3\?v=v21-kokoro-1$/);
  await section.getByLabel("Giọng").selectOption("us");
  await section.getByRole("checkbox", { name: "Phát chậm" }).check();
  await play.click();
  await expect.poll(async () => (await playback()).currentTime).toBeGreaterThan(0);
  await expect(audio).toHaveAttribute("src", /red-crayon-us\.mp3\?v=v21-kokoro-1$/);
  await expect.poll(async () => (await playback()).playbackRate).toBe(.75);
  await section.getByRole("button", { name: "Dừng" }).click();
  await expect.poll(async () => (await playback()).paused).toBe(true);
  await play.click();
  await expect.poll(async () => (await playback()).paused).toBe(false);
  await section.getByText("Lời thoại và bản dịch").click();
  await expect(section.getByText("Can I use the red crayon?")).toBeVisible();
  const word = page.locator("section").filter({ has: page.getByRole("heading", { name: "journey" }) });
  await expect(word.getByText("Chúng em nghe một câu chuyện trong chuyến đi dài.")).toBeVisible();
  await word.getByRole("button", { name: "Nghe từ" }).click();
  await expect(word.locator("audio")).toHaveAttribute("src", /journey-word-uk\.mp3\?v=v21-kokoro-1$/);
  await expect.poll(async () => (await playback()).paused).toBe(true);
  await word.getByRole("button", { name: "Nghe câu" }).click();
  await expect(word.locator("audio")).toHaveAttribute("src", /journey-example-uk\.mp3\?v=v21-kokoro-1$/);
  await expect.poll(() => word.locator("audio").evaluate(element => (element as HTMLAudioElement).currentTime)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("pronunciation.png"), fullPage: true, animations: "disabled" });
});

test("legacy assignment audio paths serve both UK and US WAV files", async ({ request }) => {
  for (const word of ["bag", "garden"]) for (const accent of ["uk", "us"]) {
    const response = await request.get(`/audio/vocabulary/${word}-${accent}.wav`);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, 12).toString("ascii")).toMatch(/^RIFF.{4}WAVE$/s);
  }
});

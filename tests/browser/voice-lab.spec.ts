import { expect, test } from "@playwright/test";
import samples from "../../lib/voice-lab-samples.json" with { type: "json" };

const path = "/audio/voice-lab/v21b/";

test("voice comparison plays the baseline and accent and speaker selections at the chosen speed", async ({ page }) => {
  const requested: string[] = [];
  page.on("request", request => {
    const url = new URL(request.url());
    if (url.pathname.startsWith(path)) requested.push(url.pathname);
  });
  await page.goto("/samples/pronunciation");
  await page.getByRole("link", { name: "So sánh giọng tiếng Anh" }).click();
  await expect(page.getByRole("heading", { name: "So sánh giọng tiếng Anh", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(samples.cases.length);
  expect(requested).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);

  const audio = page.locator("audio");
  const words = page.locator("section").filter({ has: page.getByRole("heading", { name: "Từ riêng lẻ", exact: true }) });
  await page.getByLabel("Tốc độ phát").selectOption("0.75");
  await words.getByRole("button", { name: "Giọng cũ · eSpeak NG" }).click();
  await expect(audio).toHaveAttribute("src", path + "words-espeak-uk.mp3");
  await expect.poll(() => audio.evaluate(element => (element as HTMLAudioElement).currentTime)).toBeGreaterThan(0);
  await expect.poll(() => audio.evaluate(element => (element as HTMLAudioElement).playbackRate)).toBe(.75);
  await words.getByRole("button", { name: "Emma", exact: true }).click();
  await expect(audio).toHaveAttribute("src", path + "words-bf_emma.mp3");
  await expect.poll(() => audio.evaluate(element => (element as HTMLAudioElement).currentTime)).toBeGreaterThan(0);
  await page.getByLabel("Giọng vùng").selectOption("us");
  expect(await audio.evaluate(element => (element as HTMLAudioElement).paused)).toBe(true);
  await expect(audio).not.toHaveAttribute("src", /.+/);
  await page.getByLabel("Người nói Kokoro").selectOption("male");

  const dialogue = page.locator("section").filter({ has: page.getByRole("heading", { name: "Hội thoại", exact: true }) });
  await dialogue.getByRole("button", { name: "Michael + Heart", exact: true }).click();
  await expect(audio).toHaveAttribute("src", path + "dialogue-am_michael.mp3");
  await expect.poll(() => audio.evaluate(element => (element as HTMLAudioElement).currentTime)).toBeGreaterThan(0);
  await expect.poll(() => audio.evaluate(element => (element as HTMLAudioElement).playbackRate)).toBe(.75);
  await page.getByLabel("Tốc độ phát").selectOption("1.15");
  await expect.poll(() => audio.evaluate(element => (element as HTMLAudioElement).playbackRate)).toBe(1.15);
  await expect(page.getByRole("alert").filter({ hasText: "Không phát được clip" })).toHaveCount(0);
});

test("every voice comparison option serves a static MP3", async ({ request }) => {
  const ids = ["espeak-uk", "espeak-us",
    ...Object.values(samples.voices).flatMap(region => Object.values(region).map(voice => voice.id))];
  for (const sample of samples.cases) {
    const responses = await Promise.all(ids.map(id => request.get(`${path}${sample.id}-${id}.mp3`)));
    for (const response of responses) {
      expect(response.ok(), response.url()).toBe(true);
      expect(response.headers()["content-type"]).toContain("audio/mpeg");
      const audio = await response.body();
      expect(audio.subarray(0, 3).toString()).toBe("ID3");
      expect(audio.length).toBeGreaterThan(1000);
      await response.dispose();
    }
  }
});

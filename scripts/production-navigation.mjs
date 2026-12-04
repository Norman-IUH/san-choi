import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

export async function measureProductionNavigation({ base, cookie, requests = [], output, channel }) {
  const browser = await chromium.launch({ channel, executablePath: process.env.SANCHOI_BROWSER_EXECUTABLE });
  const failures = [];
  const routes = {
    samples: ["/", 'nav[aria-label="Điều hướng chính"] a[href="/samples"]', 'main a[href="/samples/learning"]', "/samples"],
    game: ["/", 'main a[href="/demo/quiz"]', 'button.game-start:not(:disabled)', "/demo/quiz"],
    ...(cookie ? {
      activities: ["/", 'nav[aria-label="Điều hướng chính"] a[href="/activities"]', 'main input[name="q"]', "/activities"],
      create: ["/activities", 'main a[href="/activities/new"]', '#manual input[type="search"]', "/activities/new"],
      editor: ["/activities/new", '#manual a[href="/activities/new?template=quiz"]', 'main .editor input[name="title"]:not(:disabled)', "/activities/new?template=quiz"],
      journey: ["/activities", 'main a[href="/activities/new"]', 'main .editor input[name="title"]:not(:disabled)', "/activities/new?template=quiz"],
    } : { guestCreate: ["/#mau", 'main a[href="/activities/new"]', 'main input[type="password"]', "/login"] }),
  };
  const results = {};
  try {
    for (const [name, [from, link, target, destination]] of Object.entries(routes)) {
      const samples = [];
      const sampleCount = Number(process.env.SANCHOI_HOTFIX_SAMPLES ?? 20);
      const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      if (cookie) await context.addCookies([{ name: "sb-127-auth-token", value: cookie, url: base }]);
      const page = await context.newPage();
      page.on("requestfailed", request => {
        if (!request.failure()?.errorText.includes("ERR_ABORTED")) {
          failures.push({ route: name, path: new URL(request.url()).pathname, error: request.failure()?.errorText });
        }
      });
      for (let i = 0; i <= sampleCount; i++) {
        await page.goto(base + from, { waitUntil: "networkidle" });
        const beforeClick = await page.evaluate(() => {
          const rows = performance.getEntriesByType("resource");
          return { at: performance.now(), count: rows.length, bytes: rows.reduce((sum, row) => sum + row.transferSize, 0),
            rsc: rows.filter(row => new URL(row.name).searchParams.has("_rsc")).length };
        });
        const startingRequest = requests.length;
        const start = performance.now();
        await page.locator(link).first().click();
        if (name === "journey") {
          await page.locator('#manual a[href="/activities/new?template=quiz"]').click();
        }
        await page.waitForURL(url => url.pathname + url.search === destination);
        await page.locator(target).first().waitFor({ state: "visible" });
        if (name === "create") {
          const search = page.locator(target);
          await search.fill("no-template-fixture");
          await page.getByText("Không tìm thấy mẫu phù hợp.").waitFor();
          await search.fill("");
        }
        if (name === "game") {
          await page.locator(target).click();
          await page.locator("button.option").first().waitFor({ state: "visible" });
        }
        const interactive = Math.round(performance.now() - start);
        const network = await page.evaluate(at => {
          const rows = performance.getEntriesByType("resource").filter(row => row.startTime >= at);
          return { requests: rows.length, bytes: rows.reduce((sum, row) => sum + row.transferSize, 0),
            rsc: rows.filter(row => new URL(row.name).searchParams.has("_rsc")).length };
        }, beforeClick.at);
        const upstream = requests.slice(startingRequest).map(row => ({ path: row.path, ms: Math.round(row.end - row.start) }));
        samples.push({ interactive, network, beforeClick, upstream });
      }
      await context.close();
      const sorted = samples.slice(1).map(sample => sample.interactive).sort((a, b) => a - b);
      const p95 = sorted[Math.ceil(.95 * sorted.length) - 1];
      results[name] = { p95, samples };
      console.log(name, "cold", samples[0].interactive, "warm p95", p95, "prefetch RSC", samples[0].beforeClick.rsc);
    }
  } finally {
    const name = channel ?? (process.env.SANCHOI_BROWSER_EXECUTABLE ? "Chrome for Testing" : "Chromium");
    if (output) writeFileSync(output, JSON.stringify({ base, browser: name, version: browser.version(), results, failures }, null, 2));
    await browser.close();
  }
  assert.equal(failures.length, 0, JSON.stringify(failures));
}

if (process.env.SANCHOI_PRODUCTION_PROBE === "1") {
  await measureProductionNavigation({ base: "https://san-choi.vercel.app", output: process.env.SANCHOI_HOTFIX_NAVIGATION,
    channel: process.env.SANCHOI_BROWSER_CHANNEL });
}

import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { chromium } from "@playwright/test";

const routes = [
  { name: "activities", path: "/activities", from: "/", link: "Hoạt động", heading: "Hoạt động của tôi" },
  { name: "tools", path: "/teaching/randomizer", from: "/", link: "Công cụ", heading: "Công cụ lớp học" },
  { name: "screen", path: "/teaching/tools/screen", from: "/teaching/randomizer", link: "Mở màn hình lớp học", heading: "Màn hình lớp học" },
  { name: "seating", path: "/teaching/tools/seating", from: "/teaching/randomizer", link: "Mở sơ đồ lớp học", heading: "Sơ đồ lớp học" },
];

function distribution(values) {
  const sorted = values.filter(value => value !== null).sort((a, b) => a - b);
  if (!sorted.length) return { p50: null, p95: null, measured: 0 };
  const at = percentile => Math.round(sorted[Math.ceil(percentile * sorted.length) - 1]);
  return { p50: at(.5), p95: at(.95), measured: sorted.length };
}

export async function measureNavigation({ base, cookie, requests, output }) {
  const count = Number(process.env.SANCHOI_NAVIGATION_SAMPLES ?? 20);
  assert.ok(Number.isInteger(count) && count >= 12 && count <= 100);
  const browser = await chromium.launch();
  const report = { samplesPerRoute: count, browser: browser.version(), browserLatencyMs: 70, routes: {} };
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await context.addCookies([{ name: "sb-127-auth-token", value: cookie, url: base }]);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false, latency: 70, downloadThroughput: 2_000_000, uploadThroughput: 750_000,
    });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    for (const route of routes) {
      const samples = [];
      for (let index = -1; index < count; index++) {
        const source = await page.goto(base + route.from, { waitUntil: "networkidle" });
        assert.equal(source?.status(), 200);
        const link = page.getByRole("link", { name: route.link, exact: true });
        await page.evaluate(({ path, heading }) => {
          window.navigationTiming = new Promise(resolve => {
            window.addEventListener("click", () => {
              const started = performance.now();
              function frame() {
                const ready = location.pathname === path && Array.from(document.querySelectorAll("main h1"))
                  .some(element => element.textContent.trim() === heading && element.getClientRects().length);
                if (ready || performance.now() - started > 10_000) {
                  resolve({ started, visible: performance.now(), ready });
                } else {
                  requestAnimationFrame(frame);
                }
              }
              requestAnimationFrame(frame);
            }, { once: true, capture: true });
          });
        }, route);
        const firstRequest = requests.length;
        await link.click();
        const nav = await page.evaluate(() => window.navigationTiming);
        assert.ok(nav?.ready, "Client navigation did not render " + route.path);
        await page.waitForLoadState("networkidle");
        const duration = nav.visible - nav.started;
        const resource = await page.evaluate(({ path, start, visible }) => {
          const timing = performance.getEntriesByType("resource");
          const server = timing.find(entry => {
            const url = new URL(entry.name);
            return url.pathname === path && url.searchParams.has("_rsc") && entry.startTime >= start;
          });
          return {
            rscTtfb: server ? server.responseStart - server.startTime : null,
            rscDownload: server ? server.responseEnd - server.responseStart : null,
            rscBytes: server?.encodedBodySize ?? null,
            afterRscMs: server && visible >= server.responseEnd ? visible - server.responseEnd : null,
          };
        }, { path: route.path, start: nav.started, visible: nav.visible });
        const completed = requests.slice(firstRequest).filter(request => request.end !== undefined);
        const auth = completed.filter(request => request.path.startsWith("/auth/"));
        const db = completed.filter(request => request.path.startsWith("/rest/"));
        if (index >= 0) samples.push({
          duration, ...resource, authCalls: auth.length, dbCalls: db.length,
          authServiceMs: auth.reduce((sum, request) => sum + request.end - request.start, 0),
          dbServiceMs: db.reduce((sum, request) => sum + request.end - request.start, 0),
        });
      }
      console.log("Measured", route.name, samples.length);
      report.routes[route.name] = {
        samples,
        metrics: Object.fromEntries(Object.keys(samples[0]).map(key => [key, distribution(samples.map(sample => sample[key]))])),
      };
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, JSON.stringify(report, null, 2) + "\n");
  console.table(Object.fromEntries(Object.entries(report.routes).map(([name, value]) => [name, {
    p50: value.metrics.duration.p50, p95: value.metrics.duration.p95,
    authCalls: value.metrics.authCalls.p95, dbCalls: value.metrics.dbCalls.p95,
  }])));
}

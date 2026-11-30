import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { setTimeout } from "node:timers/promises";
import { chromium } from "@playwright/test";

const output = process.argv[2];
if (!output) throw new Error("Provide an output JSON path.");
const base = "http://127.0.0.1:3053";
const media = "/audio/vocabulary/v18/kids/book-word-uk.mp3";
const paths = ["/", "/demo/quiz", "/demo/maze-chase", "/samples/pronunciation", "/samples/learning/pictures"];
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "", SUPABASE_SECRET_KEY: "",
  VOICE_RECORDING_ENABLED: "0", VOICE_RECORDING_RELEASE_APPROVED: "0", APP_URL: base, VERCEL_ENV: "" };
if (await fetch(base).then(() => true, () => false)) throw new Error("Port 3053 is in use.");
const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3053"], { env, stdio: "inherit" });
let browser;
try {
  for (let attempt = 0; !(await fetch(base).then(response => response.ok, () => false)); attempt++) {
    if (attempt >= 60 || app.exitCode !== null) throw new Error("The isolated production build did not start.");
    await setTimeout(300);
  }
  browser = await chromium.launch();
  const report = { browser: browser.version(), conditions: "390×844, 4× CPU, 100 ms latency, 1.6 Mbps down, 750 Kbps up; three fresh contexts per route", routes: {},
    cacheControl: (await fetch(base + media, { method: "HEAD" })).headers.get("cache-control") };
  for (const path of paths) {
    const samples = [];
    for (let iteration = 0; iteration < 3; iteration++) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      try {
        const page = await context.newPage();
        const api = { apiHttpErrors: 0, apiRateLimited: 0, apiNetworkErrors: 0 };
        const appApi = request => ["fetch", "xhr"].includes(request.resourceType()) && new URL(request.url()).origin === base;
        page.on("response", response => {
          if (!appApi(response.request())) return;
          if (response.status() >= 400) api.apiHttpErrors++;
          if (response.status() === 429) api.apiRateLimited++;
        });
        page.on("requestfailed", request => { if (appApi(request)) api.apiNetworkErrors++; });
        const cdp = await context.newCDPSession(page);
        await cdp.send("Network.enable");
        await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 100, downloadThroughput: 200_000, uploadThroughput: 93_750 });
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        await page.addInitScript(() => {
          window.releaseVitals = { lcpMs: 0, layoutShifts: [] };
          new PerformanceObserver(list => {
            window.releaseVitals.lcpMs = list.getEntries().at(-1)?.startTime ?? 0;
          }).observe({ type: "largest-contentful-paint", buffered: true });
          new PerformanceObserver(list => {
            for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.releaseVitals.layoutShifts.push([entry.startTime, entry.value]);
          }).observe({ type: "layout-shift", buffered: true });
        });
        const response = await page.goto(base + path, { waitUntil: "load" });
        if (!response?.ok()) throw new Error(`Navigation failed: ${path}`);
        await setTimeout(800);
        const timing = await page.evaluate(() => {
          const all = performance.getEntriesByType("resource");
          const scripts = all.filter(entry => new URL(entry.name).pathname.endsWith(".js"));
          const navigation = performance.getEntriesByType("navigation")[0];
          const { lcpMs, layoutShifts } = window.releaseVitals;
          let firstShift = 0, lastShift = 0, session = 0, cls = 0;
          for (const [time, value] of layoutShifts) {
            if (time - firstShift > 5000 || time - lastShift > 1000) { firstShift = time; session = 0; }
            lastShift = time;
            session += value;
            cls = Math.max(cls, session);
          }
          return {
            jsRequests: scripts.length, jsEncodedBytes: scripts.reduce((sum, entry) => sum + entry.encodedBodySize, 0),
            mediaRequests: all.filter(entry => new URL(entry.name).pathname.startsWith("/audio/")).length,
            fcpMs: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0),
            lcpMs: Math.round(lcpMs), cls: Number(cls.toFixed(4)),
            loadMs: Math.round(navigation.loadEventEnd), heapBytes: performance.memory?.usedJSHeapSize ?? null,
          };
        });
        samples.push({ ...timing, ...api });
      } finally {
        await context.close();
      }
    }
    report.routes[path] = { samples, median: Object.fromEntries(Object.keys(samples[0]).map(key =>
      [key, samples.map(sample => sample[key]).sort((a, b) => a - b)[1]])) };
  }
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, JSON.stringify(report, null, 2) + "\n");
  console.table(Object.fromEntries(Object.entries(report.routes).map(([path, result]) => [path, result.median])));
  console.log("Pronunciation cache policy:", report.cacheControl);
} finally {
  await browser?.close();
  app.kill();
}

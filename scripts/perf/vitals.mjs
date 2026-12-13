/**
 * Web vitals on a phone profile, measured with Playwright and Chrome's own performance APIs (no Lighthouse dependency).
 * Usage: node scripts/perf/vitals.mjs [base=http://localhost:3100] [profile=slow4g|4g]
 * Run against a production build (`npm run build && npx next start -p 3100`): dev mode is not representative.
 * Also checks that the home hero photo is never upscaled (file width ≥ 90 % of the slot in device pixels).
 */
import { chromium, devices } from "@playwright/test";

const [base = "http://localhost:3100", profile = "slow4g"] = process.argv.slice(2);
const NETWORK = {
  slow4g: { latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
  "4g": { latency: 85, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8 },
}[profile];
if (!NETWORK) throw new Error(`Unknown profile: ${profile}`);

const PAGES = ["/", "/categories/refrigerateurs", "/search?q=frigo%20moins%20de%206000%20dh", "/products/refrigerateur-2-portes-450l-no-frost"];
const OBSERVE = `window.__m = { lcp: 0, cls: 0, blocking: 0 };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.blocking += Math.max(0, e.duration - 50); }).observe({ type: "longtask", buffered: true });`;

const browser = await chromium.launch();
console.log(`Profile ${profile}, CPU ×4, Pixel 7`);
for (const path of PAGES) {
  const context = await browser.newContext({ ...devices["Pixel 7"] });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, ...NETWORK });
  await page.addInitScript(OBSERVE);
  const res = await page.goto(base + path, { waitUntil: "load" });
  await page.waitForTimeout(2500);
  const m = await page.evaluate("window.__m");
  const js = await page.evaluate(`Math.round(performance.getEntriesByType("resource").filter((r) => r.initiatorType === "script").reduce((s, r) => s + r.transferSize, 0) / 1024)`);
  console.log(`${path.padEnd(48)} ${res.status()}  LCP ${String(Math.round(m.lcp)).padStart(5)} ms  CLS ${m.cls.toFixed(3)}  blocking ${Math.round(m.blocking)} ms  JS ${js} KB`);
  await context.close();
}

for (const [width, dpr] of [[360, 2.625], [430, 3], [600, 2], [600, 1], [768, 2], [1440, 1], [1440, 2]]) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, deviceScaleFactor: dpr });
  await page.goto(base + "/", { waitUntil: "load" });
  const r = await page.evaluate(`(() => { const i = document.querySelector("#hero-title").closest("section").querySelector("figure img");
    return { slot: i.getBoundingClientRect().width, file: +new URL(i.currentSrc).searchParams.get("w") }; })()`);
  const need = Math.round(r.slot * dpr);
  console.log(`hero ${width}px @${dpr}x: needs ${need} px, file ${r.file} px → ${r.file >= need * 0.9 ? "sharp" : "UPSCALED"}`);
  await page.close();
}
await browser.close();

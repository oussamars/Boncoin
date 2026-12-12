/**
 * Visual check helper: full-page screenshots at several widths + console errors and failed requests.
 * Usage: npx tsx scripts/shot.ts <path> <outDir> [widths=390,1440] [--viewport-only]
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [path = "/", outDir = "shots", widthsArg = "390,1440"] = process.argv.slice(2);
const viewportOnly = process.argv.includes("--viewport-only");
const base = process.env.BASE_URL ?? "http://localhost:3000";

async function main() {
  mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  for (const width of widthsArg.split(",").map(Number)) {
    const page = await browser.newPage({ viewport: { width, height: width < 800 ? 844 : 900 }, deviceScaleFactor: 1 });
    const problems: string[] = [];
    page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
    page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
    page.on("requestfailed", (r) => problems.push(`failed: ${r.url()} ${r.failure()?.errorText}`));
    page.on("response", (r) => r.status() >= 400 && problems.push(`HTTP ${r.status()}: ${r.url()}`));
    await page.goto(base + path, { waitUntil: "networkidle" });
    // Trigger lazy images before full-page capture.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const file = join(outDir, `${path.replace(/[^a-z0-9]+/gi, "_") || "home"}-${width}.jpg`);
    await page.screenshot({ path: file, fullPage: !viewportOnly, type: "jpeg", quality: 75 });
    if (process.argv.includes("--slices") && width < 800) {
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0, i = 0; y < height; y += 1600, i++) {
        await page.screenshot({ path: file.replace(".jpg", `-s${i}.jpg`), fullPage: true, clip: { x: 0, y, width, height: Math.min(1600, height - y) }, type: "jpeg", quality: 75 });
      }
    }
    console.log(`${file}${overflow > 0 ? `  ⚠ horizontal overflow ${overflow}px` : ""}`);
    problems.forEach((p) => console.log("   " + p));
    await page.close();
  }
  await browser.close();
}

main();

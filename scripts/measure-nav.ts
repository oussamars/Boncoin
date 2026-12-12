/** Measures the desktop category nav: needed width vs available. Usage: npx tsx scripts/measure-nav.ts [width] */
import { chromium } from "@playwright/test";
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: Number(process.argv[2] ?? 1440), height: 900 } });
  await p.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  const r = await p.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Rayons"] > div') as HTMLElement;
    return { scroll: nav.scrollWidth, client: nav.clientWidth };
  });
  console.log(r);
  await b.close();
})();

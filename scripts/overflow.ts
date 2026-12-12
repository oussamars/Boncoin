/** Lists elements overflowing the viewport horizontally. Usage: npx tsx scripts/overflow.ts <path> [width] */
import { chromium } from "@playwright/test";
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: Number(process.argv[3] ?? 390), height: 844 } });
  await p.goto((process.env.BASE_URL ?? "http://localhost:3000") + (process.argv[2] ?? "/"), { waitUntil: "networkidle" });
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)); }
    window.scrollTo(0, 0);
  });
  await p.waitForLoadState("networkidle");
  console.log("scrollWidth - innerWidth =", await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth));
  const all = process.argv.includes("--all");
  const out = await p.evaluate((all) => {
    const W = window.innerWidth; const res: string[] = []; void 0;
    for (const el of Array.from(document.querySelectorAll("body *"))) {
      const r = el.getBoundingClientRect();
      if (r.right > W + 1 && r.width > 0) {
        // skip children of horizontally scrollable containers
        let a = el.parentElement, scroll = false;
        while (a) { const o = getComputedStyle(a).overflowX; if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") { scroll = true; break; } a = a.parentElement; }
        if (all || !scroll) res.push((scroll ? "[in " + (a?.tagName ?? "") + "." + (a?.className?.toString() ?? "").slice(0, 40) + "] " : "") + `${el.tagName}.${(el.className?.toString() ?? "").slice(0, 90)} right=${Math.round(r.right)}`);
      }
    }
    return res.slice(0, 15);
  }, all);
  console.log(out.join("\n"));
  await b.close();
})();

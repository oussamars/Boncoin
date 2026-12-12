/**
 * Step 2 of image curation: render contact sheets of cached candidates so a person can pick photos.
 * Usage: npx tsx scripts/images/contact-sheet.ts <outDir> [prefix]
 */
import { readFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import type { Candidate } from "./search";
import { selections } from "./selections";
import { products } from "../../prisma/seed-data/products";

const [outDir = "contact-sheets", prefix = ""] = process.argv.slice(2);
const cache: Record<string, { query: string; candidates: Candidate[] }> = JSON.parse(
  readFileSync(join(__dirname, ".cache/candidates.json"), "utf8"),
);
const pendingOnly = process.argv.includes("--pending");
const live = new Set(products.map((p) => `product:${p.slug}`));
const keys = Object.keys(cache).filter(
  (k) => k.startsWith(prefix) && cache[k].candidates.length && (!pendingOnly || (live.has(k) && !selections[k])),
);
const PER_SHEET = 5;

function html(batch: string[]) {
  const rows = batch
    .map((key) => {
      const thumbs = cache[key].candidates
        .map((c, i) => {
          const src = `${c.raw}&w=220&h=275&fit=crop&q=60&auto=format`;
          return `<figure><img src="${src}"/><figcaption>${i}</figcaption></figure>`;
        })
        .join("");
      return `<section><h2>${key} <small>« ${cache[key].query} »</small></h2><div class="row">${thumbs}</div></section>`;
    })
    .join("");
  return `<!doctype html><html><head><style>
    body{font:14px system-ui;margin:12px;background:#fff}
    h2{font-size:16px;margin:10px 0 4px} small{color:#777;font-weight:400}
    .row{display:grid;grid-template-columns:repeat(12,1fr);gap:4px}
    figure{margin:0;position:relative} img{width:100%;aspect-ratio:4/5;object-fit:cover;display:block;background:#eee}
    figcaption{position:absolute;top:2px;left:2px;background:#000;color:#fff;font:700 15px system-ui;padding:1px 6px}
  </style></head><body>${rows}</body></html>`;
}

async function main() {
  mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1800, height: 900 } });
  for (let i = 0; i < keys.length; i += PER_SHEET) {
    await page.setContent(html(keys.slice(i, i + PER_SHEET)), { waitUntil: "networkidle" });
    const file = join(outDir, `sheet-${String(i / PER_SHEET + 1).padStart(2, "0")}.jpg`);
    await page.screenshot({ path: file, fullPage: true, type: "jpeg", quality: 70 });
    console.log(file, keys.slice(i, i + PER_SHEET).join(", "));
  }
  await browser.close();
}

main();

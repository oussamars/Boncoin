/**
 * Step 1 of image curation: query the official Unsplash API and cache candidate photos.
 * Usage: npx tsx scripts/images/search.ts [--only=slug1,slug2]
 * Respects the API rate limit (demo apps: 50 requests/hour) and can be re-run to resume.
 * The access key is read from .env and never printed.
 */
import "dotenv/config";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { collections } from "../../prisma/seed-data/collections";
import { products } from "../../prisma/seed-data/products";
import { selections } from "./selections";

const KEY = process.env.UNSPLASH_ACCESS_KEY;
if (!KEY) throw new Error("UNSPLASH_ACCESS_KEY is missing in .env");

const CACHE_DIR = join(__dirname, ".cache");
const CACHE = join(CACHE_DIR, "candidates.json");
mkdirSync(CACHE_DIR, { recursive: true });

export interface Candidate {
  id: string;
  width: number;
  height: number;
  color: string;
  alt: string | null;
  raw: string;
  thumb: string;
  author: string;
  authorUrl: string;
  pageUrl: string;
  downloadLocation: string;
}
type Cache = Record<string, { query: string; candidates: Candidate[] }>;

const cache: Cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};

const editorial = [
  { key: "editorial:hero", query: "bright living room interior natural light plants", orientation: "landscape" },
  { key: "editorial:store", query: "home decor store interior shelves", orientation: "landscape" },
];

// Priority order: homepage-visible items first.
const jobs = [
  ...editorial,
  ...collections.map((c) => ({ key: `collection:${c.slug}`, query: c.imageQuery, orientation: "landscape" })),
  ...products.map((p) => ({ key: `product:${p.slug}`, query: p.imageQuery, orientation: "portrait" })),
];

const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",");

/** The subset of the Unsplash photo object this script reads. */
interface UnsplashPhoto {
  id: string;
  width: number;
  height: number;
  color: string;
  alt_description: string | null;
  urls: { raw: string; small: string };
  user: { name: string; links: { html: string } };
  links: { html: string; download_location: string };
}

async function search(query: string, orientation: string) {
  const url = new URL("https://api.unsplash.com/search/photos");
  url.search = new URLSearchParams({ query, per_page: "12", orientation, content_filter: "high" }).toString();
  const res = await fetch(url, { headers: { Authorization: `Client-ID ${KEY}`, "Accept-Version": "v1" } });
  const remaining = Number(res.headers.get("x-ratelimit-remaining") ?? "0");
  if (!res.ok) throw Object.assign(new Error(`Unsplash ${res.status}`), { status: res.status, remaining });
  const body = (await res.json()) as { results: UnsplashPhoto[] };
  const candidates: Candidate[] = body.results.map((r) => ({
    id: r.id,
    width: r.width,
    height: r.height,
    color: r.color,
    alt: r.alt_description,
    raw: r.urls.raw,
    thumb: r.urls.small,
    author: r.user.name,
    authorUrl: r.user.links.html,
    pageUrl: r.links.html,
    downloadLocation: r.links.download_location,
  }));
  return { candidates, remaining };
}

async function main() {
  let done = 0;
  for (const job of jobs) {
    if (only && !only.some((o) => job.key.endsWith(`:${o}`))) continue;
    if ((cache[job.key] || selections[job.key]) && !only) continue;
    try {
      const { candidates, remaining } = await search(job.query, job.orientation);
      cache[job.key] = { query: job.query, candidates };
      writeFileSync(CACHE, JSON.stringify(cache, null, 1));
      done++;
      console.log(`${job.key}: ${candidates.length} candidates (quota left ${remaining})`);
      if (remaining <= 1) {
        console.log("Rate limit nearly reached: re-run in an hour to resume.");
        break;
      }
    } catch (err) {
      const e = err as Error & { status?: number };
      console.error(`${job.key}: ${e.message}`);
      if (e.status === 403 || e.status === 429 || e.status === 401) break;
    }
  }
  const total = jobs.length;
  console.log(`Fetched ${done} this run; ${Object.keys(cache).length}/${total} cached.`);
}

main();

/**
 * Step 4 of image curation: report each photo used to Unsplash, as its API guidelines require (a request to the
 * photo's `download_location`; the image itself is not downloaded, it stays hotlinked).
 * Usage: npx tsx scripts/images/track-downloads.ts
 * Resumable: reported photos are logged in scripts/images/download-log.json (committed, as evidence) and skipped.
 * Stops before the hourly quota (demo apps: 50 requests/hour) runs out. The access key is never printed.
 */
import "dotenv/config";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const KEY = process.env.UNSPLASH_ACCESS_KEY;
if (!KEY) throw new Error("UNSPLASH_ACCESS_KEY is missing in .env");

interface Provenance {
  source: string;
  photoId: string;
  downloadLocation?: string;
}
const images = JSON.parse(readFileSync(join(__dirname, "../../prisma/seed-data/images.json"), "utf8")) as Record<string, unknown>;
const LOG = join(__dirname, "download-log.json");
const log: Record<string, string> = existsSync(LOG) ? JSON.parse(readFileSync(LOG, "utf8")) : {};

/** Every Unsplash photo used by the seed (products, categories, collections, editorial), once each. */
function usedPhotos(): Map<string, string> {
  const out = new Map<string, string>();
  const visit = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(visit);
    else if (v && typeof v === "object") {
      const p = (v as { provenance?: Provenance }).provenance;
      if (p?.source === "unsplash" && p.downloadLocation) out.set(p.photoId, p.downloadLocation);
      else Object.values(v).forEach(visit);
    }
  };
  visit(images);
  return out;
}

async function main() {
  const photos = usedPhotos();
  const pending = [...photos].filter(([id]) => !log[id]);
  console.log(`${photos.size} photos used, ${photos.size - pending.length} already reported, ${pending.length} to report.`);
  for (const [id, location] of pending) {
    const url = new URL(location);
    if (url.hostname !== "api.unsplash.com") throw new Error(`Unexpected download location host for ${id}`);
    const res = await fetch(url, { headers: { Authorization: `Client-ID ${KEY}`, "Accept-Version": "v1" } });
    const remaining = Number(res.headers.get("x-ratelimit-remaining") ?? "0");
    if (!res.ok) {
      console.error(`${id}: Unsplash ${res.status}`);
      if (res.status === 401 || res.status === 403 || res.status === 429) break;
      continue;
    }
    log[id] = new Date().toISOString();
    writeFileSync(LOG, JSON.stringify(log, null, 1) + "\n");
    if (remaining <= 1) {
      console.log("Hourly quota nearly used: re-run in an hour to resume.");
      break;
    }
  }
  const left = [...photos.keys()].filter((id) => !log[id]).length;
  console.log(left ? `${left} photos still to report.` : "All photos used are reported to Unsplash.");
}

main();

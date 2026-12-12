import { expect, test } from "@playwright/test";

/** Visits every internal link reachable from key pages (one level) and checks status, images and console. */
test("no broken internal links, images or console errors", async ({ page, request }, info) => {
  test.skip(info.project.name !== "desktop", "crawl once");
  test.setTimeout(240_000);
  const seeds = ["/", "/categories/electromenager", "/products/refrigerateur-2-portes-450l-no-frost", "/store", "/credits"];
  const links = new Set<string>(seeds);
  for (const s of seeds) {
    await page.goto(s);
    for (const href of await page.locator("a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")!))) links.add(href.split("#")[0]);
  }
  const broken: string[] = [];
  for (const href of links) {
    const res = await request.get(href);
    if (res.status() >= 400) broken.push(`${res.status()} ${href}`);
  }
  for (const asset of ["/favicon.ico", "/icon.svg", "/robots.txt"]) {
    const res = await request.get(asset);
    if (res.status() >= 400) broken.push(`${res.status()} ${asset}`);
  }
  expect(broken).toEqual([]);

  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  for (const s of seeds) {
    await page.goto(s, { waitUntil: "networkidle" });
    const badImages = await page.locator("img").evaluateAll((imgs) =>
      (imgs as HTMLImageElement[]).filter((i) => i.complete && i.loading !== "lazy" && i.naturalWidth === 0).map((i) => i.src),
    );
    expect(badImages, s).toEqual([]);
  }
  expect(errors).toEqual([]);
});

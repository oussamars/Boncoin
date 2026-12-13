import { expect, test, type Page } from "@playwright/test";

/**
 * Arabic preparation (brief: "prepare translation dictionaries and RTL layout"): the site is French today, but its
 * layout uses logical (start/end) properties, so switching the document to right-to-left mirrors it without overflow.
 */
const PAGES = ["/", "/categories/refrigerateurs", "/search?q=frigo", "/products/refrigerateur-2-portes-450l-no-frost", "/compare?ids=p_bc0034,p_bc0032", "/checkout"];

async function toRtl(page: Page) {
  await page.evaluate(`document.documentElement.dir = "rtl"; document.documentElement.lang = "ar"`);
}
const centerX = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => {
    const b = el.getBoundingClientRect();
    return b.left + b.width / 2;
  });

test("French pages declare left-to-right; right-to-left mirrors every page without sideways scrolling", async ({ page }, info) => {
  const width = page.viewportSize()!.width;
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await toRtl(page);
    expect(await page.evaluate("document.documentElement.scrollWidth - innerWidth"), path).toBeLessThanOrEqual(0);
    // The logo moves to the right edge.
    expect(await centerX(page, "header a[href='/']"), path).toBeGreaterThan(width / 2);
    if (info.project.name === "mobile") {
      // The first bottom-bar item (Accueil) moves to the right.
      expect(await centerX(page, "nav[aria-label='Navigation principale'] li"), path).toBeGreaterThan(width / 2);
    }
  }
});

test("right-to-left keeps amounts and values readable, and flips directional arrows", async ({ page }) => {
  await page.goto("/products/refrigerateur-2-portes-450l-no-frost");
  await toRtl(page);
  // "8 990 DH": the amount stays left of its currency (isolated left-to-right run).
  const price = page.locator("main [dir='ltr']").filter({ hasText: "DH" }).first();
  const amount = await price.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el.firstChild!);
    return range.getBoundingClientRect().left;
  });
  const currency = await price.locator("span").last().evaluate((el) => el.getBoundingClientRect().left);
  expect(currency).toBeGreaterThan(amount);
  // Breadcrumb chevrons point the other way.
  const chevron = page.getByRole("navigation", { name: "Fil d'Ariane" }).locator("svg").first();
  expect(await chevron.evaluate((el) => getComputedStyle(el).scale)).toMatch(/^-1\b/);
});

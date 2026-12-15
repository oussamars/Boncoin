import { expect, test } from "@playwright/test";

const prices = async (page: import("@playwright/test").Page) =>
  (await page.locator("article .type-price").allTextContents()).map((t) => Number(t.replace(/\D/g, "")));

test("sorting by price persists in the URL and orders the grid", async ({ page }) => {
  await page.goto("/categories/electromenager");
  await page.getByLabel("Trier par").selectOption("prix-croissant");
  await expect(page).toHaveURL(/tri=prix-croissant/);
  await expect.poll(async () => {
    const p = await prices(page);
    return p.length > 3 && p.every((v, i) => i === 0 || p[i - 1] <= v);
  }).toBe(true);
  await page.reload();
  await expect(page.getByLabel("Trier par")).toHaveValue("prix-croissant");
  await page.getByLabel("Trier par").selectOption("prix-decroissant");
  await expect.poll(async () => {
    const p = await prices(page);
    return p.length > 3 && p.every((v, i) => i === 0 || p[i - 1] >= v);
  }).toBe(true);
});

test("choosing a variant updates price and stock", async ({ page }) => {
  await page.goto("/products/tapis-geometrique-ras");
  const panel = page.locator("main");
  await expect(panel.getByText("1 290").first()).toBeVisible();
  await page.getByText("200 × 290 cm", { exact: true }).click();
  await expect(panel.getByText("1 990").first()).toBeVisible();
  await expect(panel.getByText("Plus que 2 en stock")).toBeVisible();
});

test("product photos are credited as illustrations", async ({ page }) => {
  await page.goto("/products/refrigerateur-2-portes-450l-no-frost");
  await expect(page.getByText(/Photo d.illustration/).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "House Method" })).toHaveAttribute("href", /unsplash\.com/);
});

test("mobile: category sheet opens, navigates and closes", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "bottom navigation is mobile only");
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  await nav.getByRole("button", { name: "Catégories" }).click();
  const sheet = page.getByRole("dialog", { name: "Catégories" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "Fermer" }).click();
  await expect(sheet).toBeHidden();
  await nav.getByRole("button", { name: "Catégories" }).click();
  await sheet.getByText("Électroménager", { exact: true }).click();
  await sheet.getByRole("link", { name: /Réfrigérateurs/ }).click();
  await expect(page).toHaveURL(/\/categories\/refrigerateurs/);
  await expect(sheet).toBeHidden();
  await nav.getByRole("link", { name: "Favoris" }).click();
  await expect(page).toHaveURL(/\/favorites/);
});

test("desktop: editorial links are reachable at every width", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop");
  for (const width of [1024, 1200, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    for (const name of ["Par pièce", "Nouveautés", "Promotions"]) {
      await expect(page.getByRole("link", { name, exact: true }).filter({ visible: true }).first(), `${name} @${width}`).toBeVisible();
    }
  }
});

test("home hero: on phones the photo comes right after the headline, on screen and in focus order", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "Phone layout");
  await page.goto("/");
  const decorer = page.getByRole("link", { name: "Décorer." });
  const photo = page.locator("#hero-title").locator("xpath=ancestor::section").locator("figure");
  const intro = page.getByText(/tout le magasin de Tassila/);
  // On screen: headline links, then the photo, then the text, and the photo starts in the first screen.
  const [d, f, t] = await Promise.all([decorer.boundingBox(), photo.boundingBox(), intro.boundingBox()]);
  expect(d!.y).toBeLessThan(f!.y);
  expect(f!.y + f!.height).toBeLessThan(t!.y);
  expect(f!.y).toBeLessThan(page.viewportSize()!.height / 2);
  // Keyboard: the next stop after "Décorer." is a product marker on the photo.
  await decorer.focus();
  await page.keyboard.press("Tab");
  await expect(photo.locator(":focus")).toHaveCount(1);
});

test("mobile: the category sheet opens and closes before JavaScript runs (native commands)", async ({ browser }, info) => {
  test.skip(info.project.name !== "mobile", "bottom navigation is mobile only");
  // No JavaScript at all: the worst case of a tap before hydration on a slow phone.
  const context = await browser.newContext({ ...info.project.use, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("button", { name: "Catégories" }).click();
  const sheet = page.getByRole("dialog", { name: "Catégories" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "Fermer" }).click();
  await expect(sheet).toBeHidden();
  await context.close();
});

test("phones: every form field is at least 16 px, so iOS Safari does not zoom on focus", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "Phone layout");
  const pages = ["/", "/search?q=frigo", "/categories/refrigerateurs", "/products/refrigerateur-retro-260l", "/scanner", "/checkout", "/admin/login"];
  const small: string[] = [];
  for (const path of pages) {
    await page.goto(path);
    await page.locator("main").waitFor();
    const found: string[] = await page.evaluate(`[...document.querySelectorAll("input:not([type=checkbox]):not([type=radio]):not([type=hidden]), select, textarea")]
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
      .map((el) => (el.id || el.name || el.tagName) + " " + getComputedStyle(el).fontSize)`);
    small.push(...found.map((f) => `${path}: ${f}`));
  }
  expect(small).toEqual([]);
});

test("product page: specs show the first rows, the rest (with the reference) unfolds on demand", async ({ page }) => {
  await page.goto("/products/refrigerateur-2-portes-450l-no-frost");
  const specs = page.getByRole("region", { name: "Caractéristiques" });
  await expect(specs.getByText("Type", { exact: true })).toBeVisible();
  await expect(specs.getByText("Niveau sonore", { exact: true })).toBeHidden();
  await specs.getByText(/Voir toutes les caractéristiques \(\d+\)/).click();
  await expect(specs.getByText("Niveau sonore", { exact: true })).toBeVisible();
  await expect(specs.getByText("BC-0034", { exact: true })).toBeVisible();
  await specs.getByText("Masquer les autres caractéristiques").click();
  await expect(specs.getByText("Niveau sonore", { exact: true })).toBeHidden();
});

test("phones: home sections are swipeable rails, not long stacked grids", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "Phone layout");
  await page.goto("/");
  for (const title of ["Nos rayons", "Nouveautés", "Par pièce", "Un salon qui change, sans tout changer", "Vos projets"]) {
    const list = page.getByRole("heading", { name: title, level: 2 }).locator("xpath=ancestor::section[1]").locator("ul").filter({ has: page.locator("li") }).first();
    const [a, b] = await list.locator(":scope > li").evaluateAll((items) => items.slice(0, 2).map((li) => li.getBoundingClientRect().toJSON()));
    expect(Math.abs(a.top - b.top), title).toBeLessThan(2); // side by side
    expect(await list.evaluate((el) => el.scrollWidth > el.clientWidth), title).toBe(true); // more to swipe
  }
  expect(await page.evaluate("document.documentElement.scrollWidth - innerWidth")).toBeLessThanOrEqual(0);
  // An index page keeps every collection visible: no rail on /pieces.
  await page.goto("/pieces");
  expect(await page.evaluate(`[...document.querySelectorAll("main ul")].filter((u) => getComputedStyle(u).overflowX === "auto").length`)).toBe(0);
});

test("phones: the footer folds its link lists, keeps the store visible, and follows the store block without a gap", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "Phone layout");
  await page.goto("/");
  const footer = page.locator("footer");
  const cuisine = footer.getByRole("link", { name: "Cuisine", exact: true });
  await expect(cuisine).toBeHidden();
  await expect(footer.getByText("Zone Industrielle Tassila", { exact: false })).toBeVisible();
  await footer.locator("summary", { hasText: "Rayons" }).click();
  await expect(cuisine).toBeVisible();
  expect((await cuisine.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  const gap = await page.evaluate(`(() => { const s = document.querySelector('section[aria-labelledby="store-title"]'); return Math.round(document.querySelector("footer").getBoundingClientRect().top - s.getBoundingClientRect().bottom); })()`);
  expect(gap).toBe(0);
});

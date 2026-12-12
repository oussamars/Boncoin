import { expect as baseExpect, test, type Page } from "@playwright/test";

// Filter changes update the URL only once the server answers: allow for a busy dev server.
const expect = baseExpect.configure({ timeout: 15_000 });

const cards = (page: Page) => page.getByRole("article");
const count = (page: Page) => page.getByText(/^\d+ produits?$/);
const isDesktop = (name: string) => name === "desktop";

/** Filters live in the sidebar on desktop and in a drawer on mobile. */
async function openFilters(page: Page, projectName: string) {
  // Clicks before hydration would only tick the native box.
  await page.waitForLoadState("networkidle");
  if (!isDesktop(projectName)) await page.getByRole("button", { name: /^Filtrer/ }).click();
  return isDesktop(projectName) ? page.getByRole("complementary", { name: "Filtres" }) : page.getByRole("dialog", { name: "Filtres" });
}

test("category filters update the URL, survive a reload and can be removed", async ({ page }, info) => {
  await page.goto("/categories/refrigerateurs");
  await expect(count(page)).toHaveText("4 produits");
  const panel = await openFilters(page, info.project.name);
  await panel.getByRole("checkbox", { name: /^450\s?L/ }).check();
  await expect(page).toHaveURL(/capacite=450/);
  await panel.getByRole("checkbox", { name: /^540\s?L/ }).check();
  await expect(page).toHaveURL(/capacite=450&capacite=540/);
  if (!isDesktop(info.project.name)) {
    await page.getByRole("button", { name: "Voir les 2 produits" }).click();
    await expect(page.getByRole("dialog", { name: "Filtres" })).toBeHidden();
  }
  await expect(cards(page)).toHaveCount(2);

  await page.reload();
  await expect(cards(page)).toHaveCount(2);
  const active = page.getByRole("list", { name: "Filtres actifs" });
  await expect(active.getByRole("link")).toHaveCount(2);

  await active.getByRole("link", { name: /540/ }).click();
  await expect(page).not.toHaveURL(/540/);
  await expect(cards(page)).toHaveCount(1);
  await page.getByRole("link", { name: "Tout effacer" }).first().click();
  await expect(cards(page)).toHaveCount(4);
  await expect(page).toHaveURL(/\/categories\/refrigerateurs$/);
});

test("price filter validates and applies", async ({ page }, info) => {
  await page.goto("/categories/refrigerateurs");
  const panel = await openFilters(page, info.project.name);
  await panel.getByLabel("Minimum").fill("9000");
  await panel.getByLabel("Maximum").fill("3000");
  await panel.getByRole("button", { name: "Appliquer le prix" }).click();
  await expect(panel.getByText("Le prix minimum dépasse le prix maximum.")).toBeVisible();
  await panel.getByLabel("Minimum").fill("");
  await panel.getByLabel("Maximum").fill("6000");
  await panel.getByRole("button", { name: "Appliquer le prix" }).click();
  await expect(page).toHaveURL(/prix_max=6000/);
  if (!isDesktop(info.project.name)) await page.getByRole("button", { name: /^Voir/ }).click();
  await expect(page.getByRole("list", { name: "Filtres actifs" })).toContainText("Prix max. : 6 000 DH");
  for (const price of await page.getByRole("article").getByText(/DH/).allTextContents()) {
    expect(Number(price.replace(/\D/g, "")) / (price.includes(",") ? 100 : 1)).toBeLessThanOrEqual(6000);
  }
});

test("search results can be filtered by rayon and sorted", async ({ page }, info) => {
  await page.goto("/search?q=miroir");
  await expect(cards(page).nth(1)).toBeVisible();
  const panel = await openFilters(page, info.project.name);
  await panel.getByRole("checkbox", { name: /^Disponible uniquement/ }).check();
  await expect(page).toHaveURL(/dispo=1/);
  if (!isDesktop(info.project.name)) await page.getByRole("button", { name: /^Voir|Aucun produit/ }).click();
  await page.getByLabel("Trier par").selectOption("prix-croissant");
  await expect(page).toHaveURL(/q=miroir.*dispo=1.*tri=prix-croissant|tri=prix-croissant.*dispo=1/);
});

test("filters that exclude everything offer to clear them", async ({ page }) => {
  await page.goto("/categories/refrigerateurs?prix_max=10");
  await expect(page.getByText("Aucun produit ne correspond à ces filtres")).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Tout effacer" }).last().click();
  await expect(cards(page)).toHaveCount(4);
});

test("quick successive ticks keep every choice", async ({ page }, info) => {
  test.skip(!isDesktop(info.project.name));
  await page.goto("/categories/refrigerateurs");
  const panel = await openFilters(page, info.project.name);
  await panel.getByRole("checkbox", { name: /^260\s?L/ }).click();
  await panel.getByRole("checkbox", { name: /^340\s?L/ }).click();
  await panel.getByRole("checkbox", { name: /^450\s?L/ }).click();
  await expect(page).toHaveURL(/capacite=260&capacite=340&capacite=450/);
  await expect(cards(page)).toHaveCount(3);
});

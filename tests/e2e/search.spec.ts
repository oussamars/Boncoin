import { expect, test } from "@playwright/test";

const cards = (page: import("@playwright/test").Page) => page.getByRole("article");

for (const [query, expected] of [
  ["refrigirateur", /Réfrigérateur/],
  ["ثلاجة", /Réfrigérateur/],
  ["miroir led", /Miroir LED/],
  ["BC-0001", /Miroir rond doré/],
] as const) {
  test(`search "${query}" finds the right products`, async ({ page }) => {
    await page.goto(`/search?q=${encodeURIComponent(query)}`);
    await expect(cards(page).first()).toContainText(expected);
  });
}

test("a budget becomes a visible criterion and filters prices", async ({ page }) => {
  await page.goto(`/search?q=${encodeURIComponent("frigo moins de 5000 dh")}`);
  await expect(page.getByRole("list", { name: "Critères compris dans votre recherche" })).toContainText("Budget : jusqu'à 5 000 DH");
  await expect(page.getByText(/^1 produit$/)).toBeVisible();
  await expect(cards(page)).toHaveCount(1);
});

test("a capacity is understood: air fryer 6l", async ({ page }) => {
  await page.goto(`/search?q=${encodeURIComponent("air fryer 6l")}`);
  await expect(page.getByRole("list", { name: "Critères compris dans votre recherche" })).toContainText("Capacité : 6 L");
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).first()).toContainText("6 L");
});

test("too tight a budget offers the matches without it", async ({ page }) => {
  await page.goto(`/search?q=${encodeURIComponent("frigo moins de 1000 dh")}`);
  await expect(page.getByText("Aucun produit ne correspond à ces critères")).toBeVisible();
  await page.getByRole("link", { name: "Voir les 4 produits" }).click();
  await expect(page).toHaveURL(/\/search\?q=frigo$/);
  await expect(cards(page)).toHaveCount(4);
});

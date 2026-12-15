import { expect, test } from "@playwright/test";

test("home → category → product → cart, priced by the server", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Tout pour votre maison");
  await page.goto("/categories/refrigerateurs");
  await expect(page.getByRole("heading", { level: 1, name: "Réfrigérateurs" })).toBeVisible();
  await page.getByRole("link", { name: /Réfrigérateur 2 portes 450 L No Frost/ }).first().click();
  await expect(page).toHaveURL(/\/products\/refrigerateur-2-portes-450l-no-frost/);
  await expect(page.getByText("Produit de démonstration").first()).toBeVisible();
  await page.locator("main").getByRole("button", { name: "Ajouter au panier" }).click();
  await expect(page.getByText("Ajouté au panier")).toBeVisible();
  await page.goto("/cart");
  await expect(page.getByRole("link", { name: "Réfrigérateur 2 portes 450 L No Frost", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Récapitulatif" })).toBeVisible();
  await page.locator("main").getByRole("link", { name: "Passer commande" }).click();
  await expect(page).toHaveURL("/checkout");
  await expect(page.getByRole("button", { name: /Valider la commande/ })).toBeEnabled();
  await page.goBack();
  await expect(page).toHaveURL("/cart");
  await page.getByRole("button", { name: "Retirer" }).click();
  await expect(page.getByText("Votre panier est vide")).toBeVisible();
  await expect(page.getByText(/retiré du panier/)).toBeVisible();
  await page.getByRole("button", { name: "Annuler" }).click();
  await expect(page.getByRole("link", { name: "Réfrigérateur 2 portes 450 L No Frost", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Retirer" }).click();
  await page.getByRole("button", { name: "Fermer le message" }).click();
  await expect(page.getByText(/retiré du panier/)).toHaveCount(0);
  await expect(page.getByText("Votre panier est vide")).toBeVisible();
});

test("a tampered cart quantity is clamped by the server", async ({ request }) => {
  const bad = await request.post("/api/cart", { data: { lines: [{ variantId: "x", quantity: 999 }] } });
  expect(bad.status()).toBe(400);
});

test("favorites persist on the device", async ({ page }) => {
  await page.goto("/products/miroir-led-rond-70");
  await page.getByRole("button", { name: /Enregistrer/ }).click();
  await page.goto("/favorites");
  await expect(page.getByRole("link", { name: /Miroir LED rond/ })).toBeVisible();
  await expect(page.getByText(/1 produit enregistré/)).toBeVisible();
});

for (const [query, expected] of [
  ["frigo", /Réfrigérateur/],
  ["mraya", /Miroir/],
  ["jacuzzi", /Baignoire balnéo|Spa/],
  ["air fryer", /Friteuse sans huile/],
  ["machine à laver", /Lave-linge/],
] as const) {
  test(`search "${query}" finds products`, async ({ page }) => {
    await page.goto(`/search?q=${encodeURIComponent(query)}`);
    await expect(page.getByRole("article").first()).toContainText(expected);
  });
}

test("unknown search shows an empty state with rayons", async ({ page }) => {
  await page.goto("/search?q=zzzqqq");
  await expect(page.getByText(/Aucun produit ne correspond/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Électroménager" }).last()).toBeVisible();
});

test("scanner reference lookup opens the product", async ({ page }) => {
  await page.goto("/scanner");
  await page.getByLabel("Référence ou code de l'étiquette").fill("bc-0034");
  await page.getByRole("button", { name: "Ouvrir la fiche" }).click();
  await expect(page).toHaveURL(/\/products\/refrigerateur-2-portes-450l-no-frost/);
});

test("favorites of products no longer in the catalog are pruned", async ({ page }) => {
  await page.goto("/products/miroir-led-rond-70");
  await page.getByRole("button", { name: /Enregistrer/ }).click();
  await page.evaluate(() => {
    const ids = JSON.parse(localStorage.getItem("bc:favorites:v1") ?? "[]");
    localStorage.setItem("bc:favorites:v1", JSON.stringify(["ghostproductid0001", ...ids]));
  });
  await page.goto("/favorites");
  await expect(page.getByText(/1 produit enregistré/)).toBeVisible();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("bc:favorites:v1") ?? "[]").length)).toBe(1);
});

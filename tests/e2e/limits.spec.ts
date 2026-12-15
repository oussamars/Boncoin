import { expect, test } from "@playwright/test";

test.describe("rate limiting", () => {
  test("product lookups are limited per client", async ({ request }, info) => {
    test.skip(info.project.name !== "desktop", "server behaviour, run once");
    // A unique forwarded address keeps this client's counter separate from the other tests.
    const headers = { "x-real-ip": `203.0.113.${Math.floor(Math.random() * 200) + 1}` };
    test.setTimeout(120_000);
    // Exhaust the 600/min budget quickly: concurrent batches instead of 600 sequential round trips.
    const statuses: number[] = [];
    for (let batch = 0; batch < 12; batch++) {
      const res = await Promise.all(Array.from({ length: 50 }, () => request.get("/api/products?ids=p_bc0001", { headers })));
      statuses.push(...res.map((r) => r.status()));
    }
    expect(statuses.every((s) => s === 200)).toBe(true);
    const last = await request.get("/api/products?ids=p_bc0001", { headers });
    expect(last.status()).toBe(429);
    expect(Number(last.headers()["retry-after"])).toBeGreaterThan(0);
    expect((await last.json()).error).toMatch(/Trop de requêtes/);
  });
});

test("scanner explains an invalid reference inline", async ({ page }) => {
  await page.goto("/scanner");
  await page.getByLabel("Référence ou code de l'étiquette").fill("BC 00/34");
  await page.getByRole("button", { name: "Ouvrir la fiche" }).click();
  // Next's route announcer is also role=alert: target the field's own message.
  await expect(page.locator("#ref-error")).toContainText("lettres, chiffres et tirets");
  // The typed reference stays in the field so it can be corrected.
  await expect(page.getByLabel("Référence ou code de l'étiquette")).toHaveValue("BC 00/34");
  await expect(page).toHaveURL(/\/scanner$/);
});

test("cart explains a busy server and recovers on retry", async ({ page }) => {
  await page.goto("/products/miroir-led-rond-70");
  await page.locator("main").getByRole("button", { name: "Ajouter au panier" }).click();
  let busy = true;
  await page.route("**/api/cart", (route) =>
    busy
      ? route.fulfill({ status: 429, headers: { "Retry-After": "7" }, json: { error: "Trop de requêtes." } })
      : route.continue(),
  );
  await page.goto("/cart");
  await expect(page.getByText("Beaucoup de demandes en même temps. Réessayez dans 7 s.")).toBeVisible();
  busy = false;
  await page.getByRole("button", { name: "Réessayer" }).click();
  await expect(page.getByRole("heading", { name: "Récapitulatif" })).toBeVisible();
});

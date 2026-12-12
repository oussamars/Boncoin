import AxeBuilder from "@axe-core/playwright";
import { expect as baseExpect, test, type Page } from "@playwright/test";

const expect = baseExpect.configure({ timeout: 10_000 });

/** The header field visible at this viewport (desktop and mobile headers each have one). */
async function field(page: Page) {
  await page.goto("/");
  const box = page.getByRole("combobox", { name: "Rechercher un produit" }).locator("visible=true").first();
  // Typing before hydration would bypass the combobox: wait until React has attached to the field.
  await box.evaluate((el) => new Promise<void>((resolve) => {
    const check = () => (Object.keys(el).some((k) => k.startsWith("__reactProps")) ? resolve() : setTimeout(check, 50));
    check();
  }));
  await box.click();
  return box;
}

test("suggests rayons and products after 2 characters", async ({ page }) => {
  const box = await field(page);
  await box.pressSequentially("r");
  await expect(box).toHaveAttribute("aria-expanded", "false");
  await box.pressSequentially("efri");
  const list = page.getByRole("listbox", { name: "Suggestions de recherche" }).locator("visible=true");
  await expect(list.getByRole("group", { name: "Rayons" }).getByRole("option").first()).toContainText("Réfrigérateurs");
  await expect(list.getByRole("group", { name: "Produits" }).getByRole("option").first()).toContainText("Réfrigérateur");
  await expect(list.getByRole("option", { name: /^Voir les \d+ résultats? pour « refri »/ })).toBeVisible();
  await expect(box).toHaveAttribute("aria-expanded", "true");
});

test("keyboard: arrows move, Enter opens the suggestion, Escape closes", async ({ page }) => {
  const box = await field(page);
  await box.pressSequentially("mraya");
  const list = page.getByRole("listbox", { name: "Suggestions de recherche" }).locator("visible=true");
  await expect(list.getByRole("option").first()).toBeVisible();
  await box.press("ArrowDown");
  const first = list.getByRole("option").first();
  await expect(first).toHaveAttribute("aria-selected", "true");
  await expect(box).toHaveAttribute("aria-activedescendant", (await first.getAttribute("id"))!);
  await box.press("Escape");
  await expect(box).toHaveAttribute("aria-expanded", "false");
  // A closed list reopens on ArrowDown with the first option selected.
  await box.press("ArrowDown");
  await expect(box).toHaveAttribute("aria-expanded", "true");
  await expect(first).toHaveAttribute("aria-selected", "true");
  await box.press("Enter");
  await expect(page).toHaveURL(/\/categories\/miroirs$/);
});

test("Enter without a selection searches the typed text and remembers it", async ({ page }) => {
  const box = await field(page);
  await box.pressSequentially("frigo moins de 5000 dh");
  await box.press("Enter");
  await expect(page).toHaveURL(/\/search\?q=frigo\+moins\+de\+5000\+dh|\/search\?q=frigo%20moins%20de%205000%20dh/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("frigo moins de 5000 dh");

  const again = await field(page);
  const recent = page.getByRole("group", { name: "Recherches récentes" }).locator("visible=true");
  await expect(recent.getByRole("option", { name: "frigo moins de 5000 dh" })).toBeVisible();
  await page.getByRole("button", { name: "Effacer l'historique" }).locator("visible=true").click();
  await expect(again).toHaveAttribute("aria-expanded", "false");
});

test("clicking a product suggestion opens it", async ({ page }) => {
  const box = await field(page);
  await box.pressSequentially("air fryer");
  const option = page.getByRole("group", { name: "Produits" }).locator("visible=true").getByRole("option").first();
  await expect(option).toContainText("Friteuse sans huile");
  await option.click();
  await expect(page).toHaveURL(/\/products\/friteuse/);
});

test("says so when nothing matches", async ({ page }) => {
  const box = await field(page);
  await box.pressSequentially("zzqx");
  await expect(page.getByText("Aucune suggestion. Appuyez sur Entrée pour lancer la recherche.").locator("visible=true")).toBeVisible();
});

test("the suggest endpoint validates its input", async ({ request }) => {
  expect((await request.get("/api/search/suggest?q=f")).status()).toBe(400);
  const res = await request.get(`/api/search/suggest?q=${encodeURIComponent("ثلاجة")}`);
  expect(res.status()).toBe(200);
  expect((await res.json()).categories[0].slug).toBe("refrigerateurs");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the search form still submits", async ({ page }) => {
    await page.goto("/");
    const box = page.getByRole("combobox", { name: "Rechercher un produit" }).locator("visible=true").first();
    await box.fill("miroir");
    await box.press("Enter");
    await expect(page).toHaveURL(/\/search\?q=miroir/);
  });
});

test("the open suggestion list passes axe", async ({ page }) => {
  const box = await field(page);
  await box.pressSequentially("frigo");
  await expect(page.getByRole("option").locator("visible=true").first()).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.filter((v) => v.impact !== "minor").map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test("keyboard users can reach and use Effacer l'historique", async ({ page }) => {
  let box = await field(page);
  await box.pressSequentially("tapis");
  await box.press("Enter");
  await expect(page).toHaveURL(/q=tapis/);
  box = await field(page);
  await expect(page.getByRole("option", { name: "tapis" }).locator("visible=true")).toBeVisible();
  const clear = page.getByRole("button", { name: "Effacer l'historique" }).locator("visible=true");
  for (let i = 0; i < 4 && !(await clear.evaluate((el) => el === document.activeElement).catch(() => false)); i++) await page.keyboard.press("Tab");
  await expect(clear).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(box).toBeFocused();
  await expect(box).toHaveAttribute("aria-expanded", "false");
});

test("Enter that confirms an input-method composition does not pick a suggestion", async ({ page }) => {
  const box = await field(page);
  await box.pressSequentially("mraya");
  await expect(page.getByRole("option").locator("visible=true").first()).toBeVisible();
  await box.press("ArrowDown");
  await box.dispatchEvent("keydown", { key: "Enter", isComposing: true, bubbles: true });
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/\/$/);
  await expect(box).toHaveAttribute("aria-expanded", "true");
});

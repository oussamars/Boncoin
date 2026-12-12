import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { demoQrCode } from "../../src/lib/qr/demo-codes";

const pages = [
  "/",
  "/categories/electromenager",
  "/categories/refrigerateurs?capacite=450&dispo=1",
  "/collections/salon",
  "/products/refrigerateur-2-portes-450l-no-frost",
  "/products/tapis-geometrique-ras",
  "/search?q=frigo",
  "/search?q=zzzqqq",
  "/search?q=frigo%20moins%20de%201000%20dh",
  "/favorites",
  "/compare?ids=p_bc0033,p_bc0034",
  "/compare",
  "/checkout",
  "/cart",
  "/store",
  "/scanner",
  "/scanner?etat=inconnu&code=ZZZZZZ",
  `/q/${demoQrCode("BC-0034")}`,
  "/credits",
  "/admin/login",
  "/page-inexistante",
];

for (const path of pages) {
  test(`a11y: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const blocking = violations
      .filter((v) => v.impact !== "minor")
      .map((v) => `${v.impact} ${v.id}: ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
    expect(blocking, blocking.join("\n")).toEqual([]);
  });
}

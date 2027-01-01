import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const site = "http://localhost:4331";
const consoleApp = "http://localhost:4332";

/** Fails the test on any console error or uncaught exception. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("four frameworks hydrate and share one store", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(`${site}/islands/`);
  const counts = page.locator("output");
  await expect(counts).toHaveCount(4);
  // An island only responds once hydrated, so keep clicking each until the count moves.
  for (const [index, button] of (
    await page.getByRole("button", { name: "Increment" }).all()
  ).entries()) {
    await button.scrollIntoViewIfNeeded();
    await expect(async () => {
      await button.click();
      await expect(counts.nth(index)).not.toHaveText(/^0\b/, { timeout: 500 });
    }).toPass();
  }
  const texts = await counts.allInnerTexts();
  expect(new Set(texts).size, `all four agree: ${texts.join(" | ")}`).toBe(1);
  expect(errors).toEqual([]);
});

for (const [name, url] of [
  ["docs home", `${site}/`],
  ["landing page", `${site}/company/`],
  ["console overview", `${consoleApp}/`],
  ["console invoices", `${consoleApp}/invoices`],
] as const) {
  test(`${name} has no accessibility violations or console errors`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(url);
    await page.waitForLoadState("networkidle");
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

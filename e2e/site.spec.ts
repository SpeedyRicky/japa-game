import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openAsPlayer } from "./helpers";

test("security headers on every page", async ({ request }) => {
  for (const path of ["/", "/privacy", "/terms"]) {
    const h = (await request.get(path)).headers();
    expect(h["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(h["x-frame-options"], path).toBe("DENY");
    expect(h["x-content-type-options"], path).toBe("nosniff");
    expect(h["referrer-policy"], path).toBeTruthy();
    expect(h["x-powered-by"], path).toBeUndefined();
  }
});

test("robots, sitemap and a friendly 404", async ({ page, request }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap:");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/privacy");
  const r = await page.goto("/no-such-page");
  expect(r?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "Back to the game" })).toBeVisible();
});

test("Delete all my data removes everything the game kept", async ({ page }) => {
  await openAsPlayer(page);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("japa.")).length)).toBeGreaterThan(0);
  await page.goto("/privacy");
  await page.getByRole("button", { name: "Delete all my data" }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await expect(page.getByRole("status")).toContainText("deleted");
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("japa.")))).toEqual([]);
});

for (const path of ["/", "/privacy", "/terms"]) {
  test(`accessibility: no serious problems on ${path}`, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "one engine is enough for the scan");
    if (path === "/") await openAsPlayer(page); else await page.goto(path);
    const { violations } = await new AxeBuilder({ page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"] }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  });
}

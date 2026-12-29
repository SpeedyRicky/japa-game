import { readFileSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";

/** A signed-in player (Tolu, Lagos) at the start of the first scene, with no Animations choice saved. */
export const PLAYER: Record<string, string> = JSON.parse(readFileSync(path.join(__dirname, "fixtures/player.json"), "utf8"));

export async function openAsPlayer(page: Page, extra: Record<string, string> = {}) {
  await page.addInitScript((s) => {
    if (sessionStorage.getItem("e2e-seeded")) return;
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    sessionStorage.setItem("e2e-seeded", "1");
  }, { ...PLAYER, ...extra });
  // Browser errors (blocked scripts, crashes) go to the test log, so a failure says why.
  page.on("console", (m) => { if (m.type() === "error") console.log(`[browser] ${m.text()}`); });
  page.on("pageerror", (e) => console.log(`[page error] ${e.message}`));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  // The first-play tips come up a moment after the page: close them when they do.
  for (let i = 0; i < 6; i++) {
    const tip = page.getByRole("button", { name: /^(Skip|Got it)$/ }).filter({ visible: true });
    if (await tip.count()) { await tip.first().click(); i = 0; } else await page.waitForTimeout(300);
  }
}

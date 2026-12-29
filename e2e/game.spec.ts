import { expect, test } from "@playwright/test";
import path from "node:path";
import { openAsPlayer } from "./helpers";

test("fits the phone: one header row, the rest in More, no sideways scroll", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone layout");
  await openAsPlayer(page);
  await expect(page.getByRole("button", { name: /Pathways/ })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: "More", exact: true }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("button", { name: /^Animations: 3D/ })).toBeVisible(); // 3D by default
  await expect(sheet.getByRole("link", { name: /Privacy/ })).toBeVisible();
  await expect(sheet.getByRole("button", { name: /Reset run/ })).toBeVisible();
});

test("a choice plays a film with recorded voices", async ({ page }) => {
  const voices: string[] = [];
  page.on("response", (r) => { if (/\/voice\/(m1|m2|f1|f2)\/[0-9a-f]{8}\.mp3$/.test(r.url()) && r.ok()) voices.push(r.url()); });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await openAsPlayer(page);
  await page.getByRole("button", { name: /Call Sister Morenike/ }).first().click();
  // The 3D film, or the 2D film where the browser has no WebGL: either way the subtitles and voices run.
  await expect(page.locator(".film-sub").first()).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => voices.length, { timeout: 30_000 }).toBeGreaterThanOrEqual(2);
  expect(voices.some((u) => u.includes("/voice/m1/"))).toBe(true); // a male player speaks in the deep male voice
  expect(errors).toEqual([]);
});

test("My music: add a song from the device and it plays instead of the soundtrack", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "file playback timing differs; covered once");
  await openAsPlayer(page);
  await page.getByRole("button", { name: /Open the mixer/ }).click();
  await page.locator('input[type=file]').setInputFiles(path.join(__dirname, "fixtures/song.mp3"));
  await expect(page.getByText("Added 1 song.")).toBeVisible();
  await expect(page.getByRole("radio", { name: /My music/ })).toHaveAttribute("aria-checked", "true");
  await expect.poll(() => page.evaluate(() => (window as unknown as { __japaMyMusic: { playing: boolean } }).__japaMyMusic.playing)).toBe(true);
});

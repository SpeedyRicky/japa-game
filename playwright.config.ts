// End-to-end tests (e2e/): the real game in real browsers. `npm run e2e` runs them against a production build.
// CI runs Chromium (phone size), WebKit (iPhone, as Safari) and Firefox; locally `npm run e2e -- --project=chromium`.
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "off" },
  webServer: { command: `npx next start -p ${PORT}`, port: PORT, reuseExistingServer: !process.env.CI, timeout: 120_000 },
  projects: [
    // iPhone 16's visible area in Safari, rendered by Chromium (WebGL through SwiftShader so the 3D film runs).
    { name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 393, height: 659 }, isMobile: true, hasTouch: true,
      launchOptions: { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"],
        executablePath: process.env.PW_CHROMIUM_PATH } } },
    { name: "webkit", use: { ...devices["iPhone 15"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  ],
});

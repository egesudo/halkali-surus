import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e", timeout: 90_000, workers: 2, fullyParallel: true, reporter: "line",
  use: { baseURL: "http://localhost:4173", launchOptions: { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } },
  webServer: { command: "node --import tsx e2e/sunucu.ts", port: 4173, reuseExistingServer: false },
  projects: [{ name: "masaustu", use: { viewport: { width: 1280, height: 800 } } }, { name: "telefon", use: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } }],
});

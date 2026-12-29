import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3199";
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL, channel: "chrome", reducedMotion: process.env.TEST_MOTION === "on" ? "no-preference" : "reduce" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: "node e2e/server.js",
    env: { DB_PATH: ":memory:", LLM_API_KEY: "", LLM_MODEL: "local-mock", LLM_PROVIDER: "custom" },
    url: baseURL + "/api/health",
  },
});

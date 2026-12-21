import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3218";
export default defineConfig({
  testDir: "tests/browser",
  workers: 1,
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: [3218, 3219].map((port) => ({
    command:
      "node node_modules/next/dist/bin/next start -H 127.0.0.1 -p " + port,
    url: "http://127.0.0.1:" + port,
    env: {
      DEEPSEEK_API_KEY: "",
      DATABASE_URL: port === 3219 ? "postgresql://test@localhost/test" : "",
      TEAM_CODE: port === 3219 ? "test-pass" : "",
      SESSION_SECRET: "x".repeat(32),
      VERCEL: "",
      UPSTASH_REDIS_REST_URL: "",
    },
  })),
});

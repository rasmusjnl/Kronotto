import { defineConfig, devices } from "@playwright/test";

const basePath = "/Kronotto/";
const url = `http://127.0.0.1:4173${basePath}`;

export default defineConfig({
  testDir: "./tests",
  timeout: 10_000,
  expect: { timeout: 2_500 },
  projects: [
    { name: "Mobile WebKit", use: { ...devices["iPhone 15"], baseURL: url, actionTimeout: 2_500 } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort --base ${basePath}`,
    url,
  },
});

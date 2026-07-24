const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests/playwright",
  timeout: 30000,
  use: {
    baseURL: "http://127.0.0.1:4173"
  },
  webServer: {
    command: "node tests/fixture-server.js",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: true,
    timeout: 30000
  }
});

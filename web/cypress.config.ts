import { defineConfig } from "cypress";

export default defineConfig({
  projectId: "xt1z9d",
  allowCypressEnv: false,

  e2e: {
    baseUrl: "http://localhost:3001",
    defaultCommandTimeout: 15000,
    requestTimeout: 15000,
    responseTimeout: 30000,
    pageLoadTimeout: 60000,
    setupNodeEvents(on, config) {
      // implement node event listeners here
    },
  },
});

import { defineConfig } from "@playwright/test";

// Runs against the production builds: `pnpm build` first.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  webServer: [
    {
      // Vite serves the static site build. `astro preview` detaches itself when an AI agent
      // runs it, which a test runner cannot wait on.
      command: "pnpm --filter @repo/console exec vite preview ../site --port 4331 --strictPort",
      url: "http://localhost:4331",
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "pnpm --filter @repo/console exec vite preview --port 4332 --strictPort",
      url: "http://localhost:4332",
      reuseExistingServer: !process.env.CI,
    },
  ],
});

import vue from "@vitejs/plugin-vue";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // "" prefix: read unprefixed variables too. They stay in this file, only VITE_* reach the client.
  const { API_PROXY_TARGET } = loadEnv(mode, ".", "");

  return {
    plugins: [vue()],
    // Mirrored in tsconfig.json `paths`. "/src" is relative to the Vite root, this directory.
    resolve: { alias: { "@": "/src" } },
    // The app is all <script setup>; this drops the Options API code paths from the bundle.
    define: { __VUE_OPTIONS_API__: false },
    server: {
      port: 5174,
      strictPort: true,
      // Without a target, /api is served from public/api.
      proxy: API_PROXY_TARGET
        ? { "/api": { target: API_PROXY_TARGET, changeOrigin: true } }
        : undefined,
    },
    build: {
      // The browsers that support light-dark(), which @repo/style depends on: no point
      // compiling JS or CSS down for anything older.
      target: ["chrome123", "edge123", "firefox120", "safari17.5"],
    },
  };
});

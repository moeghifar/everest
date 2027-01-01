import react from "@astrojs/react";
import solid from "@astrojs/solid-js";
import svelte from "@astrojs/svelte";
import vue from "@astrojs/vue";
import { defineConfig } from "astro/config";

// React and Solid both own .tsx, so each one is scoped to its own components folder.
export default defineConfig({
  integrations: [
    vue({ appEntrypoint: "/src/pages/_app" }),
    react({ include: ["**/components/react/**/*.tsx"] }),
    solid({ include: ["**/components/solid/**/*.tsx"] }),
    svelte(),
  ],
});

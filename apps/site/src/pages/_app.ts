import * as vue from "vue";

// Lets Vapor components (`<script setup vapor>`) run inside Astro's Vue app.
// Vue's server build has no interop plugin: there Vapor SFCs compile to plain SSR output.
export default (app: vue.App) => {
  if (vue.vaporInteropPlugin) app.use(vue.vaporInteropPlugin);
};

import "@repo/style";
import "@/env";
import { createVaporApp } from "vue";
import App from "@/App.vue";
import { router } from "@/router";

// createVaporApp, not createApp: the bundle carries no virtual DOM runtime.
createVaporApp(App).use(router).mount("#app");

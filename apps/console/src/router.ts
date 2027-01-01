import { createRouter, createWebHistory } from "vue-router";
import { baseUrl } from "@/env";
import Shell from "@/shell/Shell.vue";
import Overview from "@/views/Overview.vue";

declare module "vue-router" {
  interface RouteMeta {
    title: string;
    /** The list a page belongs to, for the breadcrumb. */
    parent?: { label: string; to: string };
  }
}

const invoices = { label: "Invoices", to: "/invoices" };

export const router = createRouter({
  history: createWebHistory(baseUrl),
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  routes: [
    {
      path: "/sign-in",
      component: () => import("@/views/SignIn.vue"),
      meta: { title: "Sign in" },
    },
    {
      path: "/",
      component: Shell,
      children: [
        { path: "", component: Overview, meta: { title: "Overview" } },
        {
          path: "invoices",
          component: () => import("@/views/Invoices.vue"),
          meta: { title: "Invoices" },
        },
        {
          path: "invoices/new",
          component: () => import("@/views/InvoiceForm.vue"),
          meta: { title: "New invoice", parent: invoices },
        },
        {
          path: "invoices/:id",
          component: () => import("@/views/InvoiceDetail.vue"),
          meta: { title: "Invoice", parent: invoices },
        },
        {
          path: "invoices/:id/edit",
          component: () => import("@/views/InvoiceForm.vue"),
          meta: { title: "Edit invoice", parent: invoices },
        },
        {
          path: "customers",
          component: () => import("@/views/Customers.vue"),
          meta: { title: "Customers" },
        },
        {
          path: "analytics",
          component: () => import("@/views/Analytics.vue"),
          meta: { title: "Analytics" },
        },
        {
          path: "settings",
          component: () => import("@/views/Settings.vue"),
          meta: { title: "Settings" },
        },
        {
          path: ":rest(.*)*",
          component: () => import("@/views/NotFound.vue"),
          meta: { title: "Page not found" },
        },
      ],
    },
  ],
});

// A client-side navigation is silent to assistive tech: name the page, then move focus to it.
router.afterEach((to, from) => {
  const id = typeof to.params.id === "string" ? `${to.params.id} · ` : "";
  document.title = `${id}${to.meta.title} · everest`;
  if (from.matched.length && to.path !== from.path) document.querySelector("main")?.focus();
});

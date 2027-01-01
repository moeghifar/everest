<script setup lang="ts" vapor>
import { useRoute } from "vue-router";
import { RouterLink } from "vue-router/experimental/vapor";
import type { IconName } from "@/icons";
import Button from "@/ui/Button.vue";
import Icon from "@/ui/Icon.vue";
import Logo from "@/ui/Logo.vue";

defineProps<{ collapsed: boolean }>();
defineEmits<{ close: [] }>();

const route = useRoute();

const groups: { label: string; items: { to: string; label: string; icon: IconName }[] }[] = [
  {
    label: "Workspace",
    items: [
      { to: "/", label: "Overview", icon: "overview" },
      { to: "/analytics", label: "Analytics", icon: "analytics" },
    ],
  },
  {
    label: "Billing",
    items: [
      { to: "/invoices", label: "Invoices", icon: "invoice" },
      { to: "/customers", label: "Customers", icon: "customers" },
    ],
  },
  { label: "Account", items: [{ to: "/settings", label: "Settings", icon: "settings" }] },
];

// A section stays lit on its sub-pages: /invoices/INV-2041 still belongs to Invoices.
const inSection = (to: string) => route.path === to || route.path.startsWith(`${to}/`);
</script>

<template>
  <aside class="sidebar" :data-collapsed="collapsed ? '' : undefined">
    <div class="inner">
      <div class="brand">
        <RouterLink to="/" class="home" aria-label="everest, overview"
          ><Logo :mark-only="collapsed" /></RouterLink
        >
        <Button
          class="close"
          variant="ghost"
          icon="close"
          label="Close navigation"
          @click="$emit('close')"
        />
      </div>

      <nav id="main-nav" aria-label="Main">
        <section v-for="group in groups" :key="group.label">
          <h2>{{ group.label }}</h2>
          <ul>
            <li v-for="item in group.items" :key="item.to">
              <RouterLink
                :to="item.to"
                class="item"
                :class="{ active: inSection(item.to) }"
                :title="collapsed ? item.label : undefined"
              >
                <Icon :name="item.icon" />
                <span class="text">{{ item.label }}</span>
              </RouterLink>
            </li>
          </ul>
        </section>
      </nav>

      <div class="usage">
        <p><b>Scale plan</b> <span>75 of 250</span></p>
        <progress value="75" max="250" aria-label="Invoices used this billing cycle" />
        <p class="note">Invoices this cycle. Resets 1 February.</p>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  border-inline-end: 1px solid var(--color-border);
  background: var(--color-surface);
}

/* The aside is as tall as the page; what is in it stays in view. */
.inner {
  position: sticky;
  inset-block-start: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  block-size: 100svb;
  padding: var(--space-3);
  overflow: hidden auto;
}

.brand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-block-size: calc(var(--size-topbar) - 2 * var(--space-3));
  padding-inline: var(--space-1);
}

.home {
  border-radius: var(--radius-sm);
  color: inherit;
  text-decoration: none;
}

.close {
  display: none;
}

nav {
  display: grid;
  /* minmax(0, …): a heading's unbroken text must not widen the collapsed rail. */
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

h2 {
  padding: 0 var(--space-3) var(--space-1);
  color: var(--color-text-muted);
  font-family: var(--font-body);
  font-size: var(--text-xs);
  font-weight: 600;
  font-stretch: normal;
  letter-spacing: 0;
  line-height: 1.5;
  white-space: nowrap;
}

ul {
  display: grid;
  gap: calc(var(--space-1) / 2);
  padding: 0;
  list-style: none;
}

.item {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-block-size: var(--size-control);
  padding-inline: var(--space-3);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-weight: 550;
  white-space: nowrap;
  text-decoration: none;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.item:hover {
  background: var(--color-surface-raised);
  color: var(--color-text);
}

.item.active {
  background: var(--color-surface-raised);
  color: var(--color-text);
  font-weight: 650;
}

.item.active :deep(svg) {
  color: var(--color-accent);
}

/* 2px: a marker on the active item, so the state is not carried by tint alone. */
.item.active::before {
  content: "";
  position: absolute;
  inset-block: var(--space-2);
  inset-inline-start: 0;
  inline-size: 2px;
  border-radius: var(--radius-full);
  background: var(--color-accent);
}

.item:focus-visible {
  outline-offset: -2px;
}

.usage {
  display: grid;
  gap: var(--space-2);
  margin-block-start: auto;
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  white-space: nowrap;
}

.usage p {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
}

.usage span {
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.usage .note {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  white-space: normal;
}

progress {
  inline-size: 100%;
  block-size: var(--space-1);
  border: 0;
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
  appearance: none;
  overflow: hidden;
}

progress::-webkit-progress-bar {
  background: var(--color-surface-raised);
}

progress::-webkit-progress-value {
  background: var(--color-accent);
}

progress::-moz-progress-bar {
  background: var(--color-accent);
}

@media (width >= 60rem) {
  [data-collapsed] .text,
  [data-collapsed] .usage {
    display: none;
  }

  [data-collapsed] h2 {
    block-size: 1px;
    margin: var(--space-1) var(--space-2) var(--space-2);
    padding: 0;
    background: var(--color-border);
    color: transparent;
    overflow: hidden;
  }

  [data-collapsed] section:first-child h2 {
    display: none;
  }

  [data-collapsed] :is(.item, .brand) {
    justify-content: center;
    padding-inline: 0;
  }
}

@media (width < 60rem) {
  .close {
    display: inline-flex;
  }
}
</style>

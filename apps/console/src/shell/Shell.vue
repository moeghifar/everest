<script setup lang="ts" vapor>
import { useStore } from "@nanostores/vue";
import { onScopeDispose, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { RouterView } from "vue-router/experimental/vapor";
import CommandPalette from "@/shell/CommandPalette.vue";
import Sidebar from "@/shell/Sidebar.vue";
import Toasts from "@/shell/Toasts.vue";
import Topbar from "@/shell/Topbar.vue";
import { $sidebarCollapsed } from "@/stores";

const collapsed = useStore($sidebarCollapsed);
const route = useRoute();

// Below the breakpoint the sidebar is an off-canvas panel; this is whether it is showing.
const navOpen = ref(false);
watch(
  () => route.fullPath,
  () => {
    navOpen.value = false;
  },
);

function onKey(event: KeyboardEvent) {
  if (event.key === "Escape") navOpen.value = false;
}
window.addEventListener("keydown", onKey);
onScopeDispose(() => window.removeEventListener("keydown", onKey));
</script>

<template>
  <div
    class="shell"
    :data-collapsed="collapsed ? '' : undefined"
    :data-nav-open="navOpen ? '' : undefined"
  >
    <a class="skip" href="#main">Skip to content</a>
    <Sidebar class="sidebar" :collapsed="collapsed" @close="navOpen = false" />
    <button
      v-if="navOpen"
      type="button"
      class="scrim"
      aria-label="Close navigation"
      @click="navOpen = false"
    />
    <div class="column">
      <Topbar :nav-open="navOpen" @menu="navOpen = true" />
      <main id="main" tabindex="-1">
        <RouterView />
      </main>
    </div>
    <CommandPalette />
    <Toasts />
  </div>
</template>

<style scoped>
.shell {
  display: grid;
  grid-template-columns: var(--size-sidebar) minmax(0, 1fr);
  min-block-size: 100svb;
  font-size: var(--text-sm);
  transition: grid-template-columns var(--duration-normal) var(--ease-out);
}

.shell[data-collapsed] {
  grid-template-columns: var(--size-sidebar-collapsed) minmax(0, 1fr);
}

.column {
  display: flex;
  flex-direction: column;
  min-inline-size: 0;
}

main {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--space-5);
  inline-size: 100%;
  max-inline-size: 96rem;
  margin-inline: auto;
  padding: var(--space-5) var(--space-6) var(--space-8);
}

main:focus {
  outline: none;
}

.skip {
  position: absolute;
  inset-block-start: var(--space-2);
  inset-inline-start: var(--space-2);
  z-index: var(--z-toast);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-accent);
  color: var(--color-accent-text);
}

.skip:not(:focus) {
  clip-path: inset(50%);
}

.scrim {
  display: none;
}

@media (width < 60rem) {
  .shell,
  .shell[data-collapsed] {
    grid-template-columns: minmax(0, 1fr);
  }

  .sidebar {
    position: fixed;
    inset-block: 0;
    inset-inline-start: 0;
    z-index: var(--z-drawer);
    inline-size: min(var(--size-sidebar) + var(--space-6), 86vw);
    box-shadow: var(--shadow-lg);
    translate: -105% 0;
    visibility: hidden;
    transition:
      translate var(--duration-normal) var(--ease-out),
      visibility var(--duration-normal);
  }

  [data-nav-open] .sidebar {
    translate: 0;
    visibility: visible;
  }

  .scrim {
    position: fixed;
    inset: 0;
    z-index: var(--z-sticky);
    display: block;
    border: 0;
    background: var(--color-scrim);
  }

  main {
    padding-inline: var(--space-4);
  }
}
</style>

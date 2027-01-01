<script setup lang="ts" vapor>
import { RouterLink } from "vue-router/experimental/vapor";
import type { IconName } from "@/icons";
import Icon from "@/ui/Icon.vue";

const {
  variant = "secondary",
  size = "md",
  type = "button",
} = defineProps<{
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "md" | "sm";
  type?: "button" | "submit" | "reset";
  /** Renders a router link instead of a button. */
  to?: string;
  icon?: IconName;
  /** For a button that shows only its icon: the accessible name and tooltip. */
  label?: string;
}>();
</script>

<template>
  <RouterLink
    v-if="to"
    :to="to"
    class="btn"
    :class="[variant, size, { 'icon-only': label }]"
    :aria-label="label"
    :title="label"
  >
    <Icon v-if="icon" :name="icon" />
    <slot />
  </RouterLink>
  <button
    v-else
    :type="type"
    class="btn"
    :class="[variant, size, { 'icon-only': label }]"
    :aria-label="label"
    :title="label"
  >
    <Icon v-if="icon" :name="icon" />
    <slot />
  </button>
</template>

<style scoped>
.btn {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-block-size: var(--size-control);
  padding-inline: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.btn:hover {
  background: var(--color-surface-raised);
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.primary {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-accent-text);
}

.primary:hover {
  border-color: color-mix(in oklch, var(--color-accent) 86%, var(--color-text));
  background: color-mix(in oklch, var(--color-accent) 86%, var(--color-text));
}

.ghost {
  border-color: transparent;
  background: transparent;
  color: var(--color-text-muted);
}

.ghost:hover {
  color: var(--color-text);
}

.danger {
  color: var(--color-danger);
}

.danger:hover {
  border-color: var(--color-danger);
  background: var(--color-danger-soft);
}

.sm {
  min-block-size: var(--size-control-sm);
  padding-inline: var(--space-2);
}

.icon-only {
  inline-size: var(--size-control);
  padding: 0;
}

.icon-only.sm {
  inline-size: var(--size-control-sm);
}
</style>

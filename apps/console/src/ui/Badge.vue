<script setup lang="ts" vapor>
import type { Tone } from "@/icons";

const { tone = "neutral" } = defineProps<{ tone?: Tone }>();
</script>

<template>
  <span class="badge" :class="tone"><slot /></span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding-inline: var(--space-2);
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 1.75;
  white-space: nowrap;
}

/* The dot repeats the tone as a shape, so the badge never relies on its tint alone. */
.badge::before {
  content: "";
  inline-size: 0.5em;
  block-size: 0.5em;
  border-radius: var(--radius-full);
  background: currentColor;
}

.neutral::before {
  opacity: 0.55;
}

.accent {
  background: var(--color-accent-soft);
  color: var(--color-accent);
}

.success {
  background: var(--color-success-soft);
  color: var(--color-success);
}

.warning {
  background: var(--color-warning-soft);
  color: var(--color-warning);
}

.danger {
  background: var(--color-danger-soft);
  color: var(--color-danger);
}

.info {
  background: var(--color-info-soft);
  color: var(--color-info);
}
</style>

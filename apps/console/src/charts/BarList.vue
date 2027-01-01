<script setup lang="ts" vapor>
import { computed } from "vue";
import type { Slice } from "@/types";

// Ranked horizontal bars with the value written on every row: readable without a tooltip.
const props = defineProps<{
  summary: string;
  items: readonly Slice[];
  format: (value: number) => string;
  /** Which --chart-N token paints the bars. */
  color?: number;
}>();

const max = computed(() => Math.max(...props.items.map((item) => item.value), 1));
</script>

<template>
  <ul class="bar-list" :aria-label="summary" :style="{ color: `var(--chart-${color ?? 1})` }">
    <li v-for="item in items" :key="item.label">
      <span class="name">{{ item.label }}</span>
      <span class="value">{{ format(item.value) }}</span>
      <span class="track"><i :style="{ inlineSize: `${(item.value / max) * 100}%` }" /></span>
    </li>
  </ul>
</template>

<style scoped>
.bar-list {
  display: grid;
  gap: var(--space-3);
  padding: 0;
  font-size: var(--text-sm);
  list-style: none;
}

li {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: var(--space-1) var(--space-3);
  max-inline-size: none;
}

.name {
  color: var(--color-text);
}

.value {
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

.track {
  grid-column: 1 / -1;
  block-size: var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-surface-raised);
  overflow: clip;
}

i {
  display: block;
  block-size: 100%;
  border-radius: var(--radius-sm);
  background: currentColor;
}
</style>

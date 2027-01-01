<script setup lang="ts" vapor>
import Icon from "@/ui/Icon.vue";

// A change against the previous period. `good` says which direction is good news.
const { good = "up" } = defineProps<{ value: number; good?: "up" | "down" }>();
</script>

<template>
  <span
    class="delta"
    :class="value === 0 ? 'flat' : value > 0 === (good === 'up') ? 'good' : 'bad'"
  >
    <Icon v-if="value !== 0" :name="value > 0 ? 'trend-up' : 'trend-down'" />
    <span class="visually-hidden">{{ value > 0 ? "Up" : value < 0 ? "Down" : "No change" }}</span>
    {{ Math.abs(value).toFixed(1) }}%
  </span>
</template>

<style scoped>
.delta {
  display: inline-flex;
  align-items: center;
  gap: calc(var(--space-1) / 2);
  font-size: var(--text-sm);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.delta :deep(svg) {
  inline-size: 1em;
  block-size: 1em;
}

.good {
  color: var(--color-success);
}

.bad {
  color: var(--color-danger);
}

.flat {
  color: var(--color-text-muted);
}
</style>

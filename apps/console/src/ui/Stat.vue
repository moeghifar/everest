<script setup lang="ts" vapor>
import Sparkline from "@/charts/Sparkline.vue";
import Delta from "@/ui/Delta.vue";

defineProps<{
  label: string;
  value: string;
  delta?: number;
  good?: "up" | "down";
  hint?: string;
  spark?: number[];
  /** A smaller figure, for values that are words or dates. */
  compact?: boolean;
}>();
</script>

<template>
  <div class="stat">
    <p class="label">{{ label }}</p>
    <div class="figure">
      <p class="value" :class="{ compact }">{{ value }}</p>
      <Sparkline v-if="spark" class="spark" :values="spark" :label="`${label}, last 14 days`" />
    </div>
    <p class="foot">
      <Delta v-if="delta !== undefined" :value="delta" :good="good" />
      <span v-if="hint">{{ hint }}</span>
    </p>
  </div>
</template>

<style scoped>
.stat {
  display: grid;
  align-content: start;
  gap: var(--space-1);
  min-inline-size: 0;
  padding: var(--space-4) var(--space-5);
  background: var(--color-surface);
  container-type: inline-size;
}

.label {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}

.figure {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.value {
  font-family: var(--font-display);
  font-size: var(--text-3xl);
  font-weight: var(--display-weight);
  font-stretch: var(--display-stretch);
  font-variant-numeric: tabular-nums lining-nums;
  letter-spacing: var(--display-tracking);
  line-height: 1.1;
  white-space: nowrap;
}

.value.compact {
  font-size: var(--text-2xl);
}

.spark {
  flex: 0 1 calc(var(--space-8) + var(--space-5));
  min-inline-size: var(--space-7);
  block-size: var(--size-control);
}

/* Too narrow for a figure and a trend side by side: the figure wins. */
@container (inline-size < 17.5rem) {
  .spark {
    display: none;
  }
}

.foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
</style>

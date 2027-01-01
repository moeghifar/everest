<script setup lang="ts" vapor>
import { computed } from "vue";
import { areaPath, linear, linePath } from "@/charts/scale";

// A trend with no axes. Stretches to its box; the stroke keeps its width.
const props = defineProps<{ values: readonly number[]; label: string }>();

const paths = computed(() => {
  const x = linear([0, props.values.length - 1], [0, 100]);
  const y = linear([Math.min(...props.values), Math.max(...props.values)], [27, 3]);
  const points = props.values.map((value, i) => [x(i), y(value)] as const);
  return { line: linePath(points), area: areaPath(points, 30) };
});
const rising = computed(() => (props.values.at(-1) ?? 0) >= (props.values[0] ?? 0));
</script>

<template>
  <svg class="sparkline" viewBox="0 0 100 30" preserveAspectRatio="none" role="img">
    <title>{{ label }}: {{ rising ? "rising" : "falling" }}</title>
    <path class="area" :d="paths.area" />
    <path class="line" :d="paths.line" />
  </svg>
</template>

<style scoped>
.sparkline {
  color: var(--chart-1);
  overflow: visible;
}

.line {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}

.area {
  fill: currentColor;
  opacity: 0.1;
}
</style>

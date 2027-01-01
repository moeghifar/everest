<script setup lang="ts" vapor>
import { computed, ref } from "vue";
import { arcPath } from "@/charts/scale";
import type { Slice } from "@/types";

// Parts of a whole. The legend lists every value and share, so it is the text alternative
// and nothing is hidden behind hover; hovering or focusing a row only moves the emphasis.
const props = defineProps<{
  summary: string;
  items: readonly Slice[];
  format: (value: number) => string;
  /** What the total in the centre is, such as "MRR". */
  unit: string;
}>();

const total = computed(() => props.items.reduce((sum, item) => sum + item.value, 0));
const segments = computed(() => {
  let from = 0;
  const gap = props.items.length > 1 ? 0.006 : 0;
  return props.items.map((item, i) => {
    const share = total.value ? item.value / total.value : 0;
    const d = arcPath(60, 60, 58, 40, from + gap / 2, Math.max(from + share - gap / 2, from + gap));
    from += share;
    return { ...item, share, d, color: `var(--chart-${i + 1})` };
  });
});

const active = ref<number | null>(null);
const shown = computed(() => (active.value === null ? null : segments.value[active.value]));
</script>

<template>
  <div class="donut">
    <div class="ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <path
          v-for="(segment, i) in segments"
          :key="segment.label"
          :class="{ dim: active !== null && active !== i }"
          :style="{ color: segment.color }"
          :d="segment.d"
          @pointerenter="active = i"
          @pointerleave="active = null"
        />
      </svg>
      <p class="centre" aria-hidden="true">
        <b>{{ format(shown ? shown.value : total) }}</b>
        <span>{{ shown ? shown.label : unit }}</span>
      </p>
    </div>
    <ul :aria-label="summary">
      <li
        v-for="(segment, i) in segments"
        :key="segment.label"
        :class="{ on: active === i }"
        @pointerenter="active = i"
        @pointerleave="active = null"
      >
        <i :style="{ color: segment.color }" />
        <span class="name">{{ segment.label }}</span>
        <span class="value">{{ format(segment.value) }}</span>
        <span class="share">{{ (segment.share * 100).toFixed(0) }}%</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.donut {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-5);
}

.ring {
  position: relative;
  flex: none;
  inline-size: min(11rem, 100%);
}

path {
  fill: currentColor;
  transition: opacity var(--duration-fast) var(--ease-out);
}

path.dim {
  opacity: 0.35;
}

.centre {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  text-align: center;
  pointer-events: none;
}

.centre b {
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: var(--display-weight);
  font-stretch: var(--display-stretch);
  font-variant-numeric: tabular-nums lining-nums;
  letter-spacing: var(--display-tracking);
  line-height: 1.1;
}

.centre span {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

ul {
  flex: 1 1 12rem;
  display: grid;
  padding: 0;
  font-size: var(--text-sm);
  list-style: none;
}

li {
  display: grid;
  grid-template-columns: auto 1fr auto 3ch;
  align-items: center;
  gap: var(--space-2);
  max-inline-size: none;
  padding-block: var(--space-2);
  border-block-end: 1px solid var(--color-border);
}

li:last-child {
  border: 0;
}

i {
  inline-size: var(--space-2);
  block-size: var(--space-2);
  border-radius: var(--radius-sm);
  background: currentColor;
}

.name {
  color: var(--color-text-muted);
}

li.on .name {
  color: var(--color-text);
}

.value {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

.share {
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
  text-align: end;
}
</style>

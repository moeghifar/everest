<script setup lang="ts" vapor>
import { computed } from "vue";
import { initials } from "@/format";

const props = defineProps<{ name: string; size?: "sm" | "md" }>();

// The same name always gets the same tint, picked from the chart palette.
const hue = computed(() => {
  let sum = 0;
  for (const char of props.name) sum += char.charCodeAt(0);
  return `var(--chart-${(sum % 5) + 1})`;
});
</script>

<template>
  <span class="avatar" :class="size" :style="{ '--tint': hue }" aria-hidden="true">
    {{ initials(name) }}
  </span>
</template>

<style scoped>
.avatar {
  display: inline-grid;
  flex: none;
  place-items: center;
  inline-size: var(--size-control);
  block-size: var(--size-control);
  border-radius: var(--radius-md);
  background: color-mix(in oklab, var(--tint) 20%, var(--color-surface));
  color: color-mix(in oklab, var(--tint) 45%, var(--color-text));
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1;
}

.sm {
  inline-size: var(--size-control-sm);
  block-size: var(--size-control-sm);
}
</style>

<script setup lang="ts" vapor>
defineProps<{ markOnly?: boolean }>();
</script>

<template>
  <span class="logo">
    <!-- everest: a peak with its snow line. -->
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2 20 10 5l4 7 2-3 6 11zM7.5 9.7l2.5 2.3 2.4-2.1" />
    </svg>
    <span :class="{ 'visually-hidden': markOnly }">everest</span>
  </span>
</template>

<style scoped>
.logo {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: var(--display-weight);
  font-stretch: var(--display-stretch);
  letter-spacing: var(--display-tracking);
  line-height: 1;
}

svg {
  flex: none;
  inline-size: var(--size-control-sm);
  block-size: var(--size-control-sm);
  fill: none;
  stroke: var(--color-accent);
  stroke-width: 2;
}
</style>

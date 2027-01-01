<script setup lang="ts" vapor>
defineProps<{ markOnly?: boolean }>();
</script>

<template>
  <span class="logo">
    <!-- Placeholder: replace with the real logo. -->
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4zM4 4l16 16M20 4 4 20" /></svg>
    <span :class="{ 'visually-hidden': markOnly }">Cairn</span>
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

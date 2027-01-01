<script setup lang="ts" vapor>
const { lines = 3 } = defineProps<{
  lines?: number;
  /** One tall block, standing in for a chart. */
  block?: boolean;
}>();
</script>

<template>
  <div class="skeleton" aria-hidden="true">
    <span v-if="block" class="block" />
    <template v-else>
      <span v-for="n in lines" :key="n" class="line" />
    </template>
  </div>
</template>

<style scoped>
.skeleton {
  display: grid;
  gap: var(--space-3);
  animation: pulse calc(var(--duration-normal) * 6) ease-in-out infinite alternate;
}

.line,
.block {
  border-radius: var(--radius-sm);
  background: var(--color-surface-raised);
}

.line {
  block-size: var(--space-4);
}

.line:nth-child(3n + 1) {
  inline-size: 72%;
}

.line:nth-child(3n) {
  inline-size: 88%;
}

.block {
  block-size: calc(var(--space-8) * 2.5);
}

@keyframes pulse {
  to {
    opacity: 0.45;
  }
}
</style>

<script setup lang="ts" vapor>
// Side-by-side panels that stack when their own width runs short, not the viewport's.
const { ratio = "2-1" } = defineProps<{
  ratio?: "2-1" | "1-1";
  /** `start` lets panels keep their own height instead of matching the tallest. */
  align?: "start";
}>();
</script>

<template>
  <div class="frame">
    <div class="columns" :class="[`r${ratio}`, align]"><slot /></div>
  </div>
</template>

<style scoped>
.frame {
  min-inline-size: 0;
  container-type: inline-size;
}

.columns {
  display: grid;
  gap: var(--space-5);
}

.columns.start {
  align-items: start;
}

.columns > :deep(*) {
  min-inline-size: 0;
}

@container (inline-size >= 56rem) {
  .r2-1 {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  }

  .r1-1 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

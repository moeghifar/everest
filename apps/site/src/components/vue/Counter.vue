<!-- Vue island: Vapor mode (no virtual DOM), <style scoped>, state from the shared nanostore via @nanostores/vue. -->
<script setup lang="ts" vapor>
import { useStore } from "@nanostores/vue";
import { $count, $double, increment, reset } from "@repo/stores";

defineProps<{ label: string }>();

const count = useStore($count);
const double = useStore($double);
</script>

<template>
  <section class="counter">
    <h3 class="label">{{ label }}</h3>
    <div class="caption"><slot /></div>
    <output class="count" aria-live="polite">
      {{ count }} <span class="double">×2 = {{ double }}</span>
    </output>
    <div class="actions">
      <button type="button" class="button" @click="increment">Increment</button>
      <button type="button" class="button quiet" @click="reset">Reset</button>
    </div>
  </section>
</template>

<style scoped>
.counter {
  display: grid;
  /* The caption takes the slack, so the count and the buttons sit at the bottom. */
  grid-template-rows: auto 1fr;
  gap: var(--space-3);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-text);
}
.label {
  margin: 0;
  font-size: var(--text-lg);
}
.caption {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.count {
  font-family: var(--font-mono);
  font-size: var(--text-2xl);
  font-variant-numeric: tabular-nums;
}
.double {
  color: var(--color-text-muted);
  font-size: var(--text-base);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>

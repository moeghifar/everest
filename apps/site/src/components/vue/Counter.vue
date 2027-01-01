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
      <button type="button" class="increment" @click="increment">Increment</button>
      <button type="button" @click="reset">Reset</button>
    </div>
  </section>
</template>

<style scoped>
.counter {
  display: grid;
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
  gap: var(--space-2);
}
.actions button {
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition: scale var(--duration-fast) var(--ease-out);
}
.actions .increment {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-accent-text);
}
.actions button:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: var(--space-1);
}
.actions button:active {
  scale: 0.96;
}
@media (prefers-reduced-motion: reduce) {
  .actions button {
    transition: none;
  }
}
</style>

<!-- Svelte island: runes ($props, a children snippet), component-scoped <style>, shared nanostore read as a Svelte store. -->
<script lang="ts">
import { $count as count, $double as double, increment, reset } from "@repo/stores";
import type { Snippet } from "svelte";

let { label, children }: { label: string; children?: Snippet } = $props();
</script>

<section class="counter">
  <h3 class="label">{label}</h3>
  <div class="caption">{@render children?.()}</div>
  <output class="count" aria-live="polite">
    {$count} <span class="double">×2 = {$double}</span>
  </output>
  <div class="actions">
    <button type="button" class="button" onclick={increment}>Increment</button>
    <button type="button" class="button quiet" onclick={reset}>Reset</button>
  </div>
</section>

<style>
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

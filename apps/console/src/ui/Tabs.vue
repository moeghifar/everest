<script setup lang="ts" vapor generic="V extends string">
import { useId } from "vue";

// Tabs with one panel: the parent decides what the panel shows from the model.
const props = defineProps<{
  label: string;
  tabs: readonly { value: V; label: string; count?: number }[];
}>();
const model = defineModel<V>({ required: true });
const id = useId();

function onKey(event: KeyboardEvent) {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  const index = props.tabs.findIndex((tab) => tab.value === model.value);
  const next =
    event.key === "Home"
      ? props.tabs[0]
      : event.key === "End"
        ? props.tabs.at(-1)
        : step
          ? props.tabs[(index + step + props.tabs.length) % props.tabs.length]
          : undefined;
  if (!next) return;
  event.preventDefault();
  model.value = next.value;
  document.getElementById(`${id}-${next.value}`)?.focus();
}
</script>

<template>
  <div class="tabs">
    <div class="list" role="tablist" :aria-label="label" @keydown="onKey">
      <button
        v-for="tab in tabs"
        :id="`${id}-${tab.value}`"
        :key="tab.value"
        type="button"
        role="tab"
        :aria-selected="tab.value === model"
        :aria-controls="`${id}-panel`"
        :tabindex="tab.value === model ? 0 : -1"
        @click="model = tab.value"
      >
        {{ tab.label }}
        <span v-if="tab.count !== undefined" class="count">{{ tab.count }}</span>
      </button>
    </div>
    <div :id="`${id}-panel`" class="panel" role="tabpanel" :aria-labelledby="`${id}-${model}`">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.tabs {
  display: grid;
  gap: var(--space-5);
  min-inline-size: 0;
}

.list {
  display: flex;
  gap: var(--space-5);
  border-block-end: 1px solid var(--color-border);
  overflow-x: auto;
  scrollbar-width: none;
}

button {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) 0 var(--space-3);
  border: 0;
  /* 2px: the selected tab's underline sits on the list's border. */
  border-block-end: 2px solid transparent;
  background: none;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
  transition: color var(--duration-fast) var(--ease-out);
}

button:hover {
  color: var(--color-text);
}

button[aria-selected="true"] {
  border-color: var(--color-accent);
  color: var(--color-text);
}

button:focus-visible {
  outline-offset: -2px;
}

.count {
  padding-inline: var(--space-2);
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.panel {
  display: grid;
  gap: var(--space-5);
  min-inline-size: 0;
}
</style>

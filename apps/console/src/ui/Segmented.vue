<script setup lang="ts" vapor generic="V extends string">
import { useId } from "vue";
import type { IconName } from "@/icons";
import Icon from "@/ui/Icon.vue";

// A radio group drawn as one control: native arrow keys, native form semantics.
defineProps<{
  label: string;
  options: readonly { value: V; label: string; icon?: IconName; count?: number }[];
}>();
const model = defineModel<V>({ required: true });
const name = useId();
</script>

<template>
  <fieldset class="seg">
    <legend class="visually-hidden">{{ label }}</legend>
    <label v-for="option in options" :key="option.value">
      <input
        type="radio"
        :name="name"
        :value="option.value"
        :checked="option.value === model"
        @change="model = option.value"
      >
      <Icon v-if="option.icon" :name="option.icon" />
      {{ option.label }}
      <span v-if="option.count !== undefined" class="count">{{ option.count }}</span>
    </label>
  </fieldset>
</template>

<style scoped>
.seg {
  display: inline-flex;
  min-inline-size: 0;
  max-inline-size: 100%;
  padding: calc(var(--space-1) / 2);
  border-radius: var(--radius-md);
  background: var(--color-surface-raised);
  overflow-x: auto;
  scrollbar-width: none;
}

label {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-block-size: calc(var(--size-control) - var(--space-1));
  padding-inline: var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: color var(--duration-fast) var(--ease-out);
}

label:hover {
  color: var(--color-text);
}

label:has(:checked) {
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow:
    var(--shadow-sm),
    0 0 0 1px var(--color-border);
}

label:has(:focus-visible) {
  outline: 2px solid var(--color-focus);
  outline-offset: 1px;
}

input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.count {
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
  font-weight: 500;
}
</style>

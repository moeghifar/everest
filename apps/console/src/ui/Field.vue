<script setup lang="ts" vapor>
import { ref, useId } from "vue";

// A label, one native control and its message. The control validates itself (required, type,
// pattern, setCustomValidity); this component only listens and shows what the browser reports.
const props = defineProps<{
  label: string;
  hint?: string;
  optional?: boolean;
  /** Keep the label for assistive tech only: for a search box or a table cell. */
  hideLabel?: boolean;
}>();
defineSlots<{ default(props: { id: string; describedby: string; invalid: boolean }): unknown }>();

const id = useId();
const error = ref("");

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const isControl = (target: EventTarget | null): target is Control =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLSelectElement ||
  target instanceof HTMLTextAreaElement;

function check(event: Event) {
  if (!isControl(event.target)) return;
  const { validity, validationMessage } = event.target;
  error.value = validity.valueMissing ? `${props.label} is required.` : validationMessage;
}

// `invalid` fires from form.checkValidity(); preventDefault keeps the browser's own bubble away.
function onInvalid(event: Event) {
  event.preventDefault();
  check(event);
}

// While typing, only clear or update an error that is already showing.
function onInput(event: Event) {
  if (error.value) check(event);
}
</script>

<template>
  <div
    class="field"
    :data-invalid="error ? '' : undefined"
    @invalid.capture="onInvalid"
    @focusout="check"
    @change="check"
    @input="onInput"
  >
    <label :for="id" :class="{ 'visually-hidden': hideLabel }">
      {{ label }} <span v-if="optional" class="optional">Optional</span>
    </label>
    <slot :id="id" :describedby="`${id}-message`" :invalid="error !== ''" />
    <p
      v-if="error || hint"
      :id="`${id}-message`"
      class="message"
      :role="error ? 'alert' : undefined"
    >
      {{ error || hint }}
    </p>
  </div>
</template>

<style scoped>
.field {
  display: grid;
  align-content: start;
  gap: var(--space-1);
  min-inline-size: 0;
}

label {
  font-size: var(--text-sm);
  font-weight: 600;
}

.optional {
  color: var(--color-text-muted);
  font-weight: 400;
}

.field :deep(:is(input, select, textarea)) {
  inline-size: 100%;
  min-block-size: var(--size-control);
  padding: var(--space-1) var(--space-3);
  /* Stronger than a card border: a control's edge has to hold 3:1. */
  border: 1px solid color-mix(in oklch, var(--color-text-muted) 60%, var(--color-border));
  border-radius: var(--radius-md);
  background: var(--color-surface);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
  transition: border-color var(--duration-fast) var(--ease-out);
}

.field :deep(textarea) {
  padding-block: var(--space-2);
  line-height: var(--leading);
  resize: vertical;
}

.field :deep(:is(input, select, textarea):hover) {
  border-color: var(--color-text-muted);
}

.field :deep(::placeholder) {
  color: var(--color-text-muted);
  opacity: 0.8;
}

.field[data-invalid] :deep(:is(input, select, textarea)) {
  border-color: var(--color-danger);
}

.message {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

.field[data-invalid] .message {
  color: var(--color-danger);
  font-weight: 600;
}
</style>

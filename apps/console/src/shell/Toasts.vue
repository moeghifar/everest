<script setup lang="ts" vapor>
import { useStore } from "@nanostores/vue";
import { $toasts, dismissToast } from "@/stores";
import Button from "@/ui/Button.vue";
import Icon from "@/ui/Icon.vue";

const toasts = useStore($toasts);
</script>

<template>
  <div class="toasts" role="status" aria-live="polite">
    <p v-for="toast in toasts" :key="toast.id" class="toast" :class="toast.tone">
      <Icon :name="toast.tone === 'danger' ? 'alert' : 'check'" />
      <span>{{ toast.message }}</span>
      <Button
        variant="ghost"
        size="sm"
        icon="close"
        label="Dismiss"
        @click="dismissToast(toast.id)"
      />
    </p>
  </div>
</template>

<style scoped>
.toasts {
  position: fixed;
  inset-block-end: var(--space-5);
  inset-inline-end: var(--space-5);
  z-index: var(--z-toast);
  display: grid;
  gap: var(--space-2);
  inline-size: min(24rem, 100vw - 2 * var(--space-4));
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  max-inline-size: none;
  padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
  font-size: var(--text-sm);
  font-weight: 550;
  pointer-events: auto;
  animation: rise var(--duration-normal) var(--ease-out);
}

.toast span {
  flex: 1;
}

.toast > :deep(svg) {
  color: var(--color-success);
}

.toast.danger > :deep(svg) {
  color: var(--color-danger);
}

.toast.info > :deep(svg) {
  color: var(--color-info);
}

@keyframes rise {
  from {
    opacity: 0;
    translate: 0 var(--space-3);
  }
}
</style>

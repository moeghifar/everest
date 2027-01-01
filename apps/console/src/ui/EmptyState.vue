<script setup lang="ts" vapor>
import type { IconName } from "@/icons";
import Icon from "@/ui/Icon.vue";

defineProps<{ icon: IconName; title: string; text: string }>();
</script>

<template>
  <div class="empty">
    <span class="mark"><Icon :name="icon" /></span>
    <h2>{{ title }}</h2>
    <p>{{ text }}</p>
    <div v-if="$slots.default" class="actions"><slot /></div>
  </div>
</template>

<style scoped>
.empty {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-7) var(--space-5);
  text-align: center;
}

.mark {
  display: grid;
  place-items: center;
  inline-size: var(--size-control);
  block-size: var(--size-control);
  margin-block-end: var(--space-2);
  border-radius: var(--radius-md);
  background: var(--color-surface-raised);
  color: var(--color-text-muted);
}

h2 {
  font-family: var(--font-body);
  font-size: var(--text-base);
  font-weight: 650;
  font-stretch: normal;
  letter-spacing: 0;
}

p {
  max-inline-size: 44ch;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-2);
  margin-block-start: var(--space-3);
}
</style>

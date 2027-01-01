<script setup lang="ts" vapor>
defineProps<{
  title?: string;
  description?: string;
  /** No body padding: for a table or a list that runs edge to edge. */
  flush?: boolean;
}>();
</script>

<template>
  <section class="box">
    <header v-if="title || $slots.actions">
      <div class="titles">
        <h2 v-if="title">{{ title }}</h2>
        <p v-if="description">{{ description }}</p>
      </div>
      <div v-if="$slots.actions" class="actions"><slot name="actions" /></div>
    </header>
    <div class="body" :class="{ flush }"><slot /></div>
    <footer v-if="$slots.footer"><slot name="footer" /></footer>
  </section>
</template>

<style scoped>
.box {
  display: flex;
  flex-direction: column;
  min-inline-size: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  overflow: clip;
}

header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  padding: var(--space-4) var(--space-5) 0;
}

h2 {
  font-family: var(--font-body);
  font-size: var(--text-base);
  font-weight: 650;
  font-stretch: normal;
  letter-spacing: 0;
  line-height: 1.3;
}

p {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.body {
  flex: 1;
  min-inline-size: 0;
  padding: var(--space-4) var(--space-5) var(--space-5);
}

.body.flush {
  padding: var(--space-3) 0 0;
}

.box > .body:first-child.flush {
  padding: 0;
}

footer {
  padding: var(--space-3) var(--space-5);
  border-block-start: 1px solid var(--color-border);
}
</style>

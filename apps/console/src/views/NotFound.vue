<script setup lang="ts" vapor>
import { useRoute } from "vue-router";
import { openPalette } from "@/stores";
import Button from "@/ui/Button.vue";

const route = useRoute();
</script>

<template>
  <section class="lost">
    <p class="code" aria-hidden="true">404</p>
    <h1>This page is off the trail</h1>
    <p>
      Nothing lives at <code>{{ route.path }}</code>. The link may be old, or the address has a
      typo.
    </p>
    <div class="actions">
      <Button variant="primary" to="/">Back to overview</Button>
      <Button icon="search" @click="openPalette">Search instead</Button>
    </div>
  </section>
</template>

<style scoped>
.lost {
  display: grid;
  justify-items: start;
  gap: var(--space-3);
  padding-block: var(--space-8);
}

.code {
  color: var(--color-accent);
  font-family: var(--font-display);
  font-size: var(--text-4xl);
  font-weight: var(--display-weight);
  font-stretch: var(--display-stretch);
  font-variant-numeric: tabular-nums;
  letter-spacing: var(--display-tracking);
  line-height: 0.9;
}

h1 {
  font-size: var(--text-2xl);
  line-height: 1.1;
}

p {
  color: var(--color-text-muted);
  font-size: var(--text-base);
}

code {
  overflow-wrap: anywhere;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-block-start: var(--space-3);
}
</style>

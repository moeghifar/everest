<template>
  <div class="stats"><slot /></div>
</template>

<script setup lang="ts" vapor></script>

<style scoped>
/* One ledger strip instead of separate cards: the 1px gap shows the border colour as dividers. */
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr));
  gap: 1px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-border);
  box-shadow: var(--shadow-sm);
  overflow: clip;
}
</style>

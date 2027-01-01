<script setup lang="ts" vapor generic="T">
import type { Resource } from "@/api";
import Button from "@/ui/Button.vue";
import Card from "@/ui/Card.vue";
import EmptyState from "@/ui/EmptyState.vue";
import Skeleton from "@/ui/Skeleton.vue";

// Loading, error and ready for one request. `what` names the thing: "invoices", "this invoice".
defineProps<{ state: Resource<T>; what: string }>();
defineEmits<{ retry: [] }>();
defineSlots<{ default(props: { data: T }): unknown; loading?(): unknown }>();
</script>

<template>
  <div v-if="state.status === 'loading'" class="wait" aria-busy="true">
    <span class="visually-hidden" role="status">Loading {{ what }}</span>
    <slot name="loading">
      <Card><Skeleton block /></Card>
      <Card><Skeleton :lines="6" /></Card>
    </slot>
  </div>
  <Card v-else-if="state.status === 'error'">
    <EmptyState
      role="alert"
      icon="alert"
      :title="state.notFound ? `We couldn't find ${what}` : `Couldn't load ${what}`"
      :text="
        state.notFound
          ? 'It may have been removed, or the link is mistyped.'
          : `The server answered “${state.message}”. Check your connection, then try again.`
      "
    >
      <Button icon="undo" @click="$emit('retry')">Try again</Button>
    </EmptyState>
  </Card>
  <slot v-else :data="state.data" />
</template>

<style scoped>
.wait {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
}
</style>

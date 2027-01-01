<script setup lang="ts" vapor generic="T">
import { computed } from "vue";
import type { Column, Sort } from "@/table";
import Icon from "@/ui/Icon.vue";

// A table that renders what it is given: sorting, filtering and paging happen in the parent
// (see table.ts). Pass `selected` to get checkboxes; name a slot after a column key to draw it.
const props = defineProps<{
  caption: string;
  columns: readonly Column[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  sort?: Sort | null;
  selected?: ReadonlySet<string>;
}>();
const emit = defineEmits<{ sort: [key: string]; "update:selected": [value: Set<string>] }>();
defineSlots<Record<string, (props: { row: T }) => unknown>>();

const keys = computed(() => props.rows.map(props.rowKey));
const all = computed(
  () => keys.value.length > 0 && keys.value.every((k) => props.selected?.has(k)),
);
const some = computed(() => keys.value.some((k) => props.selected?.has(k)));

function toggle(event: Event, rowKeys: string[]) {
  const next = new Set(props.selected);
  for (const key of rowKeys) {
    if ((event.target as HTMLInputElement).checked) next.add(key);
    else next.delete(key);
  }
  emit("update:selected", next);
}

const ariaSort = (key: string) =>
  props.sort?.key === key ? (props.sort.dir === "asc" ? "ascending" : "descending") : undefined;
const cell = (row: T, key: string) => (row as Record<string, unknown>)[key];
</script>

<template>
  <div class="frame">
    <div class="scroll">
      <table>
        <caption class="visually-hidden">
          {{ caption }}
        </caption>
        <thead>
          <tr>
            <th v-if="selected" class="check">
              <input
                type="checkbox"
                aria-label="Select every row on this page"
                :checked="all"
                :indeterminate="some && !all"
                @change="toggle($event, keys)"
              >
            </th>
            <th
              v-for="column in columns"
              :key="column.key"
              scope="col"
              :class="[column.align, column.hide && `hide-${column.hide}`]"
              :aria-sort="ariaSort(column.key)"
            >
              <button v-if="column.sortable" type="button" @click="emit('sort', column.key)">
                {{ column.label }}
                <Icon
                  :name="
                    sort?.key === column.key
                      ? sort.dir === 'asc'
                        ? 'chevron-up'
                        : 'chevron-down'
                      : 'sort'
                  "
                />
              </button>
              <template v-else>{{ column.label }}</template>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in rows"
            :key="rowKey(row)"
            :data-selected="selected?.has(rowKey(row)) ? '' : undefined"
          >
            <td v-if="selected" class="check">
              <input
                type="checkbox"
                :aria-label="`Select ${rowKey(row)}`"
                :checked="selected.has(rowKey(row))"
                @change="toggle($event, [rowKey(row)])"
              >
            </td>
            <td
              v-for="column in columns"
              :key="column.key"
              :class="[column.align, column.hide && `hide-${column.hide}`]"
            >
              <slot :name="column.key" :row="row">{{ cell(row, column.key) }}</slot>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.frame {
  container-type: inline-size;
}

.scroll {
  overflow-x: auto;
}

table {
  inline-size: 100%;
  border-collapse: collapse;
  font-size: var(--text-sm);
}

th,
td {
  padding: var(--space-3) var(--space-3);
  border-block-end: 1px solid var(--color-border);
  text-align: start;
  vertical-align: middle;
}

:is(th, td):first-child {
  padding-inline-start: var(--space-5);
}

:is(th, td):last-child {
  padding-inline-end: var(--space-5);
}

thead th {
  padding-block: var(--space-2);
  background: color-mix(in oklch, var(--color-surface-raised) 55%, var(--color-surface));
  border-block-start: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: 600;
  white-space: nowrap;
}

tbody tr {
  transition: background-color var(--duration-fast) var(--ease-out);
}

tbody tr:last-child td {
  border-block-end: 0;
}

tbody tr:hover {
  background: color-mix(in oklch, var(--color-surface-raised) 45%, var(--color-surface));
}

tbody tr[data-selected] {
  background: var(--color-accent-soft);
}

.end {
  text-align: end;
  font-variant-numeric: tabular-nums lining-nums;
}

.check {
  inline-size: 0;
  padding-inline-end: 0;
}

.check input {
  display: block;
  inline-size: var(--space-4);
  block-size: var(--space-4);
  cursor: pointer;
}

th button {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

th button:hover,
th[aria-sort] button {
  color: var(--color-text);
}

th button :deep(svg) {
  inline-size: 1em;
  block-size: 1em;
}

th:not([aria-sort]) button :deep(svg) {
  opacity: 0.5;
}

/* When trailing columns are hidden, the last one still showing takes the edge padding. */
@container (inline-size < 56rem) {
  .hide-md {
    display: none;
  }

  :is(th, td):not(:has(~ :not(.hide-md))) {
    padding-inline-end: var(--space-5);
  }
}

@container (inline-size < 38rem) {
  .hide-sm {
    display: none;
  }

  th,
  td {
    padding-inline: var(--space-2);
  }

  :is(th, td):first-child {
    padding-inline-start: var(--space-4);
  }

  :is(th, td):not(:has(~ :not(.hide-md, .hide-sm))) {
    padding-inline-end: var(--space-4);
  }
}
</style>

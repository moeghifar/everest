<script setup lang="ts" vapor>
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { RouterLink } from "vue-router/experimental/vapor";
import { useResource } from "@/api";
import { date, moneyCents } from "@/format";
import { statusMeta } from "@/status";
import { toast } from "@/stores";
import { type Column, filterRows, nextSort, paginate, type Sort, sortRows } from "@/table";
import type { Invoice, InvoiceStatus } from "@/types";
import AsyncState from "@/ui/AsyncState.vue";
import Avatar from "@/ui/Avatar.vue";
import Badge from "@/ui/Badge.vue";
import Button from "@/ui/Button.vue";
import Card from "@/ui/Card.vue";
import DataTable from "@/ui/DataTable.vue";
import EmptyState from "@/ui/EmptyState.vue";
import Field from "@/ui/Field.vue";
import PageHeader from "@/ui/PageHeader.vue";
import Segmented from "@/ui/Segmented.vue";

const { state, reload } = useResource<Invoice[]>("invoices");
const route = useRoute();

type Filter = "all" | InvoiceStatus;
const query = ref(typeof route.query.q === "string" ? route.query.q : "");
const status = ref<Filter>("all");
const sort = ref<Sort | null>({ key: "issued", dir: "desc" });
const page = ref(1);
const size = ref(10);
const selected = ref<Set<string>>(new Set());

// A new filter starts from the first page.
watch([query, status, size], () => {
  page.value = 1;
});

const columns: Column[] = [
  { key: "id", label: "Invoice", sortable: true },
  { key: "customer", label: "Customer", sortable: true },
  { key: "status", label: "Status", hide: "sm" },
  { key: "amount", label: "Amount", align: "end", sortable: true },
  { key: "issued", label: "Issued", sortable: true, hide: "md" },
  { key: "due", label: "Due", sortable: true, hide: "sm" },
  { key: "method", label: "Payment method", hide: "md" },
];

const view = computed(() => {
  if (state.value.status !== "ready") return null;
  const found = filterRows(state.value.data, query.value, ["id", "customer", "email", "plan"]);
  const count = (s: InvoiceStatus) => found.filter((invoice) => invoice.status === s).length;
  const shown = status.value === "all" ? found : found.filter((i) => i.status === status.value);
  return {
    filters: [
      { value: "all", label: "All", count: found.length },
      { value: "open", label: "Open", count: count("open") },
      { value: "overdue", label: "Overdue", count: count("overdue") },
      { value: "paid", label: "Paid", count: count("paid") },
      { value: "draft", label: "Draft", count: count("draft") },
    ] satisfies { value: Filter; label: string; count: number }[],
    ...paginate(sortRows(shown, sort.value), page.value, size.value),
  };
});

function clearFilters() {
  query.value = "";
  status.value = "all";
}

function bulk(done: string) {
  const n = selected.value.size;
  toast(`${done} ${n} ${n === 1 ? "invoice" : "invoices"}.`);
  selected.value = new Set();
}
</script>

<template>
  <PageHeader title="Invoices" description="Every invoice sent from this workspace, newest first.">
    <Button
      icon="download"
      @click="toast('Export started. We\'ll email the CSV when it\'s ready.')"
    >
      Export
    </Button>
    <Button variant="primary" icon="plus" to="/invoices/new">Create invoice</Button>
  </PageHeader>

  <AsyncState :state="state" what="invoices" @retry="reload">
    <Card v-if="view" flush>
      <div class="toolbar">
        <Field class="search" label="Search invoices" hide-label v-slot="field">
          <input
            :id="field.id"
            v-model="query"
            type="search"
            placeholder="Search by number, customer or email"
            autocomplete="off"
          >
        </Field>
        <Segmented v-model="status" label="Status" :options="view.filters" />
      </div>

      <section v-if="selected.size" class="bulk" aria-label="Bulk actions">
        <b aria-live="polite">{{ selected.size }} selected</b>
        <Button size="sm" icon="mail" @click="bulk('Reminder sent for')">Send reminder</Button>
        <Button size="sm" icon="download" @click="bulk('Preparing PDFs for')">Download PDFs</Button>
        <Button size="sm" variant="danger" icon="ban" @click="bulk('Voided')">Void</Button>
        <Button class="clear" size="sm" variant="ghost" @click="selected = new Set()"
          >Clear selection</Button
        >
      </section>

      <DataTable
        v-if="view.total"
        v-model:selected="selected"
        caption="Invoices"
        :columns="columns"
        :rows="view.rows"
        :row-key="(row) => row.id"
        :sort="sort"
        @sort="sort = nextSort(sort, $event)"
      >
        <template #id="{ row }">
          <RouterLink class="number" :to="`/invoices/${row.id}`">{{ row.id }}</RouterLink>
        </template>
        <template #customer="{ row }">
          <span class="who">
            <Avatar class="face" :name="row.customer" size="sm" />
            <span>
              <b>{{ row.customer }}</b>
              <small>{{ row.email }}</small>
              <!-- The status column is dropped on a narrow table; the badge moves in here. -->
              <Badge class="inline-status" :tone="statusMeta[row.status].tone">
                {{ statusMeta[row.status].label }}
              </Badge>
            </span>
          </span>
        </template>
        <template #status="{ row }">
          <Badge :tone="statusMeta[row.status].tone">{{ statusMeta[row.status].label }}</Badge>
        </template>
        <template #amount="{ row }"><b>{{ moneyCents(row.amount) }}</b></template>
        <template #issued="{ row }">{{ date(row.issued) }}</template>
        <template #due="{ row }">
          <span :class="{ late: row.status === 'overdue' }">{{ date(row.due) }}</span>
        </template>
      </DataTable>
      <EmptyState
        v-else
        icon="inbox"
        title="No invoices match"
        text="Nothing fits this search and status. Clear the filters to see every invoice again."
      >
        <Button @click="clearFilters">Clear filters</Button>
      </EmptyState>

      <template v-if="view.total" #footer>
        <nav class="pager" aria-label="Pagination">
          <p aria-live="polite">{{ view.from }} to {{ view.to }} of {{ view.total }}</p>
          <label>
            Rows
            <select v-model.number="size">
              <option>10</option>
              <option>25</option>
              <option>50</option>
            </select>
          </label>
          <span class="pages">Page {{ view.page }} of {{ view.pages }}</span>
          <Button
            size="sm"
            icon="chevron-left"
            label="Previous page"
            :disabled="view.page <= 1"
            @click="page = view.page - 1"
          />
          <Button
            size="sm"
            icon="chevron-right"
            label="Next page"
            :disabled="view.page >= view.pages"
            @click="page = view.page + 1"
          />
        </nav>
      </template>
    </Card>
  </AsyncState>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5);
}

.search {
  flex: 1 1 16rem;
  max-inline-size: 26rem;
}

.bulk {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-5);
  border-block-start: 1px solid var(--color-border);
  background: var(--color-accent-soft);
}

.bulk b {
  margin-inline-end: var(--space-2);
  font-variant-numeric: tabular-nums;
}

.bulk .clear {
  margin-inline-start: auto;
}

.number {
  color: inherit;
  text-decoration: none;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  white-space: nowrap;
}

.number:hover {
  text-decoration: underline;
}

.who {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.who b {
  display: block;
  font-weight: 600;
}

.who small {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

.who small {
  display: block;
}

.inline-status {
  display: none;
}

@container (inline-size < 38rem) {
  .face,
  .who small {
    display: none;
  }

  .inline-status {
    display: inline-flex;
    margin-block-start: var(--space-1);
  }
}

.late {
  color: var(--color-danger);
  font-weight: 600;
}

.pager {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.pager p {
  margin-inline-end: auto;
}

.pager label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

@media (width < 40rem) {
  .pages {
    display: none;
  }

  /* Tighter, so the two page buttons stay on the row in the roomiest theme. */
  .pager {
    column-gap: var(--space-2);
  }
}

select {
  min-block-size: var(--size-control-sm);
  padding-inline: var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}
</style>

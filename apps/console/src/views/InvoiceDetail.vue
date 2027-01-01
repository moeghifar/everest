<script setup lang="ts" vapor>
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import { useResource } from "@/api";
import { date, dateTime, moneyCents, number } from "@/format";
import { eventIcon, eventTone } from "@/icons";
import { statusMeta } from "@/status";
import { toast } from "@/stores";
import type { Column } from "@/table";
import type { InvoiceDetail } from "@/types";
import AsyncState from "@/ui/AsyncState.vue";
import Avatar from "@/ui/Avatar.vue";
import Badge from "@/ui/Badge.vue";
import Button from "@/ui/Button.vue";
import Card from "@/ui/Card.vue";
import Columns from "@/ui/Columns.vue";
import DataTable from "@/ui/DataTable.vue";
import EmptyState from "@/ui/EmptyState.vue";
import Icon from "@/ui/Icon.vue";
import PageHeader from "@/ui/PageHeader.vue";
import Stat from "@/ui/Stat.vue";
import StatGrid from "@/ui/StatGrid.vue";
import Tabs from "@/ui/Tabs.vue";

const route = useRoute();
const id = computed(() => String(route.params.id));
const { state, reload } = useResource<InvoiceDetail>(() => `invoices/${id.value}`);

const tab = ref<"items" | "activity" | "payments">("items");

const lineColumns: Column[] = [
  { key: "description", label: "Description" },
  { key: "qty", label: "Qty", align: "end" },
  { key: "unit", label: "Unit price", align: "end", hide: "sm" },
  { key: "total", label: "Amount", align: "end" },
];
const paymentColumns: Column[] = [
  { key: "at", label: "Date" },
  { key: "method", label: "Method", hide: "sm" },
  { key: "ref", label: "Reference", hide: "md" },
  { key: "status", label: "Result" },
  { key: "amount", label: "Amount", align: "end" },
];
const paymentTone = { succeeded: "success", failed: "danger", refunded: "warning" } as const;
</script>

<template>
  <AsyncState v-slot="{ data }" :state="state" :what="`invoice ${id}`" @retry="reload">
    <PageHeader
      :title="data.id"
      :description="`${data.customer}, ${data.plan} plan. Issued ${date(data.issued)}.`"
    >
      <template #status>
        <Badge :tone="statusMeta[data.status].tone">{{ statusMeta[data.status].label }}</Badge>
      </template>
      <Button icon="download" @click="toast(`Preparing ${data.id}.pdf`)">Download PDF</Button>
      <Button icon="edit" :to="`/invoices/${data.id}/edit`">Edit</Button>
      <Button
        v-if="data.status === 'open' || data.status === 'overdue'"
        variant="primary"
        icon="mail"
        @click="toast(`Reminder sent to ${data.email}.`)"
      >
        Send reminder
      </Button>
      <Button
        v-else-if="data.status === 'draft'"
        variant="primary"
        icon="send"
        @click="toast(`${data.id} sent to ${data.email}.`)"
      >
        Send invoice
      </Button>
    </PageHeader>

    <StatGrid>
      <Stat
        compact
        :label="
          data.status === 'paid'
            ? 'Paid in full'
            : data.status === 'refunded'
              ? 'Refunded'
              : 'Amount due'
        "
        :value="moneyCents(data.total)"
        :hint="data.currency"
      />
      <Stat compact label="Issued" :value="date(data.issued)" :hint="`by ${data.owner}`" />
      <Stat
        compact
        label="Due"
        :value="date(data.due)"
        :hint="
          data.paidAt
            ? `Paid ${date(data.paidAt)}`
            : data.status === 'overdue'
              ? 'Past due'
              : 'Not yet paid'
        "
      />
      <Stat
        compact
        label="Payment method"
        :value="data.method"
        :hint="data.paidAt ? 'Charged automatically' : 'On file'"
      />
    </StatGrid>

    <Columns align="start">
      <Card flush>
        <div class="tabs">
          <Tabs
            v-model="tab"
            label="Invoice sections"
            :tabs="[
              { value: 'items', label: 'Line items', count: data.lines.length },
              { value: 'activity', label: 'Activity', count: data.timeline.length },
              { value: 'payments', label: 'Payments', count: data.payments.length },
            ]"
          >
            <template v-if="tab === 'items'">
              <DataTable
                caption="Line items"
                :columns="lineColumns"
                :rows="data.lines"
                :row-key="(row) => row.description"
              >
                <template #qty="{ row }">{{ number(row.qty) }}</template>
                <template #unit="{ row }">{{ moneyCents(row.unit) }}</template>
                <template #total="{ row }"><b>{{ moneyCents(row.qty * row.unit) }}</b></template>
              </DataTable>
              <dl class="totals">
                <div>
                  <dt>Subtotal</dt>
                  <dd>{{ moneyCents(data.subtotal) }}</dd>
                </div>
                <div>
                  <dt>Tax, {{ data.taxRate * 100 }}%</dt>
                  <dd>{{ moneyCents(data.tax) }}</dd>
                </div>
                <div class="grand">
                  <dt>Total</dt>
                  <dd>{{ moneyCents(data.total) }}</dd>
                </div>
              </dl>
            </template>

            <ol v-else-if="tab === 'activity'" class="timeline">
              <li v-for="event in data.timeline" :key="event.at + event.kind">
                <span class="chip" :class="eventTone[event.kind]"
                  ><Icon :name="eventIcon[event.kind] ?? 'clock'" /></span
                >
                <div>
                  <p class="what">
                    <b>{{ event.title }}</b>
                    <time :datetime="event.at">{{ dateTime(event.at) }}</time>
                  </p>
                  <p>{{ event.detail }}</p>
                </div>
              </li>
            </ol>

            <template v-else>
              <DataTable
                v-if="data.payments.length"
                caption="Payment attempts"
                :columns="paymentColumns"
                :rows="data.payments"
                :row-key="(row) => row.ref"
              >
                <template #at="{ row }">{{ dateTime(row.at) }}</template>
                <template #ref="{ row }"><code>{{ row.ref }}</code></template>
                <template #status="{ row }">
                  <Badge :tone="paymentTone[row.status]">{{ row.status }}</Badge>
                </template>
                <template #amount="{ row }"><b>{{ moneyCents(row.amount) }}</b></template>
              </DataTable>
              <EmptyState
                v-else
                icon="card"
                title="No payments yet"
                :text="
                  data.status === 'draft'
                    ? 'Payment attempts appear here once the invoice is sent.'
                    : `The card on file is charged on ${date(data.due)}.`
                "
              />
            </template>
          </Tabs>
        </div>
      </Card>

      <div class="side">
        <Card title="Customer">
          <p class="customer">
            <Avatar :name="data.customer" />
            <span>
              <b>{{ data.customer }}</b>
              <a :href="`mailto:${data.email}`">{{ data.email }}</a>
            </span>
          </p>
          <dl class="facts">
            <div>
              <dt>Plan</dt>
              <dd>
                {{ data.plan }}, {{ number(data.seats) }} {{ data.seats === 1 ? "seat" : "seats" }}
              </dd>
            </div>
            <div>
              <dt>Account owner</dt>
              <dd>{{ data.owner }}</dd>
            </div>
            <div>
              <dt>Billing address</dt>
              <dd>{{ data.address }}</dd>
            </div>
            <div>
              <dt>Purchase order</dt>
              <dd>{{ data.po ?? "None" }}</dd>
            </div>
          </dl>
          <template #footer>
            <Button size="sm" :to="`/invoices?q=${encodeURIComponent(data.customer)}`"
              >All invoices for this customer</Button
            >
          </template>
        </Card>
        <Card title="Note to customer">
          <p class="note">{{ data.notes }}</p>
        </Card>
      </div>
    </Columns>
  </AsyncState>
</template>

<style scoped>
.tabs {
  padding-block-start: var(--space-3);
}

.tabs :deep(.tabs) {
  gap: 0;
}

.tabs :deep([role="tablist"]) {
  padding-inline: var(--space-5);
  border-block-end: 0;
}

.tabs :deep([role="tabpanel"]) {
  gap: var(--space-5);
}

.totals {
  display: grid;
  gap: var(--space-2);
  justify-self: end;
  inline-size: min(20rem, 100%);
  padding: 0 var(--space-5) var(--space-5);
}

.totals div {
  display: flex;
  justify-content: space-between;
  gap: var(--space-4);
}

.totals dt {
  color: var(--color-text-muted);
}

.totals dd {
  font-variant-numeric: tabular-nums;
}

.totals .grand {
  padding-block-start: var(--space-3);
  border-block-start: 1px solid var(--color-border);
  font-size: var(--text-base);
  font-weight: 700;
}

.timeline {
  display: grid;
  padding: var(--space-5);
  border-block-start: 1px solid var(--color-border);
  list-style: none;
}

.timeline li {
  position: relative;
  display: flex;
  gap: var(--space-4);
  max-inline-size: none;
  padding-block-end: var(--space-5);
}

.timeline li:last-child {
  padding-block-end: 0;
}

/* The rail that joins one event to the next. */
.timeline li:not(:last-child)::before {
  content: "";
  position: absolute;
  inset-block: var(--size-control-sm) 0;
  inset-inline-start: calc(var(--size-control-sm) / 2);
  border-inline-start: 1px solid var(--color-border);
}

.timeline p {
  color: var(--color-text-muted);
}

.timeline .what {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--space-3);
  color: var(--color-text);
}

.timeline time {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.chip {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  inline-size: var(--size-control-sm);
  block-size: var(--size-control-sm);
  border-radius: var(--radius-md);
  background: var(--color-surface-raised);
  color: var(--color-text-muted);
}

.chip.success {
  background: var(--color-success-soft);
  color: var(--color-success);
}

.chip.danger {
  background: var(--color-danger-soft);
  color: var(--color-danger);
}

.chip.warning {
  background: var(--color-warning-soft);
  color: var(--color-warning);
}

.chip.info {
  background: var(--color-info-soft);
  color: var(--color-info);
}

.side {
  display: grid;
  align-content: start;
  gap: var(--space-5);
}

.customer {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-block-end: var(--space-4);
}

.customer span {
  display: grid;
  min-inline-size: 0;
}

.customer a {
  overflow: hidden;
  font-size: var(--text-xs);
  text-overflow: ellipsis;
}

.facts {
  display: grid;
  gap: var(--space-3);
}

.facts dt {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

.totals .grand dt {
  color: var(--color-text);
}

.note {
  color: var(--color-text-muted);
}
</style>

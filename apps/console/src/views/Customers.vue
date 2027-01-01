<script setup lang="ts" vapor>
import { computed, ref } from "vue";
import { useResource } from "@/api";
import Sparkline from "@/charts/Sparkline.vue";
import { date, money, number } from "@/format";
import { statusMeta } from "@/status";
import { toast } from "@/stores";
import { filterRows, sortRows } from "@/table";
import type { Customer, CustomerStatus } from "@/types";
import AsyncState from "@/ui/AsyncState.vue";
import Avatar from "@/ui/Avatar.vue";
import Badge from "@/ui/Badge.vue";
import Button from "@/ui/Button.vue";
import Card from "@/ui/Card.vue";
import EmptyState from "@/ui/EmptyState.vue";
import Field from "@/ui/Field.vue";
import PageHeader from "@/ui/PageHeader.vue";
import Segmented from "@/ui/Segmented.vue";
import Skeleton from "@/ui/Skeleton.vue";

const { state, reload } = useResource<Customer[]>("customers");

type Filter = "all" | CustomerStatus;
const query = ref("");
const status = ref<Filter>("all");
const order = ref("mrr:desc");

const view = computed(() => {
  if (state.value.status !== "ready") return null;
  const found = filterRows(state.value.data, query.value, ["name", "domain", "plan", "owner"]);
  const count = (s: CustomerStatus) => found.filter((customer) => customer.status === s).length;
  const [key = "mrr", dir] = order.value.split(":");
  return {
    filters: [
      { value: "all", label: "All", count: found.length },
      { value: "active", label: "Active", count: count("active") },
      { value: "trialing", label: "Trial", count: count("trialing") },
      { value: "past_due", label: "Past due", count: count("past_due") },
      { value: "churned", label: "Churned", count: count("churned") },
    ] satisfies { value: Filter; label: string; count: number }[],
    rows: sortRows(
      status.value === "all" ? found : found.filter((c) => c.status === status.value),
      { key, dir: dir === "asc" ? "asc" : "desc" },
    ),
  };
});

function clearFilters() {
  query.value = "";
  status.value = "all";
}

const healthWord = (score: number) => (score >= 70 ? "Healthy" : score >= 45 ? "Watch" : "At risk");
const healthTone = (score: number) =>
  score >= 70 ? "success" : score >= 45 ? "warning" : "danger";
</script>

<template>
  <PageHeader
    title="Customers"
    description="Accounts on a plan or in trial, with their recurring revenue."
  >
    <Button
      variant="primary"
      icon="plus"
      @click="toast('Invite link copied. Send it to your new customer.', 'info')"
    >
      Add customer
    </Button>
  </PageHeader>

  <AsyncState :state="state" what="customers" @retry="reload">
    <template v-if="view">
      <div class="toolbar">
        <Field class="search" label="Search customers" hide-label v-slot="field">
          <input
            :id="field.id"
            v-model="query"
            type="search"
            placeholder="Search by name, domain, plan or owner"
            autocomplete="off"
          >
        </Field>
        <Segmented v-model="status" label="Status" :options="view.filters" />
        <Field class="order" label="Sort customers" hide-label v-slot="field">
          <select :id="field.id" v-model="order">
            <option value="mrr:desc">Highest MRR</option>
            <option value="health:asc">Lowest health</option>
            <option value="since:desc">Newest</option>
            <option value="name:asc">Name, A to Z</option>
          </select>
        </Field>
      </div>

      <ul v-if="view.rows.length" class="cards">
        <li v-for="customer in view.rows" :key="customer.id">
          <Card>
            <div class="top">
              <Avatar :name="customer.name" />
              <h2>
                {{ customer.name }}
                <small>{{ customer.domain }}</small>
              </h2>
              <Badge :tone="statusMeta[customer.status].tone">{{
                statusMeta[customer.status].label
              }}</Badge>
            </div>

            <div class="money">
              <p>
                <b>{{ money(customer.mrr) }}</b>
                <span>MRR</span>
              </p>
              <Sparkline
                class="trend"
                :values="customer.spark"
                :label="`${customer.name} MRR, 12 months`"
              />
            </div>

            <dl>
              <div>
                <dt>Plan</dt>
                <dd>{{ customer.plan }}</dd>
              </div>
              <div>
                <dt>Seats</dt>
                <dd>{{ number(customer.seats) }}</dd>
              </div>
              <div>
                <dt>Owner</dt>
                <dd>{{ customer.owner }}</dd>
              </div>
              <div>
                <dt>Since</dt>
                <dd>{{ date(customer.since) }}</dd>
              </div>
            </dl>

            <div class="health" :class="healthTone(customer.health)">
              <span>Health</span>
              <meter
                min="0"
                max="100"
                :value="customer.health"
                :aria-label="`Health score ${customer.health} of 100`"
              />
              <b>{{ customer.health }}</b>
              <span class="word">{{ healthWord(customer.health) }}</span>
            </div>

            <template #footer>
              <Button
                size="sm"
                variant="ghost"
                icon="invoice"
                :to="`/invoices?q=${encodeURIComponent(customer.name)}`"
              >
                View invoices
              </Button>
            </template>
          </Card>
        </li>
      </ul>
      <Card v-else>
        <EmptyState
          icon="customers"
          title="No customers match"
          text="Nothing fits this search and status. Clear the filters to see every account again."
        >
          <Button @click="clearFilters">Clear filters</Button>
        </EmptyState>
      </Card>
    </template>

    <template #loading>
      <ul class="cards">
        <li v-for="n in 6" :key="n">
          <Card><Skeleton :lines="5" /></Card>
        </li>
      </ul>
    </template>
  </AsyncState>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.search {
  flex: 1 1 16rem;
  max-inline-size: 26rem;
}

.order {
  margin-inline-start: auto;
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(19rem, 100%), 1fr));
  gap: var(--space-5);
  padding: 0;
  list-style: none;
}

.cards li {
  display: grid;
  max-inline-size: none;
}

.top {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

h2 {
  flex: 1;
  min-inline-size: 0;
  overflow: hidden;
  font-family: var(--font-body);
  font-size: var(--text-base);
  font-weight: 650;
  font-stretch: normal;
  letter-spacing: 0;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

h2 small {
  display: block;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: 400;
}

.money {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: var(--space-4);
  margin-block: var(--space-4);
}

.money b {
  display: block;
  font-family: var(--font-display);
  font-size: var(--text-2xl);
  font-weight: var(--display-weight);
  font-stretch: var(--display-stretch);
  font-variant-numeric: tabular-nums lining-nums;
  letter-spacing: var(--display-tracking);
  line-height: 1.1;
}

.money span {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

.trend {
  inline-size: 40%;
  block-size: var(--size-control);
}

dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3) var(--space-4);
  padding-block: var(--space-4);
  border-block: 1px solid var(--color-border);
}

dt {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

dd {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.health {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding-block-start: var(--space-4);
  color: var(--color-text-muted);
}

.health b {
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}

.health .word {
  font-size: var(--text-xs);
  font-weight: 600;
}

.health.success .word {
  color: var(--color-success);
}

.health.warning .word {
  color: var(--color-warning);
}

.health.danger .word {
  color: var(--color-danger);
}

meter {
  flex: 1;
  min-inline-size: 0;
  block-size: var(--space-1);
  border: 0;
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
  appearance: none;
  overflow: hidden;
}

meter::-webkit-meter-bar {
  block-size: var(--space-1);
  border: 0;
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
}

meter::-webkit-meter-optimum-value {
  background: var(--tone);
}

meter::-moz-meter-bar {
  background: var(--tone);
}

.health.success {
  --tone: var(--color-success);
}

.health.warning {
  --tone: var(--color-warning);
}

.health.danger {
  --tone: var(--color-danger);
}
</style>

<script setup lang="ts" vapor>
import { ref } from "vue";
import { RouterLink } from "vue-router/experimental/vapor";
import { useResource } from "@/api";
import DonutChart from "@/charts/DonutChart.vue";
import Sparkline from "@/charts/Sparkline.vue";
import XYChart from "@/charts/XYChart.vue";
import {
  byUnit,
  date,
  dateShort,
  dateTime,
  money,
  moneyCompact,
  monthName,
  number,
} from "@/format";
import { eventIcon, eventTone } from "@/icons";
import { toast } from "@/stores";
import type { Column } from "@/table";
import type { Overview, RevenuePoint, RevenueRange } from "@/types";
import AsyncState from "@/ui/AsyncState.vue";
import Avatar from "@/ui/Avatar.vue";
import Badge from "@/ui/Badge.vue";
import Button from "@/ui/Button.vue";
import Card from "@/ui/Card.vue";
import Columns from "@/ui/Columns.vue";
import DataTable from "@/ui/DataTable.vue";
import Delta from "@/ui/Delta.vue";
import Icon from "@/ui/Icon.vue";
import PageHeader from "@/ui/PageHeader.vue";
import Segmented from "@/ui/Segmented.vue";
import Skeleton from "@/ui/Skeleton.vue";
import Stat from "@/ui/Stat.vue";
import StatGrid from "@/ui/StatGrid.vue";

const { state, reload } = useResource<Overview>("overview");

const range = ref<RevenueRange>("30d");
const ranges = [
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "12m", label: "12 months" },
] as const;
const grain = { "30d": "Daily", "90d": "Weekly", "12m": "Monthly" } as const;

const sum = (points: RevenuePoint[], key: "value" | "previous") =>
  points.reduce((total, point) => total + point[key], 0);
const growth = (points: RevenuePoint[]) =>
  (sum(points, "value") / sum(points, "previous") - 1) * 100;

const columns: Column[] = [
  { key: "name", label: "Customer" },
  { key: "plan", label: "Plan", hide: "sm" },
  { key: "seats", label: "Seats", align: "end", hide: "md" },
  { key: "mrr", label: "MRR", align: "end" },
  { key: "change", label: "30 days", align: "end", hide: "sm" },
  { key: "spark", label: "12 months", hide: "md" },
];
</script>

<template>
  <PageHeader
    title="Overview"
    :description="
      state.status === 'ready'
        ? `Billing for Halden Labs, as of ${date(state.data.asOf)}.`
        : 'Billing for Halden Labs.'
    "
  >
    <Button
      icon="download"
      @click="toast('Export started. We\'ll email the CSV when it\'s ready.')"
    >
      Export
    </Button>
    <Button variant="primary" icon="plus" to="/invoices/new">Create invoice</Button>
  </PageHeader>

  <AsyncState :state="state" what="the overview" @retry="reload">
    <template #default="{ data }">
      <StatGrid>
        <Stat
          v-for="kpi in data.kpis"
          :key="kpi.id"
          :label="kpi.label"
          :value="byUnit(kpi.unit)(kpi.value)"
          :delta="kpi.delta"
          :good="kpi.good"
          :hint="kpi.hint"
          :spark="kpi.spark"
        />
      </StatGrid>

      <Columns>
        <Card
          title="Collected revenue"
          :description="`${grain[range]} totals against the period before.`"
        >
          <template #actions>
            <Segmented v-model="range" label="Period" :options="ranges" />
          </template>
          <p class="headline">
            <b>{{ money(sum(data.revenue[range], "value")) }}</b>
            <Delta :value="growth(data.revenue[range])" />
            <span>vs. {{ money(sum(data.revenue[range], "previous")) }}</span>
          </p>
          <XYChart
            :summary="`Collected revenue over the last ${ranges.find((r) => r.value === range)?.label}.`"
            :labels="
              data.revenue[range].map((p) =>
                range === '12m' ? monthName(p.date) : dateShort(p.date),
              )
            "
            :series="[
              { name: 'This period', values: data.revenue[range].map((p) => p.value), area: true },
              {
                name: 'Previous period',
                values: data.revenue[range].map((p) => p.previous),
                dashed: true,
                color: 6,
              },
            ]"
            :format="money"
            :axis-format="moneyCompact"
          />
        </Card>

        <Card title="MRR by plan" description="Where recurring revenue comes from.">
          <DonutChart
            summary="Monthly recurring revenue by plan"
            :items="data.plans"
            :format="moneyCompact"
            unit="MRR"
          />
        </Card>
      </Columns>

      <Columns>
        <Card title="Top customers" description="Largest accounts by recurring revenue." flush>
          <template #actions>
            <Button size="sm" to="/customers">View all</Button>
          </template>
          <DataTable
            caption="Top customers by MRR"
            :columns="columns"
            :rows="data.topCustomers"
            :row-key="(row) => row.id"
          >
            <template #name="{ row }">
              <span class="who">
                <Avatar :name="row.name" size="sm" />
                <span>
                  <RouterLink :to="`/invoices?q=${encodeURIComponent(row.name)}`">{{
                    row.name
                  }}</RouterLink>
                  <small>{{ row.domain }}</small>
                </span>
              </span>
            </template>
            <template #plan="{ row }"><Badge>{{ row.plan }}</Badge></template>
            <template #seats="{ row }">{{ number(row.seats) }}</template>
            <template #mrr="{ row }"><b>{{ money(row.mrr) }}</b></template>
            <template #change="{ row }"><Delta :value="row.change" /></template>
            <template #spark="{ row }">
              <Sparkline class="trend" :values="row.spark" :label="`${row.name} MRR, 12 months`" />
            </template>
          </DataTable>
        </Card>

        <Card title="Recent activity" description="The last few days across billing.">
          <ol class="activity">
            <li v-for="event in data.activity" :key="event.id">
              <span class="chip" :class="eventTone[event.kind]"
                ><Icon :name="eventIcon[event.kind] ?? 'clock'" /></span
              >
              <p>
                {{ event.text }}
                <RouterLink v-if="event.ref" :to="`/invoices/${event.ref}`">{{
                  event.ref
                }}</RouterLink>
                <time :datetime="event.at">{{ dateTime(event.at) }}</time>
              </p>
            </li>
          </ol>
        </Card>
      </Columns>
    </template>

    <template #loading>
      <StatGrid>
        <div v-for="n in 4" :key="n" class="stat-wait"><Skeleton :lines="3" /></div>
      </StatGrid>
      <Columns>
        <Card title="Collected revenue"><Skeleton block /></Card>
        <Card title="MRR by plan"><Skeleton :lines="6" /></Card>
      </Columns>
    </template>
  </AsyncState>
</template>

<style scoped>
.headline {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-1) var(--space-3);
  max-inline-size: none;
  margin-block-end: var(--space-3);
  color: var(--color-text-muted);
}

.headline b {
  color: var(--color-text);
  font-family: var(--font-display);
  font-size: var(--text-2xl);
  font-weight: var(--display-weight);
  font-stretch: var(--display-stretch);
  font-variant-numeric: tabular-nums lining-nums;
  letter-spacing: var(--display-tracking);
  line-height: 1.1;
}

.who {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.who a {
  display: block;
  color: inherit;
  font-weight: 600;
  text-decoration: none;
}

.who small {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

.trend {
  inline-size: calc(var(--space-8) + var(--space-6));
  block-size: var(--space-5);
}

.activity {
  display: grid;
  gap: var(--space-4);
  padding: 0;
  list-style: none;
}

.activity li {
  display: flex;
  gap: var(--space-3);
  max-inline-size: none;
}

.activity p {
  line-height: 1.45;
}

.activity a {
  color: inherit;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

.activity time {
  display: block;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.who a:hover {
  text-decoration: underline;
}

.chip {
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

.stat-wait {
  padding: var(--space-4) var(--space-5);
  background: var(--color-surface);
}
</style>

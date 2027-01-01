<script setup lang="ts" vapor>
import { useResource } from "@/api";
import BarList from "@/charts/BarList.vue";
import DonutChart from "@/charts/DonutChart.vue";
import XYChart from "@/charts/XYChart.vue";
import { byUnit, date, money, moneyCompact, percent } from "@/format";
import { toast } from "@/stores";
import type { Analytics } from "@/types";
import AsyncState from "@/ui/AsyncState.vue";
import Button from "@/ui/Button.vue";
import Card from "@/ui/Card.vue";
import Columns from "@/ui/Columns.vue";
import PageHeader from "@/ui/PageHeader.vue";
import Stat from "@/ui/Stat.vue";
import StatGrid from "@/ui/StatGrid.vue";

const { state, reload } = useResource<Analytics>("analytics");

const movementKinds = [
  { key: "new", name: "New", color: 1 },
  { key: "expansion", name: "Expansion", color: 3 },
  { key: "contraction", name: "Contraction", color: 4 },
  { key: "churn", name: "Churn", color: 6 },
] as const;
</script>

<template>
  <PageHeader
    title="Analytics"
    :description="
      state.status === 'ready'
        ? `Recurring revenue and retention for 2026, as of ${date(state.data.asOf)}.`
        : 'Recurring revenue and retention.'
    "
  >
    <Button icon="download" @click="toast('Report queued. It will appear in your notifications.')">
      Export report
    </Button>
  </PageHeader>

  <AsyncState v-slot="{ data }" :state="state" what="analytics" @retry="reload">
    <StatGrid>
      <Stat
        v-for="kpi in data.summary"
        :key="kpi.id"
        :label="kpi.label"
        :value="byUnit(kpi.unit)(kpi.value)"
        :delta="kpi.delta"
        :good="kpi.good"
        :hint="kpi.hint"
      />
    </StatGrid>

    <Columns>
      <Card title="MRR movements" description="What was added and what was lost, month by month.">
        <XYChart
          type="bar"
          summary="Monthly recurring revenue gained from new and expanding customers, and lost to contraction and churn, for each month of 2026."
          :labels="data.movements.map((m) => m.label)"
          :series="
            movementKinds.map((kind) => ({
              ...kind,
              values: data.movements.map((m) => m[kind.key]),
            }))
          "
          :format="money"
          :axis-format="moneyCompact"
          total="Net new MRR"
          :height="330"
        />
      </Card>
      <Card title="Revenue by plan" description="Share of monthly recurring revenue.">
        <DonutChart
          summary="Monthly recurring revenue by plan"
          :items="data.plans"
          :format="moneyCompact"
          unit="MRR"
        />
      </Card>
    </Columns>

    <Columns ratio="1-1">
      <Card
        title="Revenue retention"
        description="Net includes expansion. Gross counts only what was kept."
      >
        <XYChart
          summary="Net and gross revenue retention for each month of 2026."
          :labels="data.retention.map((m) => m.label)"
          :series="[
            { name: 'Net retention', values: data.retention.map((m) => m.nrr) },
            {
              name: 'Gross retention',
              values: data.retention.map((m) => m.grr),
              dashed: true,
              color: 2,
            },
          ]"
          :format="percent"
          :axis-format="(v) => `${v}%`"
          :zero="false"
          :height="240"
        />
      </Card>
      <Card title="Revenue by region" description="Monthly recurring revenue by billing country.">
        <BarList
          summary="Monthly recurring revenue by region"
          :items="data.regions"
          :format="money"
          :color="2"
        />
      </Card>
    </Columns>

    <Columns>
      <Card
        title="Cohort retention"
        description="Share of each month's new revenue still active in later months."
        flush
      >
        <div class="scroll">
          <table class="cohorts">
            <thead>
              <tr>
                <th scope="col">Cohort</th>
                <th scope="col" class="end">New</th>
                <th v-for="n in 6" :key="n" scope="col" class="end">Month {{ n - 1 }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="cohort in data.cohorts" :key="cohort.label">
                <th scope="row">{{ cohort.label }}</th>
                <td class="end">{{ cohort.size }}</td>
                <td v-for="n in 6" :key="n" class="cell">
                  <!-- 70% and below is the palest step; 100% the deepest. -->
                  <span
                    v-if="cohort.retention[n - 1] !== undefined"
                    :style="{
                      '--heat': `${Math.max(((cohort.retention[n - 1] ?? 0) - 70) / 30, 0.08) * 46}%`,
                    }"
                  >
                    {{ cohort.retention[n - 1] }}%
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Failed payments" description="Declines in the last 90 days, by reason.">
        <BarList
          summary="Failed payments by reason"
          :items="data.failures"
          :format="(v) => `${v}`"
          :color="4"
        />
        <p class="aside">71.5% of these were recovered by automatic retries and reminder emails.</p>
      </Card>
    </Columns>
  </AsyncState>
</template>

<style scoped>
.scroll {
  overflow-x: auto;
}

.cohorts {
  inline-size: 100%;
  border-collapse: separate;
  border-spacing: calc(var(--space-1) / 2);
  padding: 0 var(--space-5) var(--space-5);
  font-variant-numeric: tabular-nums;
}

.cohorts th {
  padding: var(--space-2) var(--space-2) var(--space-2) 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: 600;
  text-align: start;
  white-space: nowrap;
}

.cohorts tbody th {
  color: var(--color-text);
  font-size: var(--text-sm);
}

.cohorts .end {
  text-align: end;
}

.cohorts td {
  padding: 0;
}

.cohorts td.end {
  padding-inline-end: var(--space-2);
  color: var(--color-text-muted);
}

.cell span {
  display: block;
  min-inline-size: calc(var(--space-7) + var(--space-3));
  padding: var(--space-2);
  border-radius: var(--radius-sm);
  background: color-mix(in oklab, var(--chart-1) var(--heat), var(--color-surface));
  text-align: end;
}

.aside {
  margin-block-start: var(--space-4);
  padding-block-start: var(--space-4);
  border-block-start: 1px solid var(--color-border);
  color: var(--color-text-muted);
}
</style>

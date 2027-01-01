<script setup lang="ts" vapor>
import { computed, onMounted, onScopeDispose, ref, useId } from "vue";
import { areaPath, linear, linePath, nearestIndex, niceTicks } from "@/charts/scale";

// Line, area and stacked bar charts on shared axes. Bars stack; negative values stack downward.
// The text alternative is a visually hidden table. A native range input lies over the plot, so
// the arrow keys walk the points and the tooltip is not a mouse-only feature.
export interface Series {
  name: string;
  values: readonly number[];
  /** Which --chart-N token paints it. Defaults to its position. */
  color?: number;
  dashed?: boolean;
  area?: boolean;
}

const props = withDefaults(
  defineProps<{
    type?: "line" | "bar";
    summary: string;
    labels: readonly string[];
    series: readonly Series[];
    format: (value: number) => string;
    /** Shorter labels for the axis, such as "$60K". Defaults to `format`. */
    axisFormat?: (value: number) => string;
    /** Start the value axis at zero. Turn off for rates that never come near it. */
    zero?: boolean;
    height?: number;
    /** Adds a row to the tooltip with the sum of every series, under this name. */
    total?: string;
  }>(),
  { type: "line", zero: true, height: 280 },
);

const id = useId();
// A plain ref, not useTemplateRef: in this Vapor release two instances of one component
// collide on a useTemplateRef key.
const box = ref<HTMLElement | null>(null);
const width = ref(720);
let observer: ResizeObserver | undefined;
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    if (entry) width.value = Math.max(240, entry.contentRect.width);
  });
  if (box.value) observer.observe(box.value);
});
onScopeDispose(() => observer?.disconnect());

const tick = (value: number) => (props.axisFormat ?? props.format)(value);

const ticks = computed(() => {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  if (props.type === "bar") {
    props.labels.forEach((_, i) => {
      const values = props.series.map((s) => s.values[i] ?? 0);
      max = Math.max(
        max,
        values.reduce((sum, v) => sum + Math.max(v, 0), 0),
      );
      min = Math.min(
        min,
        values.reduce((sum, v) => sum + Math.min(v, 0), 0),
      );
    });
  } else {
    for (const s of props.series) {
      min = Math.min(min, ...s.values);
      max = Math.max(max, ...s.values);
    }
    if (props.zero) min = Math.min(min, 0);
  }
  return niceTicks(min, max, 4);
});

const plot = computed(() => {
  const left = Math.max(...ticks.value.map((t) => tick(t).length)) * 7 + 14;
  return { left, top: 10, right: width.value - 10, bottom: props.height - 28 };
});
const y = computed(() =>
  linear([ticks.value[0] ?? 0, ticks.value.at(-1) ?? 1], [plot.value.bottom, plot.value.top]),
);
const band = computed(
  () => (plot.value.right - plot.value.left) / Math.max(props.labels.length, 1),
);
const xs = computed(() => {
  const { left, right } = plot.value;
  const last = props.labels.length - 1;
  return props.labels.map((_, i) =>
    props.type === "bar" || last < 1
      ? left + (i + 0.5) * band.value
      : left + (i / last) * (right - left),
  );
});
/** Every nth label, so they never collide. */
const labelStep = computed(() =>
  Math.ceil(
    props.labels.length / Math.max(2, Math.floor((plot.value.right - plot.value.left) / 64)),
  ),
);

const colorOf = (s: Series, i: number) => `var(--chart-${s.color ?? i + 1})`;

const lines = computed(() =>
  props.series.map((s, i) => {
    const points = s.values.map((v, j) => [xs.value[j] ?? 0, y.value(v)] as const);
    return {
      ...s,
      color: colorOf(s, i),
      d: linePath(points),
      fill: areaPath(points, plot.value.bottom),
    };
  }),
);

const bars = computed(() => {
  const barWidth = Math.min(band.value * 0.62, 40);
  return props.series.map((s, i) => ({
    color: colorOf(s, i),
    rects: s.values.map((v, j) => {
      // Where this segment starts: on top of the same-signed values of the series before it.
      const base = props.series
        .slice(0, i)
        .map((other) => other.values[j] ?? 0)
        .filter((other) => other >= 0 === v >= 0)
        .reduce((sum, other) => sum + other, 0);
      const a = y.value(base);
      const b = y.value(base + v);
      return {
        x: (xs.value[j] ?? 0) - barWidth / 2,
        y: Math.min(a, b),
        width: barWidth,
        height: Math.max(Math.abs(a - b) - 1, 0),
      };
    }),
  }));
});

const active = ref<number | null>(null);
const last = computed(() => props.labels.length - 1);

function onPointer(event: PointerEvent) {
  const left = box.value?.getBoundingClientRect().left ?? 0;
  active.value = nearestIndex(xs.value, event.clientX - left);
}

const valueText = (i: number) =>
  `${props.labels[i]}: ${props.series.map((s) => `${s.name} ${props.format(s.values[i] ?? 0)}`).join(", ")}`;

const tip = computed(() => {
  const i = active.value;
  if (i === null) return null;
  const x = xs.value[i] ?? 0;
  const rows = props.series.map((s, n) => ({
    name: s.name,
    color: colorOf(s, n),
    dashed: s.dashed,
    value: s.values[i] ?? 0,
  }));
  return {
    x,
    label: props.labels[i],
    rows,
    sum: rows.reduce((sum, row) => sum + row.value, 0),
    flip: x > width.value / 2,
    left: `${(x / width.value) * 100}%`,
  };
});
</script>

<template>
  <figure class="chart">
    <div ref="box" class="plot">
      <svg :viewBox="`0 0 ${width} ${height}`" :width="width" :height="height" aria-hidden="true">
        <g class="grid">
          <template v-for="t in ticks" :key="t">
            <line
              :class="{ zero: t === 0 }"
              :x1="plot.left"
              :x2="plot.right"
              :y1="y(t)"
              :y2="y(t)"
            />
            <text :x="plot.left - 10" :y="y(t)" text-anchor="end" dominant-baseline="middle">
              {{ tick(t) }}
            </text>
          </template>
        </g>
        <g class="axis">
          <template v-for="(label, i) in labels" :key="i">
            <text
              v-if="(last - i) % labelStep === 0"
              :x="xs[i]"
              :y="height - 8"
              :text-anchor="
                type === 'line' && i === last
                  ? 'end'
                  : type === 'line' && i === 0
                    ? 'start'
                    : 'middle'
              "
            >
              {{ label }}
            </text>
          </template>
        </g>

        <line
          v-if="tip && type === 'line'"
          class="cursor"
          :x1="tip.x"
          :x2="tip.x"
          :y1="plot.top"
          :y2="plot.bottom"
        />
        <rect
          v-if="tip && type === 'bar'"
          class="cursor-band"
          :x="tip.x - band / 2"
          :y="plot.top"
          :width="band"
          :height="plot.bottom - plot.top"
        />

        <template v-if="type === 'line'">
          <g v-for="(line, i) in lines" :key="line.name" :style="{ color: line.color }">
            <template v-if="line.area">
              <linearGradient :id="`${id}-${i}`" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stop-color="currentColor" stop-opacity="0.22" />
                <stop offset="1" stop-color="currentColor" stop-opacity="0" />
              </linearGradient>
              <path :d="line.fill" :fill="`url(#${id}-${i})`" />
            </template>
            <path class="line" :class="{ dashed: line.dashed }" :d="line.d" />
            <circle
              v-if="active !== null"
              class="dot"
              :cx="xs[active]"
              :cy="y(line.values[active] ?? 0)"
              r="4"
            />
          </g>
        </template>
        <template v-else>
          <g v-for="(group, i) in bars" :key="i" :style="{ color: group.color }">
            <rect
              v-for="(rect, j) in group.rects"
              :key="j"
              class="bar"
              :class="{ dim: active !== null && active !== j }"
              v-bind="rect"
            />
          </g>
        </template>
      </svg>

      <!-- The keyboard and pointer surface: a native slider over the plot. It brings focus, the
           arrow, Home and End keys, touch dragging and an announced value without any script. -->
      <input
        class="reader"
        type="range"
        min="0"
        :max="last"
        step="1"
        :value="active ?? last"
        :aria-label="summary"
        :aria-valuetext="valueText(active ?? last)"
        @input="active = Number(($event.target as HTMLInputElement).value)"
        @pointermove="onPointer"
        @pointerleave="active = null"
        @focus="active ??= last"
        @blur="active = null"
      >

      <div
        v-if="tip"
        class="tip"
        :class="{ flip: tip.flip }"
        :style="{ insetInlineStart: tip.left }"
      >
        <p class="tip-label">{{ tip.label }}</p>
        <p v-for="row in tip.rows" :key="row.name" class="tip-row">
          <i
            class="key"
            :class="{ dashed: row.dashed, square: type === 'bar' }"
            :style="{ color: row.color }"
          />
          <span>{{ row.name }}</span>
          <b>{{ format(row.value) }}</b>
        </p>
        <p v-if="total" class="tip-row tip-total">
          <span>{{ total }}</span>
          <b>{{ format(tip.sum) }}</b>
        </p>
      </div>
    </div>

    <ul v-if="series.length > 1" class="legend" aria-hidden="true">
      <li v-for="(s, i) in series" :key="s.name">
        <i
          class="key"
          :class="{ dashed: s.dashed, square: type === 'bar' }"
          :style="{ color: colorOf(s, i) }"
        />
        {{ s.name }}
      </li>
    </ul>

    <table class="visually-hidden">
      <caption>
        {{ summary }}
      </caption>
      <thead>
        <tr>
          <th scope="col">Period</th>
          <th v-for="s in series" :key="s.name" scope="col">{{ s.name }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(label, i) in labels" :key="i">
          <th scope="row">{{ label }}</th>
          <td v-for="s in series" :key="s.name">{{ format(s.values[i] ?? 0) }}</td>
        </tr>
      </tbody>
    </table>
  </figure>
</template>

<style scoped>
.chart {
  position: relative;
  display: grid;
  gap: var(--space-3);
  min-inline-size: 0;
}

.plot {
  position: relative;
  min-inline-size: 0;
  border-radius: var(--radius-sm);
  touch-action: pan-y;
}

svg {
  max-inline-size: none;
}

text {
  fill: var(--color-text-muted);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.grid line {
  stroke: var(--color-border);
  stroke-dasharray: 2 4;
}

.grid line.zero {
  stroke-dasharray: none;
}

.cursor {
  stroke: var(--color-text-muted);
}

.cursor-band {
  fill: var(--color-surface-raised);
  opacity: 0.6;
}

.line {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.line.dashed {
  stroke-width: 1.5;
  stroke-dasharray: 4 5;
}

.dot {
  fill: currentColor;
  stroke: var(--color-surface);
  stroke-width: 2;
}

.bar {
  fill: currentColor;
  transition: opacity var(--duration-fast) var(--ease-out);
}

.bar.dim {
  opacity: 0.45;
}

.reader {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  margin: 0;
  opacity: 0;
  cursor: crosshair;
}

.plot:has(.reader:focus-visible) {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.tip {
  position: absolute;
  inset-block-start: var(--space-2);
  display: grid;
  gap: var(--space-1);
  min-inline-size: max-content;
  margin-inline: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
  font-size: var(--text-xs);
  pointer-events: none;
}

.tip.flip {
  translate: calc(-100% - 2 * var(--space-3)) 0;
}

.tip-label {
  font-weight: 700;
}

.tip-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-muted);
}

.tip-row b {
  margin-inline-start: auto;
  padding-inline-start: var(--space-4);
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}

.tip-total {
  padding-block-start: var(--space-1);
  border-block-start: 1px solid var(--color-border);
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-4);
  padding: 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  list-style: none;
}

.legend li {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

/* A short stroke for a line series, a square for a bar series. */
.key {
  inline-size: var(--space-3);
  border-block-start: 2px solid currentColor;
}

.key.dashed {
  border-block-start-style: dashed;
}

.key.square {
  block-size: var(--space-2);
  inline-size: var(--space-2);
  border: 0;
  border-radius: var(--radius-sm);
  background: currentColor;
}
</style>

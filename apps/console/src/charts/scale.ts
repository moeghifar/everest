// Chart geometry, kept free of Vue and the DOM so it can be tested.

/** Round tick values that cover [min, max] in about `count` steps: 0, 20k, 40k… */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) max = min + 1;
  const raw = (max - min) / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
  const ticks: number[] = [];
  // Rounded so that 0.1 + 0.2 style drift never reaches a label.
  for (let v = Math.floor(min / step) * step; v < max + step; v += step) {
    ticks.push(Math.round(v * 1e6) / 1e6);
    if (v >= max) break;
  }
  return ticks;
}

/** Maps a domain onto a range: `linear([0, 100], [200, 0])(50) === 100`. */
export function linear([d0, d1]: [number, number], [r0, r1]: [number, number]) {
  const span = d1 - d0 || 1;
  return (value: number) => r0 + ((value - d0) / span) * (r1 - r0);
}

type Point = readonly [number, number];
const n = (v: number) => Math.round(v * 100) / 100;

export function linePath(points: readonly Point[]): string {
  return points.map(([x, y], i) => `${i ? "L" : "M"}${n(x)} ${n(y)}`).join("");
}

/** The line, closed down to a baseline, for an area fill. */
export function areaPath(points: readonly Point[], baseline: number): string {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) return "";
  return `${linePath(points)}L${n(last[0])} ${n(baseline)}L${n(first[0])} ${n(baseline)}Z`;
}

/** A donut segment between two angles, in turns (0 to 1), starting at twelve o'clock. */
export function arcPath(
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  from: number,
  to: number,
) {
  // A full circle has coincident start and end points, which an arc cannot draw.
  const end = Math.min(to, from + 0.9999);
  const at = (turn: number, r: number) => {
    const a = turn * 2 * Math.PI - Math.PI / 2;
    return `${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}`;
  };
  const large = end - from > 0.5 ? 1 : 0;
  return `M${at(from, outer)}A${outer} ${outer} 0 ${large} 1 ${at(end, outer)}L${at(end, inner)}A${inner} ${inner} 0 ${large} 0 ${at(from, inner)}Z`;
}

/** Index of the value in a sorted list that is closest to `x`. */
export function nearestIndex(xs: readonly number[], x: number): number {
  let best = 0;
  for (let i = 1; i < xs.length; i++) {
    if (Math.abs((xs[i] ?? 0) - x) < Math.abs((xs[best] ?? 0) - x)) best = i;
  }
  return best;
}

// Build-time terrain: a seeded height field, contoured with marching squares.
// It runs in Astro frontmatter only, so none of it ships to the browser.

export interface TerrainOptions {
  seed: number;
  width: number;
  height: number;
  /** Grid columns. More is smoother and heavier. */
  cols?: number;
  levels?: number;
  /** Where the highest summit sits, as fractions of width and height. */
  summit?: [number, number];
}

export interface Terrain {
  /** One path per contour level, lowest first. */
  contours: string[];
  summit: { x: number; y: number };
}

// mulberry32: small, seeded, good enough to place hills.
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Which cell edges a contour crosses, by corner mask (top-left 1, top-right 2,
// bottom-right 4, bottom-left 8). T, R, B, L name the edges.
const CASES: Record<number, string[]> = {
  1: ["LT"],
  2: ["TR"],
  3: ["LR"],
  4: ["RB"],
  5: ["LT", "RB"],
  6: ["TB"],
  7: ["LB"],
  8: ["LB"],
  9: ["TB"],
  10: ["TR", "LB"],
  11: ["RB"],
  12: ["LR"],
  13: ["TR"],
  14: ["LT"],
};

export function terrain(options: TerrainOptions): Terrain {
  const { seed, width, height, cols = 44, levels = 12, summit = [0.5, 0.5] } = options;
  const rows = Math.max(2, Math.round((cols * height) / width));
  const aspect = height / width;
  const rand = random(seed);

  const hills = Array.from({ length: 6 }, (_, i) => ({
    x: i === 0 ? summit[0] : rand(),
    y: i === 0 ? summit[1] : rand(),
    radius: i === 0 ? 0.3 : 0.14 + rand() * 0.2,
    amount: i === 0 ? 1 : 0.3 + rand() * 0.4,
    turn: rand() * Math.PI,
    squash: 0.45 + rand() * 0.5,
  }));

  const heightAt = (u: number, v: number) => {
    let h = 0.05 * Math.sin(u * 11 + seed) * Math.cos(v * 9 - seed);
    for (const hill of hills) {
      const dx = u - hill.x;
      const dy = (v - hill.y) * aspect;
      const c = Math.cos(hill.turn);
      const s = Math.sin(hill.turn);
      const a = (dx * c + dy * s) / hill.radius;
      const b = (dy * c - dx * s) / (hill.radius * hill.squash);
      h += hill.amount * Math.exp(-(a * a + b * b));
    }
    return h;
  };

  const grid: number[][] = [];
  let top = { h: -Infinity, i: 0, j: 0 };
  for (let j = 0; j <= rows; j++) {
    const row: number[] = [];
    for (let i = 0; i <= cols; i++) {
      const h = heightAt(i / cols, j / rows);
      if (h > top.h) top = { h, i, j };
      row.push(h);
    }
    grid.push(row);
  }
  const at = (i: number, j: number) => grid[j]?.[i] ?? 0;
  const sx = width / cols;
  const sy = height / rows;

  const contours = Array.from({ length: levels }, (_, k) => {
    const level = ((k + 0.5) / levels) * top.h;
    // Every crossing sits on one grid edge, so an edge's key names its point
    // and chains can be joined exactly, with no float comparison.
    const points = new Map<string, [number, number]>();
    const links = new Map<string, string[]>();
    const cross = (i: number, j: number, edge: string) => {
      const [i0, j0, i1, j1] =
        edge === "T"
          ? [i, j, i + 1, j]
          : edge === "B"
            ? [i, j + 1, i + 1, j + 1]
            : edge === "L"
              ? [i, j, i, j + 1]
              : [i + 1, j, i + 1, j + 1];
      const key = `${i0},${j0},${i1},${j1}`;
      if (!points.has(key)) {
        const t = (level - at(i0, j0)) / (at(i1, j1) - at(i0, j0));
        points.set(key, [(i0 + (i1 - i0) * t) * sx, (j0 + (j1 - j0) * t) * sy]);
      }
      return key;
    };
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const mask =
          (at(i, j) > level ? 1 : 0) |
          (at(i + 1, j) > level ? 2 : 0) |
          (at(i + 1, j + 1) > level ? 4 : 0) |
          (at(i, j + 1) > level ? 8 : 0);
        for (const pair of CASES[mask] ?? []) {
          const a = cross(i, j, pair.charAt(0));
          const b = cross(i, j, pair.charAt(1));
          links.set(a, [...(links.get(a) ?? []), b]);
          links.set(b, [...(links.get(b) ?? []), a]);
        }
      }
    }

    // Walk the links into chains: open ones first (they start at the border), then loops.
    const seen = new Set<string>();
    const starts = [...links.keys()].sort(
      (a, b) => (links.get(a)?.length ?? 0) - (links.get(b)?.length ?? 0),
    );
    let d = "";
    for (const start of starts) {
      if (seen.has(start)) continue;
      const chain: [number, number][] = [];
      let key: string | undefined = start;
      while (key && !seen.has(key)) {
        seen.add(key);
        const point = points.get(key);
        if (point) chain.push(point);
        key = links.get(key)?.find((next) => !seen.has(next));
      }
      const closed = (links.get(start)?.length ?? 0) > 1 && chain.length > 2;
      d += smooth(chain, closed);
    }
    return d;
  });

  return { contours, summit: { x: top.i * sx, y: top.j * sy } };
}

const n = (value: number) => Math.round(value);

/** A curve that passes through every point (Catmull-Rom, written as cubic Béziers). */
export function through(points: [number, number][]): string {
  const first = points[0];
  if (!first) return "";
  let d = `M${n(first[0])} ${n(first[1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i] ?? first;
    const p2 = points[i + 1] ?? p1;
    const p0 = points[i - 1] ?? p1;
    const p3 = points[i + 2] ?? p2;
    const c = [
      p1[0] + (p2[0] - p0[0]) / 6,
      p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6,
      p2[1] - (p3[1] - p1[1]) / 6,
      ...p2,
    ];
    d += `C${c.map(n).join(" ")}`;
  }
  return d;
}

/** A curve through the midpoints of a chain, each corner as the control point. */
export function smooth(chain: [number, number][], closed = false): string {
  const first = chain[0];
  if (!first || chain.length < 2) return "";
  const pts = closed ? [...chain, first] : chain;
  const mid = (i: number): [number, number] => {
    const a = pts[i] ?? first;
    const b = pts[i + 1] ?? a;
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  const start = closed ? mid(0) : first;
  let [x, y] = [n(start[0]), n(start[1])];
  let d = `M${x} ${y}`;
  const end = closed ? pts.length - 1 : pts.length - 2;
  for (let i = 1; i <= end; i++) {
    const c = pts[i] ?? first;
    const m = closed && i === end ? start : i === end && !closed ? (pts[i + 1] ?? c) : mid(i);
    const [cx, cy, mx, my] = [n(c[0]), n(c[1]), n(m[0]), n(m[1])];
    d += `q${cx - x} ${cy - y} ${mx - x} ${my - y}`;
    [x, y] = [mx, my];
  }
  return closed ? `${d}z` : d;
}

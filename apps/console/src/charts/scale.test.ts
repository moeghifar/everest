import { expect, test } from "vitest";
import { arcPath, areaPath, linear, linePath, nearestIndex, niceTicks } from "./scale";

test("niceTicks covers the range with round steps", () => {
  expect(niceTicks(0, 71852)).toEqual([0, 20000, 40000, 60000, 80000]);
  expect(niceTicks(91.2, 112.4, 4)).toEqual([90, 100, 110, 120]);
  expect(niceTicks(-2100, 8400)).toEqual([-5000, 0, 5000, 10000]);
  expect(niceTicks(0, 0.3, 3)).toEqual([0, 0.1, 0.2, 0.3]);
  expect(niceTicks(5, 5).length).toBeGreaterThan(1);
});

test("linear maps and inverts a range, and survives an empty domain", () => {
  const y = linear([0, 100], [200, 0]);
  expect([y(0), y(50), y(100)]).toEqual([200, 100, 0]);
  expect(linear([3, 3], [0, 10])(3)).toBe(0);
});

test("paths", () => {
  const points = [
    [0, 10],
    [5, 0.004],
    [10, 5],
  ] as const;
  expect(linePath(points)).toBe("M0 10L5 0L10 5");
  expect(areaPath(points, 20)).toBe("M0 10L5 0L10 5L10 20L0 20Z");
  expect(areaPath([], 20)).toBe("");
  expect(arcPath(50, 50, 40, 20, 0, 0.25)).toBe(
    "M50 10A40 40 0 0 1 90 50L70 50A20 20 0 0 0 50 30Z",
  );
  // A single 100% slice still draws.
  expect(arcPath(50, 50, 40, 20, 0, 1)).toContain(" 0 1 1 ");
});

test("nearestIndex", () => {
  expect(nearestIndex([0, 10, 20], 14)).toBe(1);
  expect(nearestIndex([0, 10, 20], 99)).toBe(2);
  expect(nearestIndex([], 3)).toBe(0);
});

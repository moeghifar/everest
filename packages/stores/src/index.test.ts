import { beforeEach, expect, test } from "vitest";
import { $count, $double, increment, reset } from "./index";

beforeEach(reset);

test("increment adds one", () => {
  increment();
  increment();
  expect($count.get()).toBe(2);
});

test("$double tracks $count", () => {
  increment();
  expect($double.get()).toBe(2);
});

test("reset returns to zero and notifies subscribers", () => {
  increment();
  const seen: number[] = [];
  const stop = $count.subscribe((n) => seen.push(n));
  reset();
  stop();
  expect(seen).toEqual([1, 0]);
  expect($double.get()).toBe(0);
});

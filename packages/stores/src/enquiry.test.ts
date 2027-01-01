import { beforeEach, expect, test } from "vitest";
import { $enquiry, choosePlan, clearEnquiry, describeEnquiry, quote } from "./enquiry";

beforeEach(clearEnquiry);

test("monthly quote is list price times seats", () => {
  expect(quote(210, 4, "monthly")).toEqual({
    perSeat: 210,
    perMonth: 840,
    perYear: 10080,
    saved: 0,
  });
});

test("yearly billing charges ten months for twelve", () => {
  const q = quote(120, 1, "yearly");
  expect(q.perSeat).toBe(100);
  expect(q.saved).toBe(240);
});

test("volume discount starts at 10 and 25 seats and stacks with yearly", () => {
  expect(quote(200, 9, "monthly").perSeat).toBe(200);
  expect(quote(200, 10, "monthly").perSeat).toBe(180);
  expect(quote(200, 25, "monthly").perSeat).toBe(160);
  expect(quote(210, 25, "yearly").perSeat).toBe(140);
});

test("seats are clamped to a whole number of at least one", () => {
  expect(quote(100, 0, "monthly").perMonth).toBe(100);
  expect(quote(100, 2.9, "monthly").perMonth).toBe(200);
});

test("a chosen plan reaches subscribers and can be cleared", () => {
  const seen: (string | null)[] = [];
  const stop = $enquiry.subscribe((e) => seen.push(e && describeEnquiry(e)));
  choosePlan({ plan: "Atlas", seats: 12, billing: "yearly" });
  choosePlan({ plan: "Single sheet", seats: 1, billing: "monthly" });
  clearEnquiry();
  stop();
  expect(seen).toEqual([
    null,
    "Atlas, 12 seats, billed yearly",
    "Single sheet, 1 seat, billed monthly",
    null,
  ]);
});

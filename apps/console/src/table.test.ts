import { expect, test } from "vitest";
import { filterRows, nextSort, paginate, sortRows } from "./table";

const rows = [
  { id: "INV-10", customer: "Orrin & Vale", amount: 300, paidAt: null as string | null },
  { id: "INV-9", customer: "fernhill Logistics", amount: 1200, paidAt: "2026-12-01" },
  { id: "INV-11", customer: "Tessera Labs", amount: 49, paidAt: "2026-11-01" },
];

test("filterRows matches every word, case-insensitively, across fields", () => {
  expect(filterRows(rows, "  FERN inv-9 ", ["id", "customer"]).map((r) => r.id)).toEqual(["INV-9"]);
  expect(filterRows(rows, "fern", ["id"])).toEqual([]);
  expect(filterRows(rows, "", ["id"])).toHaveLength(3);
});

test("sortRows sorts numbers, natural strings and keeps nulls last", () => {
  expect(sortRows(rows, { key: "amount", dir: "desc" }).map((r) => r.amount)).toEqual([
    1200, 300, 49,
  ]);
  expect(sortRows(rows, { key: "id", dir: "asc" }).map((r) => r.id)).toEqual([
    "INV-9",
    "INV-10",
    "INV-11",
  ]);
  expect(sortRows(rows, { key: "customer", dir: "asc" })[0]?.id).toBe("INV-9");
  expect(sortRows(rows, { key: "paidAt", dir: "asc" }).at(-1)?.id).toBe("INV-10");
  expect(sortRows(rows, { key: "paidAt", dir: "desc" }).at(-1)?.id).toBe("INV-10");
  expect(sortRows(rows, null)).toEqual(rows);
});

test("nextSort toggles direction on the same key and resets on another", () => {
  expect(nextSort(null, "id")).toEqual({ key: "id", dir: "asc" });
  expect(nextSort({ key: "id", dir: "asc" }, "id")).toEqual({ key: "id", dir: "desc" });
  expect(nextSort({ key: "id", dir: "desc" }, "amount")).toEqual({ key: "amount", dir: "asc" });
});

test("paginate slices and clamps the page", () => {
  expect(paginate(rows, 2, 2)).toMatchObject({ page: 2, pages: 2, from: 3, to: 3, total: 3 });
  expect(paginate(rows, 9, 2).page).toBe(2);
  expect(paginate(rows, 0, 2).rows).toHaveLength(2);
  expect(paginate([], 1, 10)).toMatchObject({ page: 1, pages: 1, from: 0, to: 0 });
});

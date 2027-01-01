// Pure list logic for DataTable and the card grid: filter, sort, paginate.
export interface Sort {
  key: string;
  dir: "asc" | "desc";
}

/** Case-insensitive match of every word of the query against the given fields. */
export function filterRows<T>(rows: readonly T[], query: string, keys: readonly (keyof T)[]): T[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...rows];
  return rows.filter((row) => {
    const text = keys
      .map((key) => String(row[key] ?? ""))
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/** Stable sort on one field. Numbers compare as numbers; null and undefined always go last. */
export function sortRows<T>(rows: readonly T[], sort: Sort | null): T[] {
  if (!sort) return [...rows];
  const sign = sort.dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = a[sort.key as keyof T];
    const y = b[sort.key as keyof T];
    if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
    if (typeof x === "number" && typeof y === "number") return (x - y) * sign;
    return collator.compare(String(x), String(y)) * sign;
  });
}

/** Clicking a header: first ascending, then descending, on the same key. */
export function nextSort(current: Sort | null, key: string): Sort {
  return { key, dir: current?.key === key && current.dir === "asc" ? "desc" : "asc" };
}

export function paginate<T>(rows: readonly T[], page: number, size: number) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * size;
  return {
    rows: rows.slice(start, start + size),
    page: current,
    pages,
    from: rows.length ? start + 1 : 0,
    to: Math.min(start + size, rows.length),
    total: rows.length,
  };
}

/** A DataTable column. `hide` drops it when the table's own width runs short. */
export interface Column {
  key: string;
  label: string;
  align?: "end";
  sortable?: boolean;
  hide?: "sm" | "md";
}

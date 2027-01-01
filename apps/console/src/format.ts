import type { Unit } from "./types";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const usdCents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdCompact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
const plain = new Intl.NumberFormat("en-US");
const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const shortDay = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const month = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });
const time = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

export const money = (n: number) => usd.format(n);
export const moneyCents = (n: number) => usdCents.format(n);
export const moneyCompact = (n: number) => usdCompact.format(n);
export const number = (n: number) => plain.format(n);
export const percent = (n: number) => `${n.toFixed(1)}%`;
export const date = (iso: string) => day.format(new Date(iso));
export const dateShort = (iso: string) => shortDay.format(new Date(iso));
export const monthName = (iso: string) => month.format(new Date(iso));
export const dateTime = (iso: string) => time.format(new Date(iso));

export const byUnit = (unit: Unit) =>
  unit === "currency" ? money : unit === "percent" ? percent : number;

/** "Fernhill Logistics" → "FL". */
export const initials = (name: string) =>
  name
    .split(/[\s&]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

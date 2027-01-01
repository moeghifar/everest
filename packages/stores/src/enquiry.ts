import { atom } from "nanostores";

export type Billing = "monthly" | "yearly";

/** What a visitor picked in the pricing island, for the contact form to pick up. */
export interface Enquiry {
  plan: string;
  seats: number;
  billing: Billing;
}

export interface Quote {
  /** Price of one seat for one month, after every discount, in whole currency units. */
  perSeat: number;
  perMonth: number;
  perYear: number;
  /** Saved per year against the monthly list price. */
  saved: number;
}

/** Fraction taken off for team size: 10% from 10 seats, 20% from 25. */
export const volumeDiscount = (seats: number) => (seats >= 25 ? 0.2 : seats >= 10 ? 0.1 : 0);

/** Yearly billing charges ten months for twelve. */
export function quote(listPrice: number, seats: number, billing: Billing): Quote {
  const count = Math.max(1, Math.floor(seats));
  const term = billing === "yearly" ? 10 / 12 : 1;
  const perSeat = Math.round(listPrice * (1 - volumeDiscount(count)) * term);
  const perMonth = perSeat * count;
  return { perSeat, perMonth, perYear: perMonth * 12, saved: (listPrice - perSeat) * count * 12 };
}

export const describeEnquiry = ({ plan, seats, billing }: Enquiry) =>
  `${plan}, ${seats} ${seats === 1 ? "seat" : "seats"}, billed ${billing}`;

export const $enquiry = atom<Enquiry | null>(null);

export const choosePlan = (enquiry: Enquiry) => $enquiry.set(enquiry);
export const clearEnquiry = () => $enquiry.set(null);

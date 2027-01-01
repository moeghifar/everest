// The shapes served from public/api. A real backend would generate these.
export type InvoiceStatus = "paid" | "open" | "overdue" | "draft" | "void" | "refunded";
export type CustomerStatus = "active" | "trialing" | "past_due" | "churned";
export type Plan = "Starter" | "Team" | "Business" | "Enterprise";
export type Unit = "currency" | "percent" | "number";

export interface Invoice {
  id: string;
  customerId: string;
  customer: string;
  email: string;
  plan: Plan;
  status: InvoiceStatus;
  amount: number;
  currency: string;
  issued: string;
  due: string;
  paidAt: string | null;
  method: string;
}

export interface InvoiceLine {
  description: string;
  qty: number;
  unit: number;
}

export interface TimelineEvent {
  at: string;
  kind: string;
  title: string;
  detail: string;
}

export interface Payment {
  at: string;
  amount: number;
  method: string;
  status: "succeeded" | "failed" | "refunded";
  ref: string;
}

export interface InvoiceDetail extends Invoice {
  lines: InvoiceLine[];
  subtotal: number;
  tax: number;
  taxRate: number;
  total: number;
  po: string | null;
  notes: string;
  address: string;
  owner: string;
  seats: number;
  timeline: TimelineEvent[];
  payments: Payment[];
}

export interface Customer {
  id: string;
  name: string;
  domain: string;
  country: string;
  plan: Plan;
  status: CustomerStatus;
  seats: number;
  mrr: number;
  since: string;
  owner: string;
  health: number;
  spark: number[];
}

export interface Kpi {
  id: string;
  label: string;
  value: number;
  unit: Unit;
  delta: number;
  good: "up" | "down";
  hint: string;
  spark?: number[];
}

export interface Slice {
  label: string;
  value: number;
  customers?: number;
}

export interface RevenuePoint {
  date: string;
  value: number;
  previous: number;
}

export interface Activity {
  id: string;
  kind: string;
  text: string;
  ref: string | null;
  at: string;
}

export interface TopCustomer {
  id: string;
  name: string;
  domain: string;
  plan: Plan;
  seats: number;
  mrr: number;
  change: number;
  spark: number[];
}

export type RevenueRange = "30d" | "90d" | "12m";

export interface Overview {
  asOf: string;
  kpis: Kpi[];
  revenue: Record<RevenueRange, RevenuePoint[]>;
  plans: Slice[];
  activity: Activity[];
  topCustomers: TopCustomer[];
}

export interface Analytics {
  asOf: string;
  summary: Kpi[];
  movements: {
    label: string;
    new: number;
    expansion: number;
    contraction: number;
    churn: number;
  }[];
  retention: { label: string; nrr: number; grr: number }[];
  regions: Slice[];
  plans: Slice[];
  failures: Slice[];
  cohorts: { label: string; size: number; retention: number[] }[];
}

export interface Me {
  name: string;
  initials: string;
  email: string;
  role: string;
  workspace: string;
  timezone: string;
  language: string;
  phone: string;
}

export interface Notification {
  id: string;
  kind: string;
  title: string;
  body: string;
  at: string;
  unread: boolean;
  to: string;
}

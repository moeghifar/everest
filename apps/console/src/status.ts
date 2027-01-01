import type { Tone } from "./icons";
import type { CustomerStatus, InvoiceStatus } from "./types";

/** How a status reads and which colour family it takes, for invoices and customers alike. */
export const statusMeta: Record<InvoiceStatus | CustomerStatus, { label: string; tone: Tone }> = {
  paid: { label: "Paid", tone: "success" },
  open: { label: "Open", tone: "info" },
  overdue: { label: "Overdue", tone: "danger" },
  draft: { label: "Draft", tone: "neutral" },
  void: { label: "Void", tone: "neutral" },
  refunded: { label: "Refunded", tone: "warning" },
  active: { label: "Active", tone: "success" },
  trialing: { label: "Trial", tone: "info" },
  past_due: { label: "Past due", tone: "danger" },
  churned: { label: "Churned", tone: "neutral" },
};

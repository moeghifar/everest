// Every icon in the app: one 24×24 stroked path each, drawn by ui/Icon.vue.
export const icons = {
  overview: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z",
  invoice:
    "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8M8 9h2",
  customers:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  analytics: "M3 3v18h18M8 17v-5M13 17V7M18 17v-8",
  settings: "M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16M21 21l-4.3-4.3",
  bell: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41",
  moon: "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9",
  monitor: "M3 4h18v12H3zM8 20h8M12 16v4",
  palette: "M12 2.7 6.3 8.4a8 8 0 1 0 11.4 0z",
  menu: "M4 6h16M4 12h16M4 18h16",
  panel: "M3 4h18v16H3zM9 4v16",
  close: "M18 6 6 18M6 6l12 12",
  "chevron-down": "m6 9 6 6 6-6",
  "chevron-up": "m18 15-6-6-6 6",
  "chevron-right": "m9 18 6-6-6-6",
  "chevron-left": "m15 18-6-6 6-6",
  "trend-up": "M7 17 17 7M8 7h9v9",
  "trend-down": "M7 7l10 10M17 8v9H8",
  plus: "M12 5v14M5 12h14",
  check: "M20 6 9 17l-5-5",
  download: "M12 3v12M7 10l5 5 5-5M5 21h14",
  send: "M22 2 11 13M22 2l-7 20-4-9-9-4z",
  trash: "M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 11v6M14 11v6",
  edit: "M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z",
  alert:
    "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0M12 9v4M12 17h.01",
  card: "M2 5h20v14H2zM2 10h20",
  undo: "M3 7v6h6M3 13a9 9 0 1 0 3-7.7L3 8",
  mail: "M2 4h20v16H2zM22 6l-10 7L2 6",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M12 6v6l4 2",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
  ban: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M4.9 4.9l14.2 14.2",
  inbox:
    "M22 12h-6l-2 3h-4l-2-3H2M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1",
  sort: "m8 9 4-4 4 4M8 15l4 4 4-4",
} as const;

export type IconName = keyof typeof icons;

/** The icon for an event kind in the activity feed, a timeline or a notification. */
export const eventIcon: Record<string, IconName> = {
  created: "invoice",
  sent: "send",
  viewed: "eye",
  paid: "check",
  failed: "alert",
  reminder: "mail",
  refunded: "undo",
  void: "ban",
  upgrade: "trend-up",
  trial: "clock",
  churn: "trend-down",
  export: "download",
};

/** The colour family for the same kinds; anything unlisted stays neutral. */
export const eventTone: Record<string, Tone> = {
  paid: "success",
  upgrade: "success",
  failed: "danger",
  churn: "danger",
  refunded: "warning",
  reminder: "warning",
  trial: "info",
  sent: "info",
};

export type Tone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

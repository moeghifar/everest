// State that crosses views: appearance, the sidebar, the command palette, toasts.
// Appearance uses the same localStorage keys and <html> attributes as apps/site.
import { atom } from "nanostores";

export const themes = ["ridge", "treeline", "glacier"] as const;
export const schemes = ["auto", "light", "dark"] as const;
export type Theme = (typeof themes)[number];
export type Scheme = (typeof schemes)[number];

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

/** Mirrors a choice to <html> and localStorage. `null` clears it: the default applies. */
function persist(key: string, value: string | null) {
  const root = document.documentElement;
  if (value) root.dataset[key] = value;
  else delete root.dataset[key];
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // Storage can be blocked; the choice still holds for this visit.
  }
}

const oneOf = <T extends string>(list: readonly T[], value: string | null, fallback: T) =>
  list.includes(value as T) ? (value as T) : fallback;

export const $theme = atom<Theme>(oneOf(themes, read("theme"), "ridge"));
export const $scheme = atom<Scheme>(oneOf(schemes, read("scheme"), "auto"));
export const $sidebarCollapsed = atom(read("sidebar") === "collapsed");
export const $paletteOpen = atom(false);

export function setTheme(theme: Theme) {
  $theme.set(theme);
  persist("theme", theme);
}

export function setScheme(scheme: Scheme) {
  $scheme.set(scheme);
  persist("scheme", scheme === "auto" ? null : scheme);
}

export function toggleSidebar() {
  $sidebarCollapsed.set(!$sidebarCollapsed.get());
  persist("sidebar", $sidebarCollapsed.get() ? "collapsed" : null);
}

export const openPalette = () => $paletteOpen.set(true);
export const closePalette = () => $paletteOpen.set(false);

export interface Toast {
  id: number;
  message: string;
  tone: "success" | "danger" | "info";
}

export const $toasts = atom<Toast[]>([]);
let lastToast = 0;

export function dismissToast(id: number) {
  $toasts.set($toasts.get().filter((toast) => toast.id !== id));
}

export function toast(message: string, tone: Toast["tone"] = "success") {
  const id = ++lastToast;
  $toasts.set([...$toasts.get(), { id, message, tone }]);
  setTimeout(dismissToast, 5000, id);
}

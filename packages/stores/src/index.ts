import { atom, computed } from "nanostores";

/** Shared across every island, whatever framework renders it. */
export const $count = atom(0);
export const $double = computed($count, (n) => n * 2);

export const increment = () => $count.set($count.get() + 1);
export const reset = () => $count.set(0);

export * from "./enquiry";

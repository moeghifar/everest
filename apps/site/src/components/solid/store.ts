import type { ReadableAtom } from "nanostores";
import { type Accessor, createSignal, type NoFn, onCleanup } from "solid-js";

/** Mirrors a nanostore into a Solid signal. @nanostores/solid still targets Solid 1. */
export function useStore<T>(store: ReadableAtom<T>): Accessor<T> {
  const [value, setValue] = createSignal(store.get() as NoFn<T>);
  onCleanup(store.subscribe((next) => setValue(() => next)));
  return value;
}

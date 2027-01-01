/** @jsxImportSource @solidjs/web */
// Solid island: styled with CSS Modules, state from the shared nanostore mirrored into signals.
import { $count, $double, increment, reset } from "@repo/stores";
import type { ParentProps } from "solid-js";
import styles from "./Counter.module.css";
import { useStore } from "./store";

export default function Counter(props: ParentProps<{ label: string }>) {
  const count = useStore($count);
  const double = useStore($double);
  return (
    <section class={styles.counter}>
      <h3 class={styles.label}>{props.label}</h3>
      <div class={styles.caption}>{props.children}</div>
      <output class={styles.count} aria-live="polite">
        {count()} <span class={styles.double}>×2 = {double()}</span>
      </output>
      <div class={styles.actions}>
        <button type="button" class="button" onClick={increment}>
          Increment
        </button>
        <button type="button" class="button quiet" onClick={reset}>
          Reset
        </button>
      </div>
    </section>
  );
}

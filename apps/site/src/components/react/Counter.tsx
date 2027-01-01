// React island: styled with CSS Modules, state from the shared nanostore via @nanostores/react.

import { useStore } from "@nanostores/react";
import { $count, $double, increment, reset } from "@repo/stores";
import type { ReactNode } from "react";
import styles from "./Counter.module.css";

export default function Counter({ label, children }: { label: string; children?: ReactNode }) {
  const count = useStore($count);
  const double = useStore($double);
  return (
    <section className={styles.counter}>
      <h3 className={styles.label}>{label}</h3>
      <div className={styles.caption}>{children}</div>
      <output className={styles.count} aria-live="polite">
        {count} <span className={styles.double}>×2 = {double}</span>
      </output>
      <div className={styles.actions}>
        <button type="button" className="button" onClick={increment}>
          Increment
        </button>
        <button type="button" className="button quiet" onClick={reset}>
          Reset
        </button>
      </div>
    </section>
  );
}

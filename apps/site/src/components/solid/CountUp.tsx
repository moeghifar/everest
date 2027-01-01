/** @jsxImportSource @solidjs/web */
// Solid island: the figures count up from zero the first time they are seen.
// The server renders the final values, so without JavaScript nothing is missing.
import { createSignal, For, onSettled } from "solid-js";
import styles from "./CountUp.module.css";

interface Stat {
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
  note: string;
}

const format = (value: number) => value.toLocaleString("en-GB");

export default function CountUp(props: { items: Stat[] }) {
  const [progress, setProgress] = createSignal(1);
  let list: HTMLDListElement | undefined;

  onSettled(() => {
    if (!list || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setProgress(0);
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / 1800);
          setProgress(1 - (1 - t) ** 4);
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.3 },
    );
    observer.observe(list);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  });

  return (
    <dl
      class={styles.stats}
      ref={(el) => {
        list = el;
      }}
    >
      <For each={props.items}>
        {(item) => (
          <div class={styles.stat}>
            <dt>{item.label}</dt>
            <dd class={styles.figure}>
              <span aria-hidden="true">
                <span class={styles.unit}>{item.prefix}</span>
                {format(Math.round(item.value * progress()))}
                <span class={styles.unit}>{item.suffix}</span>
              </span>
              <span class="visually-hidden">
                {item.prefix}
                {format(item.value)}
                {item.suffix}
              </span>
            </dd>
            <dd class={styles.note}>{item.note}</dd>
          </div>
        )}
      </For>
    </dl>
  );
}

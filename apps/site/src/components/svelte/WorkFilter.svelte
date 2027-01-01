<!-- Svelte island: filters the case studies by category. The grid re-flows with
     animate:flip; the maps arrive as named slots rendered by Astro. -->
<script lang="ts">
import type { Snippet } from "svelte";
import { flip } from "svelte/animate";
import { cubicOut } from "svelte/easing";
import { scale } from "svelte/transition";

interface Item {
  id: string;
  category: string;
  title: string;
  client: string;
  place: string;
  year: string;
  figure: string;
  outcome: string;
}

// Every prop that is not `items` or `all` is a slot, keyed by item id.
const props: { items: Item[]; all: string } & Record<string, unknown> = $props();

let active = $state<string | null>(null);
// Filter buttons do nothing before hydration, so they start disabled.
let ready = $state(false);
let duration = $state(0);

const categories = $derived([...new Set(props.items.map((item) => item.category))]);
const shown = $derived(
  active ? props.items.filter((item) => item.category === active) : props.items,
);
const count = (category: string) => props.items.filter((item) => item.category === category).length;

$effect(() => {
  ready = true;
});

function pick(category: string | null) {
  duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 480;
  active = category;
}
</script>

<fieldset class="filter">
  <legend class="visually-hidden">Filter work by category</legend>
  <button type="button" aria-pressed={active === null} disabled={!ready} onclick={() => pick(null)}>
    {props.all} <span>{props.items.length}</span>
  </button>
  {#each categories as category (category)}
    <button
      type="button"
      aria-pressed={active === category}
      disabled={!ready}
      onclick={() => pick(category)}
    >
      {category} <span>{count(category)}</span>
    </button>
  {/each}
</fieldset>
<p class="visually-hidden" aria-live="polite">
  {shown.length} of {props.items.length} projects shown
</p>

<ul class="cases">
  {#each shown as item (item.id)}
    {@const art = props[item.id] as Snippet | undefined}
    <li
      animate:flip={{ duration, easing: cubicOut }}
      in:scale={{ duration, start: 0.94, easing: cubicOut }}
    >
      <article>
        <div class="plate">{@render art?.()}</div>
        <p class="meta">
          <span class="category">{item.category}</span>
          <span>{item.place}, {item.year}</span>
        </p>
        <h3>{item.title}</h3>
        <p class="result"><strong>{item.figure}</strong> {item.outcome}</p>
        <p class="client">For {item.client}</p>
      </article>
    </li>
  {/each}
</ul>

<style>
.filter {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-block-end: var(--space-6);
}

button {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  min-block-size: var(--size-control-lg);
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text);
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

button span {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

button:hover {
  border-color: var(--color-text);
}

button[aria-pressed="true"] {
  border-color: var(--color-text);
  background: var(--color-text);
  color: var(--color-bg);
}

button[aria-pressed="true"] span {
  color: inherit;
}

button:disabled {
  cursor: default;
}

.cases {
  display: grid;
  gap: var(--space-7) var(--space-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.cases > li {
  max-inline-size: none;
}

/* A zigzag of wide and narrow, so no two rows line up the same way.
   It holds for any number of cards, which is what a filter needs. */
@container (inline-size > 52rem) {
  .cases {
    grid-template-columns: repeat(12, minmax(0, 1fr));
  }

  .cases > li {
    grid-column: span 5;
  }

  .cases > li:nth-child(4n + 1),
  .cases > li:nth-child(4n + 4) {
    grid-column: span 7;
  }
}

article {
  display: grid;
  gap: var(--space-2);
}

.plate {
  block-size: calc(var(--space-9) * 1.9);
  margin-block-end: var(--space-3);
  overflow: clip;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-bg);
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-4);
  max-inline-size: none;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}

.category {
  color: var(--color-accent);
  font-weight: 650;
}

h3 {
  font-size: var(--text-2xl);
  line-height: 1.05;
}

.result {
  color: var(--color-text-muted);
}

.result strong {
  color: var(--color-text);
  font-weight: 700;
}

.client {
  font-size: var(--text-sm);
  font-weight: 600;
}
</style>

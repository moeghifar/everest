<script setup lang="ts" vapor>
import { useStore } from "@nanostores/vue";
import { computed, nextTick, onScopeDispose, ref, shallowRef, watch } from "vue";
import { useRouter } from "vue-router";
import { getJson } from "@/api";
import { money } from "@/format";
import type { IconName } from "@/icons";
import { statusMeta } from "@/status";
import { $paletteOpen, closePalette, setScheme, setTheme, toggleSidebar } from "@/stores";
import { filterRows } from "@/table";
import type { Customer, Invoice } from "@/types";
import Icon from "@/ui/Icon.vue";

interface Command {
  id: string;
  group: string;
  label: string;
  hint: string;
  icon: IconName;
  run: () => void;
}

const router = useRouter();
const open = useStore($paletteOpen);
const dialog = ref<HTMLDialogElement | null>(null);
const query = ref("");
const active = ref(0);

const go = (to: string) => () => router.push(to);
const fixed: Command[] = [
  {
    id: "p-overview",
    group: "Go to",
    label: "Overview",
    hint: "Revenue, activity",
    icon: "overview",
    run: go("/"),
  },
  {
    id: "p-invoices",
    group: "Go to",
    label: "Invoices",
    hint: "Billing",
    icon: "invoice",
    run: go("/invoices"),
  },
  {
    id: "p-customers",
    group: "Go to",
    label: "Customers",
    hint: "Accounts",
    icon: "customers",
    run: go("/customers"),
  },
  {
    id: "p-analytics",
    group: "Go to",
    label: "Analytics",
    hint: "MRR, retention",
    icon: "analytics",
    run: go("/analytics"),
  },
  {
    id: "p-settings",
    group: "Go to",
    label: "Settings",
    hint: "Profile, appearance",
    icon: "settings",
    run: go("/settings"),
  },
  {
    id: "a-new",
    group: "Actions",
    label: "Create invoice",
    hint: "New draft",
    icon: "plus",
    run: go("/invoices/new"),
  },
  {
    id: "a-sidebar",
    group: "Actions",
    label: "Toggle sidebar",
    hint: "Collapse or expand",
    icon: "panel",
    run: toggleSidebar,
  },
  {
    id: "t-light",
    group: "Appearance",
    label: "Use light scheme",
    hint: "Scheme",
    icon: "sun",
    run: () => setScheme("light"),
  },
  {
    id: "t-dark",
    group: "Appearance",
    label: "Use dark scheme",
    hint: "Scheme",
    icon: "moon",
    run: () => setScheme("dark"),
  },
  {
    id: "t-auto",
    group: "Appearance",
    label: "Match system scheme",
    hint: "Scheme",
    icon: "monitor",
    run: () => setScheme("auto"),
  },
  {
    id: "t-ridge",
    group: "Appearance",
    label: "Ridge theme",
    hint: "Theme",
    icon: "palette",
    run: () => setTheme("ridge"),
  },
  {
    id: "t-treeline",
    group: "Appearance",
    label: "Treeline theme",
    hint: "Theme",
    icon: "palette",
    run: () => setTheme("treeline"),
  },
  {
    id: "t-glacier",
    group: "Appearance",
    label: "Glacier theme",
    hint: "Theme",
    icon: "palette",
    run: () => setTheme("glacier"),
  },
];

// Records are fetched the first time the palette opens. If that fails, pages and actions still work.
const records = shallowRef<Command[]>([]);
let requested = false;
async function loadRecords() {
  if (requested) return;
  requested = true;
  try {
    const [invoices, customers] = await Promise.all([
      getJson<Invoice[]>("invoices"),
      getJson<Customer[]>("customers"),
    ]);
    records.value = [
      ...invoices.map((invoice) => ({
        id: invoice.id,
        group: "Invoices",
        label: `${invoice.id} ${invoice.customer}`,
        hint: `${statusMeta[invoice.status].label}, ${money(invoice.amount)}`,
        icon: "invoice" as const,
        run: go(`/invoices/${invoice.id}`),
      })),
      ...customers.map((customer) => ({
        id: customer.id,
        group: "Customers",
        label: customer.name,
        hint: `${customer.plan} plan`,
        icon: "customers" as const,
        run: go(`/invoices?q=${encodeURIComponent(customer.name)}`),
      })),
    ];
  } catch {
    requested = false;
  }
}

const results = computed(() =>
  query.value.trim()
    ? filterRows([...fixed, ...records.value], query.value, ["label", "hint", "group"]).slice(0, 9)
    : fixed.slice(0, 7),
);

watch(query, () => {
  active.value = 0;
});

watch(open, (isOpen) => {
  if (isOpen) {
    query.value = "";
    loadRecords();
    dialog.value?.showModal();
  } else {
    dialog.value?.close();
  }
});

function run(command: Command | undefined) {
  if (!command) return;
  closePalette();
  command.run();
}

async function onKey(event: KeyboardEvent) {
  const last = results.value.length - 1;
  const next = {
    ArrowDown: active.value >= last ? 0 : active.value + 1,
    ArrowUp: active.value <= 0 ? last : active.value - 1,
  }[event.key];
  if (event.key === "Enter") {
    event.preventDefault();
    run(results.value[active.value]);
  }
  if (next === undefined) return;
  event.preventDefault();
  active.value = next;
  await nextTick();
  dialog.value?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
}

function onShortcut(event: KeyboardEvent) {
  if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey)) return;
  event.preventDefault();
  $paletteOpen.set(!$paletteOpen.get());
}
window.addEventListener("keydown", onShortcut);
onScopeDispose(() => {
  window.removeEventListener("keydown", onShortcut);
  closePalette();
});
</script>

<template>
  <!-- Native <dialog>: Esc, focus trapping, the backdrop, closing on an outside click
       (closedby) and focus return all come from the browser. -->
  <dialog
    ref="dialog"
    class="palette"
    aria-label="Search and commands"
    closedby="any"
    @close="closePalette"
  >
    <div class="box">
      <label class="input">
        <Icon name="search" />
        <span class="visually-hidden">Search pages, invoices, customers and actions</span>
        <input
          v-model="query"
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-results"
          aria-autocomplete="list"
          :aria-activedescendant="results[active] && `palette-${results[active]?.id}`"
          placeholder="Search pages, invoices, customers, actions"
          autocomplete="off"
          spellcheck="false"
          @keydown="onKey"
        >
        <kbd>Esc</kbd>
      </label>
      <div
        v-if="results.length"
        id="palette-results"
        class="results"
        role="listbox"
        aria-label="Results"
      >
        <template v-for="(command, i) in results" :key="command.id">
          <p v-if="command.group !== results[i - 1]?.group" class="group" role="presentation">
            {{ command.group }}
          </p>
          <div
            :id="`palette-${command.id}`"
            class="option"
            role="option"
            tabindex="-1"
            :aria-selected="i === active"
            @pointermove="active = i"
            @click="run(command)"
            @keydown.enter="run(command)"
          >
            <Icon :name="command.icon" />
            <span class="label">{{ command.label }}</span>
            <span class="hint">{{ command.hint }}</span>
          </div>
        </template>
      </div>
      <p v-else id="palette-results" class="none" role="status">
        Nothing matches “{{ query }}”. Try an invoice number, a customer or a page name.
      </p>
      <footer aria-hidden="true">
        <span><kbd>↑</kbd><kbd>↓</kbd> to move</span>
        <span><kbd>Enter</kbd> to open</span>
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.palette {
  inline-size: min(40rem, 100vw - 2 * var(--space-4));
  max-block-size: min(32rem, 100svb - 2 * var(--space-6));
  /* The reset zeroes the margin a dialog centres itself with; this puts it back. */
  margin: min(14vh, var(--space-8)) auto auto;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-lg);
  font-size: var(--text-sm);
  overflow: hidden;
}

.palette[open] {
  display: flex;
  animation: drop var(--duration-normal) var(--ease-out);
}

.palette::backdrop {
  background: var(--color-scrim);
}

.box {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-block-size: 0;
}

.input {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  /* Results pad by space-2 and their options by space-3: the icons share one edge. */
  padding-inline: calc(var(--space-2) + var(--space-3)) var(--space-4);
  border-block-end: 1px solid var(--color-border);
  color: var(--color-text-muted);
}

input {
  flex: 1;
  min-inline-size: 0;
  min-block-size: calc(var(--size-control) + var(--space-4));
  border: 0;
  background: none;
  color: var(--color-text);
  font-size: var(--text-base);
  text-overflow: ellipsis;
}

input:focus-visible {
  outline: none;
}

input::placeholder {
  color: var(--color-text-muted);
}

kbd {
  min-inline-size: var(--space-5);
  padding-inline: var(--space-1);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-family: var(--font-body);
  font-size: var(--text-xs);
  text-align: center;
}

.results {
  flex: 1;
  padding: var(--space-2);
  overflow-y: auto;
}

.group {
  padding: var(--space-2) var(--space-3) var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: 600;
}

.option {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-block-size: var(--size-control);
  padding-inline: var(--space-3);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  cursor: pointer;
}

.option .label {
  flex: 1;
  overflow: hidden;
  color: var(--color-text);
  font-weight: 550;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.option .hint {
  flex: none;
  font-size: var(--text-xs);
}

.option[aria-selected="true"] {
  background: var(--color-accent-soft);
}

.option[aria-selected="true"] :deep(svg) {
  color: var(--color-accent);
}

.none {
  max-inline-size: none;
  padding: var(--space-6) var(--space-5);
  color: var(--color-text-muted);
  text-align: center;
}

footer {
  display: flex;
  gap: var(--space-4);
  padding: var(--space-2) calc(var(--space-2) + var(--space-3));
  border-block-start: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

footer span {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}

@keyframes drop {
  from {
    opacity: 0;
    translate: 0 calc(-1 * var(--space-2));
  }
}
</style>

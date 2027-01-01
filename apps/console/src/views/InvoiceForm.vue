<script setup lang="ts" vapor>
import { computed, onScopeDispose, reactive, ref, watch } from "vue";
import { onBeforeRouteLeave, useRoute, useRouter } from "vue-router";
import { useResource } from "@/api";
import { moneyCents } from "@/format";
import { toast } from "@/stores";
import type { Customer, InvoiceDetail } from "@/types";
import AsyncState from "@/ui/AsyncState.vue";
import Button from "@/ui/Button.vue";
import Card from "@/ui/Card.vue";
import Columns from "@/ui/Columns.vue";
import Field from "@/ui/Field.vue";
import PageHeader from "@/ui/PageHeader.vue";

const route = useRoute();
const router = useRouter();
const editing = computed(() => (typeof route.params.id === "string" ? route.params.id : null));

const { state: customers, reload: reloadCustomers } = useResource<Customer[]>("customers");
// Only an edit has something to load; a new invoice starts from the defaults below.
const { state: existing, reload: reloadExisting } = useResource<InvoiceDetail | null>(() =>
  editing.value ? `invoices/${editing.value}` : null,
);

let lineId = 0;
const newLine = (description = "", qty = 1, unit = 0) => ({ id: ++lineId, description, qty, unit });

const form = reactive({
  customerId: "",
  email: "",
  issued: "2026-12-31",
  due: "2027-01-14",
  po: "",
  taxRate: 0,
  notes: "Net 14. Card on file is charged automatically on the due date.",
  lines: [newLine()],
});

watch(existing, (state) => {
  if (state.status !== "ready" || !state.data) return;
  const { customerId, email, issued, due, po, taxRate, notes, lines } = state.data;
  Object.assign(form, { customerId, email, issued, due, po: po ?? "", taxRate, notes });
  form.lines = lines.map((line) => newLine(line.description, line.qty, line.unit));
});

// Picking a customer fills in where the invoice goes, unless someone already typed an address.
function onCustomer() {
  const list = customers.value.status === "ready" ? customers.value.data : [];
  const customer = list.find((c) => c.id === form.customerId);
  if (customer) form.email = `billing@${customer.domain}`;
}

const subtotal = computed(() =>
  form.lines.reduce((sum, line) => sum + (line.qty || 0) * (line.unit || 0), 0),
);
const tax = computed(() => Math.round(subtotal.value * form.taxRate * 100) / 100);

// A rule the HTML attributes cannot express goes through the constraint API, so the due date
// reports it exactly like a built-in one: same :invalid state, same message slot.
function checkDates(event: Event) {
  const fields = (event.target as HTMLInputElement).form?.elements;
  const issued = fields?.namedItem("issued");
  const due = fields?.namedItem("due");
  if (!(issued instanceof HTMLInputElement) || !(due instanceof HTMLInputElement)) return;
  const early = due.value !== "" && issued.value !== "" && due.value < issued.value;
  due.setCustomValidity(early ? "Due date can't be before the issue date." : "");
}

const dirty = ref(false);

function addLine() {
  form.lines.push(newLine());
  dirty.value = true;
}

function removeLine(index: number) {
  form.lines.splice(index, 1);
  dirty.value = true;
}

const problems = ref(0);
const countProblems = (element: HTMLFormElement) =>
  element.querySelectorAll(":invalid:not(fieldset)").length;

function onInput(event: Event) {
  dirty.value = true;
  // Once the summary is showing, keep it honest as fields are fixed.
  if (problems.value) problems.value = countProblems(event.currentTarget as HTMLFormElement);
}

function save(event: Event) {
  const element = event.currentTarget as HTMLFormElement;
  if (!element.checkValidity()) {
    problems.value = countProblems(element);
    element.querySelector<HTMLElement>(":invalid:not(fieldset)")?.focus();
    return;
  }
  dirty.value = false;
  toast(editing.value ? `${editing.value} saved.` : "Draft invoice saved.");
  router.push(editing.value ? `/invoices/${editing.value}` : "/invoices");
}

// Leaving with unsaved edits: ask first, in a native dialog, and remember where they were going.
const guard = ref<HTMLDialogElement | null>(null);
let destination = "";
onBeforeRouteLeave((to) => {
  if (!dirty.value) return true;
  destination = to.fullPath;
  guard.value?.showModal();
  return false;
});

function discard() {
  dirty.value = false;
  guard.value?.close();
  router.push(destination);
}

function onUnload(event: BeforeUnloadEvent) {
  if (dirty.value) event.preventDefault();
}
window.addEventListener("beforeunload", onUnload);
onScopeDispose(() => window.removeEventListener("beforeunload", onUnload));
</script>

<template>
  <PageHeader
    :title="editing ? `Edit ${editing}` : 'New invoice'"
    :description="
      editing
        ? 'Changes apply to the draft and to the PDF your customer sees.'
        : 'Saved as a draft. Nothing is sent until you send it.'
    "
  />

  <AsyncState :state="customers" what="customers" @retry="reloadCustomers">
    <AsyncState
      :state="editing ? existing : { status: 'ready', data: null }"
      :what="`invoice ${editing}`"
      @retry="reloadExisting"
    >
      <form novalidate @submit.prevent="save" @input="onInput">
        <p v-if="problems" class="problems" role="alert">
          {{ problems }} {{ problems === 1 ? "field needs" : "fields need" }} attention before this
          can be saved.
        </p>
        <Columns align="start">
          <div class="main">
            <Card title="Bill to">
              <div class="pair">
                <Field v-slot="f" label="Customer">
                  <select
                    :id="f.id"
                    v-model="form.customerId"
                    :aria-describedby="f.describedby"
                    :aria-invalid="f.invalid"
                    name="customer"
                    required
                    @change="onCustomer"
                  >
                    <option value="" disabled>Choose a customer</option>
                    <option
                      v-for="c in customers.status === 'ready' ? customers.data : []"
                      :key="c.id"
                      :value="c.id"
                    >
                      {{ c.name }}
                    </option>
                  </select>
                </Field>
                <Field
                  v-slot="f"
                  label="Billing email"
                  hint="The invoice and receipts are sent here."
                >
                  <input
                    :id="f.id"
                    v-model="form.email"
                    :aria-describedby="f.describedby"
                    :aria-invalid="f.invalid"
                    type="email"
                    name="email"
                    required
                    autocomplete="off"
                  >
                </Field>
              </div>
            </Card>

            <Card title="Terms">
              <div class="pair three">
                <Field v-slot="f" label="Issue date">
                  <input
                    :id="f.id"
                    v-model="form.issued"
                    @input="checkDates"
                    :aria-describedby="f.describedby"
                    :aria-invalid="f.invalid"
                    type="date"
                    name="issued"
                    required
                  >
                </Field>
                <Field v-slot="f" label="Due date">
                  <input
                    :id="f.id"
                    v-model="form.due"
                    @input="checkDates"
                    :aria-describedby="f.describedby"
                    :aria-invalid="f.invalid"
                    type="date"
                    name="due"
                    required
                  >
                </Field>
                <Field v-slot="f" label="Purchase order" optional hint="Format: PO-12345">
                  <input
                    :id="f.id"
                    v-model="form.po"
                    :aria-describedby="f.describedby"
                    :aria-invalid="f.invalid"
                    name="po"
                    pattern="PO-[0-9]{5}"
                    placeholder="PO-12345"
                    autocomplete="off"
                  >
                </Field>
              </div>
            </Card>

            <Card title="Line items">
              <fieldset class="lines">
                <legend class="visually-hidden">Line items</legend>
                <div v-for="(line, i) in form.lines" :key="line.id" class="line">
                  <Field v-slot="f" label="Description" :hide-label="i > 0">
                    <input
                      :id="f.id"
                      v-model="line.description"
                      :aria-describedby="f.describedby"
                      :aria-invalid="f.invalid"
                      required
                      maxlength="80"
                      placeholder="Business plan, 40 seats"
                    >
                  </Field>
                  <Field v-slot="f" label="Quantity" :hide-label="i > 0">
                    <input
                      :id="f.id"
                      v-model.number="line.qty"
                      :aria-describedby="f.describedby"
                      :aria-invalid="f.invalid"
                      type="number"
                      required
                      min="1"
                      step="1"
                      inputmode="numeric"
                    >
                  </Field>
                  <Field v-slot="f" label="Unit price" :hide-label="i > 0">
                    <input
                      :id="f.id"
                      v-model.number="line.unit"
                      :aria-describedby="f.describedby"
                      :aria-invalid="f.invalid"
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      inputmode="decimal"
                    >
                  </Field>
                  <output class="amount" :class="{ first: i === 0 }">{{
                    moneyCents((line.qty || 0) * (line.unit || 0))
                  }}</output>
                  <Button
                    class="remove"
                    :class="{ first: i === 0 }"
                    variant="ghost"
                    icon="trash"
                    :label="`Remove line ${i + 1}`"
                    :disabled="form.lines.length === 1"
                    @click="removeLine(i)"
                  />
                </div>
              </fieldset>
              <Button icon="plus" size="sm" @click="addLine">Add line</Button>
            </Card>

            <Card title="Note to customer">
              <Field
                v-slot="f"
                label="Note"
                hide-label
                hint="Shown at the bottom of the invoice. 500 characters at most."
              >
                <textarea
                  :id="f.id"
                  v-model="form.notes"
                  :aria-describedby="f.describedby"
                  name="notes"
                  rows="3"
                  maxlength="500"
                />
              </Field>
            </Card>
          </div>

          <div class="side">
            <Card title="Summary">
              <dl class="totals">
                <div>
                  <dt>Subtotal</dt>
                  <dd>{{ moneyCents(subtotal) }}</dd>
                </div>
                <div>
                  <dt><label for="tax-rate">Tax</label></dt>
                  <dd>
                    <select id="tax-rate" v-model.number="form.taxRate" class="rate">
                      <option :value="0">None</option>
                      <option :value="0.2">VAT 20%</option>
                    </select>
                    {{ moneyCents(tax) }}
                  </dd>
                </div>
                <div class="grand">
                  <dt>Total</dt>
                  <dd>{{ moneyCents(subtotal + tax) }}</dd>
                </div>
              </dl>
              <template #footer>
                <div class="actions">
                  <Button type="submit" variant="primary">{{
                    editing ? "Save changes" : "Save draft"
                  }}</Button>
                  <Button variant="ghost" :to="editing ? `/invoices/${editing}` : '/invoices'"
                    >Cancel</Button
                  >
                </div>
              </template>
            </Card>
          </div>
        </Columns>
      </form>
    </AsyncState>
  </AsyncState>

  <dialog ref="guard" class="guard" aria-labelledby="guard-title">
    <h2 id="guard-title">Discard unsaved changes?</h2>
    <p>This invoice has edits that haven't been saved. Leaving now loses them.</p>
    <div class="actions">
      <Button autofocus @click="guard?.close()">Keep editing</Button>
      <Button variant="danger" @click="discard">Discard changes</Button>
    </div>
  </dialog>
</template>

<style scoped>
.main,
.side {
  display: grid;
  align-content: start;
  gap: var(--space-5);
}

.side {
  position: sticky;
  inset-block-start: calc(var(--size-topbar) + var(--space-5));
}

.problems {
  max-inline-size: none;
  margin-block-end: var(--space-5);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-danger);
  border-radius: var(--radius-md);
  background: var(--color-danger-soft);
  color: var(--color-danger);
  font-weight: 600;
}

.pair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr));
  gap: var(--space-4);
}

.pair.three {
  grid-template-columns: repeat(auto-fit, minmax(min(10rem, 100%), 1fr));
}

.lines {
  display: grid;
  gap: var(--space-3);
  margin-block-end: var(--space-4);
  container-type: inline-size;
}

.line {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6rem 8rem 7rem auto;
  align-items: start;
  gap: var(--space-3);
}

.amount {
  display: flex;
  align-items: center;
  justify-content: end;
  min-block-size: var(--size-control);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

/* The first row carries the visible labels, so its loose cells drop down to the inputs. */
:is(.amount, .remove).first {
  margin-block-start: calc(var(--text-sm) * var(--leading) + var(--space-1));
}

@container (inline-size < 36rem) {
  .line {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
    padding-block-end: var(--space-3);
    border-block-end: 1px solid var(--color-border);
  }

  .line > :first-child {
    grid-column: 1 / -1;
  }

  .amount {
    grid-column: 1 / 3;
    grid-row: 3;
    justify-content: start;
  }

  .remove {
    grid-row: 3;
  }

  :is(.amount, .remove).first {
    margin-block-start: 0;
  }
}

.totals {
  display: grid;
  gap: var(--space-3);
}

.totals div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.totals dt {
  color: var(--color-text-muted);
}

.totals dd {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  font-variant-numeric: tabular-nums;
}

.totals .grand {
  padding-block-start: var(--space-3);
  border-block-start: 1px solid var(--color-border);
  font-size: var(--text-lg);
  font-weight: 700;
}

.totals .grand dt {
  color: var(--color-text);
}

.rate {
  min-block-size: var(--size-control-sm);
  padding-inline: var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  font-size: var(--text-xs);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.guard {
  inline-size: min(26rem, 100vw - 2 * var(--space-4));
  margin: auto;
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-lg);
  font-size: var(--text-sm);
}

.guard::backdrop {
  background: var(--color-scrim);
}

.guard h2 {
  font-family: var(--font-body);
  font-size: var(--text-lg);
  font-weight: 650;
  font-stretch: normal;
  letter-spacing: 0;
}

.guard p {
  margin-block: var(--space-2) var(--space-5);
  color: var(--color-text-muted);
}

.guard .actions {
  justify-content: end;
}
</style>

<!-- Vue island (Vapor): billing toggle and a team-size estimator over the plans.
     Choosing a plan writes the shared $enquiry store, which the React contact form reads. -->
<script setup lang="ts" vapor>
import { type Billing, choosePlan, quote } from "@repo/stores";
import { computed, ref } from "vue";

interface Plan {
  name: string;
  price?: number;
  pitch: string;
  features: string[];
  featured?: boolean;
}

const props = defineProps<{ plans: Plan[]; maxSeats: number; currency: string }>();

const billing = ref<Billing>("yearly");
const seats = ref(6);

const format = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: props.currency,
  maximumFractionDigits: 0,
});
const money = (value: number) => format.format(value);

const people = computed(() => `${seats.value} ${seats.value === 1 ? "seat" : "seats"}`);

// Everything a card prints, worked out here so the template stays markup.
const cards = computed(() =>
  props.plans.map((plan) => {
    if (!plan.price) {
      return {
        plan,
        price: "Custom",
        unit: "quoted per portfolio",
        total: "Priced on sites, sensors and response time, not seats.",
      };
    }
    const q = quote(plan.price, seats.value, billing.value);
    const billed = billing.value === "yearly" ? `, billed ${money(q.perYear)} a year` : "";
    const saved = q.saved > 0 ? ` You save ${money(q.saved)} a year.` : "";
    return {
      plan,
      price: money(q.perSeat),
      unit: "per seat, per month",
      total: `${people.value}: ${money(q.perMonth)} a month${billed}.${saved}`,
    };
  }),
);

const choose = (plan: Plan) =>
  choosePlan({ plan: plan.name, seats: seats.value, billing: billing.value });
</script>

<template>
  <div class="pricing">
    <form class="controls" @submit.prevent>
      <fieldset>
        <legend>Billing</legend>
        <div class="segmented">
          <label
            ><input v-model="billing" type="radio" name="billing" value="monthly">Monthly</label
          >
          <label
            ><input v-model="billing" type="radio" name="billing" value="yearly">Yearly, two months
            free</label
          >
        </div>
      </fieldset>
      <div class="seats">
        <label for="seats">People who need the model</label>
        <input id="seats" v-model.number="seats" type="range" min="1" :max="maxSeats">
        <output for="seats">{{ people }}</output>
      </div>
    </form>

    <ul class="plans">
      <li
        v-for="{ plan, price, unit, total } in cards"
        :key="plan.name"
        :class="{ 'l-invert': plan.featured, featured: plan.featured }"
      >
        <p v-if="plan.featured" class="flag">Most teams choose this</p>
        <h3>{{ plan.name }}</h3>
        <p class="pitch">{{ plan.pitch }}</p>
        <p class="price">
          <strong>{{ price }}</strong>
          <span>{{ unit }}</span>
        </p>
        <p class="total" aria-live="polite">{{ total }}</p>
        <ul class="features">
          <li v-for="feature in plan.features" :key="feature">{{ feature }}</li>
        </ul>
        <a class="button" :class="{ quiet: !plan.featured }" href="#contact" @click="choose(plan)">
          {{ plan.price ? `Choose ${plan.name}` : "Talk to a surveyor" }}
        </a>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.pricing {
  container-type: inline-size;
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-5) var(--space-8);
  align-items: end;
  margin-block-end: var(--space-7);
}

fieldset {
  display: grid;
  gap: var(--space-2);
}

legend,
.seats label {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}

legend {
  margin-block-end: var(--space-2);
}

.segmented label {
  display: flex;
  align-items: center;
  min-block-size: var(--size-control-lg);
  padding-inline: var(--space-4);
  font-weight: 600;
}

.seats {
  display: grid;
  flex: 1 1 18rem;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space-2) var(--space-4);
  align-items: center;
  max-inline-size: 32rem;
}

.seats label {
  grid-column: 1 / -1;
}

.seats input {
  inline-size: 100%;
  min-block-size: var(--size-control-lg);
  cursor: pointer;
}

output {
  min-inline-size: 8ch;
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: var(--display-weight);
  font-stretch: var(--display-stretch);
  font-variant-numeric: tabular-nums;
  letter-spacing: var(--display-tracking);
  text-align: end;
}

.plans {
  display: grid;
  gap: var(--space-5);
  margin: 0;
  padding: 0;
  list-style: none;
}

.plans > li {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  max-inline-size: none;
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

/* The recommended plan is printed in the opposite scheme and stands proud of the row. */
.plans > .featured {
  border-color: var(--color-bg);
  background: var(--color-bg);
  box-shadow: var(--shadow-md);
}

@container (inline-size > 58rem) {
  .plans {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr) minmax(0, 1fr);
    gap: 0;
  }

  .plans > li {
    padding: var(--space-7) var(--space-6);
  }

  .plans > li:first-child {
    border-inline-end: 0;
    border-start-end-radius: 0;
    border-end-end-radius: 0;
  }

  .plans > li:last-child {
    border-inline-start: 0;
    border-start-start-radius: 0;
    border-end-start-radius: 0;
  }

  /* All three share one content box, so headings, prices and buttons line up;
     the featured card only grows outwards, and its flag sits in the extra room. */
  .plans > .featured {
    position: relative;
    margin-block: calc(-1 * var(--space-6));
    padding-block: calc(var(--space-7) + var(--space-6));
  }

  .flag {
    position: absolute;
    inset-block-start: var(--space-5);
  }
}

.flag {
  align-self: start;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-accent);
  color: var(--color-accent-text);
  font-size: var(--text-sm);
  font-weight: 650;
}

h3 {
  font-size: var(--text-3xl);
  line-height: 1;
}

.pitch {
  color: var(--color-text-muted);
}

.price {
  display: grid;
  gap: var(--space-2);
  margin-block-start: var(--space-4);
}

.price strong {
  font-family: var(--font-display);
  font-size: calc(var(--text-4xl) * 0.8);
  font-weight: var(--display-weight);
  font-stretch: var(--display-stretch);
  font-variant-numeric: tabular-nums;
  letter-spacing: var(--display-tracking);
  line-height: 0.9;
}

.price span,
.total {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}

.total {
  min-block-size: calc(3em * var(--leading));
}

.features {
  display: grid;
  gap: var(--space-2);
  margin-block: var(--space-3) var(--space-5);
  padding: var(--space-4) 0 0;
  border-block-start: 1px solid var(--color-border);
  list-style: none;
}

.features li {
  padding-inline-start: var(--space-5);
  background:
    linear-gradient(var(--color-accent), var(--color-accent)) 0 0.72em / var(--space-3) 2px
    no-repeat;
}

.button {
  justify-content: center;
  margin-block-start: auto;
}
</style>

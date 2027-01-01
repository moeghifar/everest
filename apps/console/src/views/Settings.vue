<script setup lang="ts" vapor>
import { useStore } from "@nanostores/vue";
import { computed, reactive, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useResource } from "@/api";
import { $sidebarCollapsed, toast, toggleSidebar } from "@/stores";
import type { Me } from "@/types";
import AsyncState from "@/ui/AsyncState.vue";
import Avatar from "@/ui/Avatar.vue";
import Button from "@/ui/Button.vue";
import Card from "@/ui/Card.vue";
import Field from "@/ui/Field.vue";
import PageHeader from "@/ui/PageHeader.vue";
import Tabs from "@/ui/Tabs.vue";
import ThemePicker from "@/ui/ThemePicker.vue";

const { state, reload } = useResource<Me>("me");
const route = useRoute();
const router = useRouter();
const collapsed = useStore($sidebarCollapsed);

// The open tab lives in the URL, so it can be linked to and survives a reload.
const tabs = [
  { value: "profile", label: "Profile" },
  { value: "appearance", label: "Appearance" },
  { value: "notifications", label: "Notifications" },
] as const;
type Tab = (typeof tabs)[number]["value"];
const tab = computed<Tab>({
  get: () => tabs.find((t) => t.value === route.query.tab)?.value ?? "profile",
  set: (value) => router.replace({ query: { tab: value } }),
});

// The form edits a copy; Reset puts the saved values back.
const profile = reactive({ name: "", role: "", email: "", phone: "", timezone: "", language: "" });
function resetProfile() {
  if (state.value.status === "ready") Object.assign(profile, state.value.data);
}
watch(state, resetProfile, { immediate: true });

function saveProfile(event: Event) {
  const form = event.currentTarget as HTMLFormElement;
  if (!form.checkValidity()) {
    form.querySelector<HTMLElement>(":invalid")?.focus();
    return;
  }
  toast("Profile saved.");
}

const alerts = reactive([
  {
    id: "failed",
    label: "Payment failed",
    about: "A charge is declined or a retry runs out.",
    email: true,
    app: true,
  },
  {
    id: "paid",
    label: "Invoice paid",
    about: "A customer settles an invoice over $5,000.",
    email: false,
    app: true,
  },
  {
    id: "trial",
    label: "Trial ending",
    about: "Three days before a trial ends without a card on file.",
    email: true,
    app: true,
  },
  {
    id: "dispute",
    label: "Dispute opened",
    about: "A customer's bank questions a charge.",
    email: true,
    app: true,
  },
  {
    id: "digest",
    label: "Weekly summary",
    about: "Revenue, churn and open invoices, every Monday.",
    email: true,
    app: false,
  },
]);
</script>

<template>
  <PageHeader
    title="Settings"
    description="Your profile, how everest looks, and what it tells you about."
  />

  <Tabs v-model="tab" label="Settings sections" :tabs="tabs">
    <AsyncState
      v-if="tab === 'profile'"
      v-slot="{ data }"
      :state="state"
      what="your profile"
      @retry="reload"
    >
      <Card title="Profile" description="Shown to teammates and on invoices you send.">
        <form class="form" novalidate @submit.prevent="saveProfile" @reset.prevent="resetProfile">
          <p class="identity">
            <Avatar :name="data.name" />
            <span>
              <b>{{ data.name }}</b>
              <small>{{ data.role }} at {{ data.workspace }}</small>
            </span>
          </p>
          <div class="pair">
            <Field v-slot="f" label="Full name">
              <input
                :id="f.id"
                :aria-describedby="f.describedby"
                :aria-invalid="f.invalid"
                name="name"
                v-model="profile.name"
                required
                autocomplete="name"
              >
            </Field>
            <Field v-slot="f" label="Job title" optional>
              <input
                :id="f.id"
                name="role"
                v-model="profile.role"
                autocomplete="organization-title"
              >
            </Field>
          </div>
          <div class="pair">
            <Field v-slot="f" label="Work email" hint="Sign-in and billing alerts go here.">
              <input
                :id="f.id"
                :aria-describedby="f.describedby"
                :aria-invalid="f.invalid"
                type="email"
                name="email"
                v-model="profile.email"
                required
                autocomplete="email"
              >
            </Field>
            <Field v-slot="f" label="Phone" optional hint="Include the country code, such as +47.">
              <input
                :id="f.id"
                :aria-describedby="f.describedby"
                :aria-invalid="f.invalid"
                type="tel"
                name="phone"
                v-model="profile.phone"
                pattern="\+[0-9 ]{7,18}"
                autocomplete="tel"
              >
            </Field>
          </div>
          <div class="pair">
            <Field v-slot="f" label="Time zone">
              <select :id="f.id" name="timezone" v-model="profile.timezone">
                <option>Europe/Oslo</option>
                <option>Europe/London</option>
                <option>America/New_York</option>
                <option>America/Los_Angeles</option>
                <option>Asia/Singapore</option>
              </select>
            </Field>
            <Field v-slot="f" label="Language">
              <select :id="f.id" name="language" v-model="profile.language">
                <option value="en-GB">English (United Kingdom)</option>
                <option value="en-US">English (United States)</option>
                <option value="nb-NO">Norsk bokmål</option>
                <option value="de-DE">Deutsch</option>
              </select>
            </Field>
          </div>
          <div class="actions">
            <Button type="submit" variant="primary">Save profile</Button>
            <Button type="reset" variant="ghost">Reset</Button>
          </div>
        </form>
      </Card>
    </AsyncState>

    <template v-else-if="tab === 'appearance'">
      <Card
        title="Theme and colour scheme"
        description="Applies to this browser. Saved as soon as you choose."
      >
        <div class="narrow"><ThemePicker /></div>
      </Card>
      <Card title="Layout">
        <label class="switch-row">
          <span>
            <b>Compact sidebar</b>
            <small>Show icons only and give tables and charts more room.</small>
          </span>
          <input type="checkbox" class="switch" :checked="collapsed" @change="toggleSidebar">
        </label>
      </Card>
    </template>

    <Card
      v-else
      title="Notifications"
      description="Choose what reaches your inbox and what stays in the app."
      flush
    >
      <table class="alerts">
        <thead>
          <tr>
            <th scope="col">Event</th>
            <th scope="col">Email</th>
            <th scope="col">In app</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="alert in alerts" :key="alert.id">
            <th scope="row">
              <b>{{ alert.label }}</b>
              <small>{{ alert.about }}</small>
            </th>
            <td>
              <input
                v-model="alert.email"
                type="checkbox"
                class="switch"
                :aria-label="`${alert.label} by email`"
              >
            </td>
            <td>
              <input
                v-model="alert.app"
                type="checkbox"
                class="switch"
                :aria-label="`${alert.label} in the app`"
              >
            </td>
          </tr>
        </tbody>
      </table>
      <template #footer>
        <Button variant="primary" @click="toast('Notification settings saved.')"
          >Save notifications</Button
        >
      </template>
    </Card>
  </Tabs>
</template>

<style scoped>
.form {
  display: grid;
  gap: var(--space-4);
  max-inline-size: 44rem;
}

.identity {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  max-inline-size: none;
  padding-block-end: var(--space-4);
  border-block-end: 1px solid var(--color-border);
}

.identity span,
.switch-row span {
  display: grid;
}

small {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: 400;
}

.pair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(15rem, 100%), 1fr));
  gap: var(--space-4);
}

.actions {
  display: flex;
  gap: var(--space-2);
  margin-block-start: var(--space-2);
}

.narrow {
  max-inline-size: 34rem;
}

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  cursor: pointer;
}

/* A checkbox drawn as a switch: the track is the box, the thumb its ::before. */
input[class="switch"] {
  position: relative;
  flex: none;
  inline-size: calc(var(--space-5) + var(--space-4));
  block-size: var(--space-5);
  border: 1px solid color-mix(in oklch, var(--color-text-muted) 60%, var(--color-border));
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
  appearance: none;
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-out);
}

input[class="switch"]::before {
  content: "";
  position: absolute;
  inset-block: 2px;
  inset-inline-start: 2px;
  aspect-ratio: 1;
  border-radius: var(--radius-full);
  background: var(--color-text-muted);
  transition: translate var(--duration-fast) var(--ease-out);
}

input[class="switch"]:checked {
  border-color: var(--color-accent);
  background: var(--color-accent);
}

input[class="switch"]:checked::before {
  background: var(--color-accent-text);
  translate: var(--space-4) 0;
}

.alerts {
  inline-size: 100%;
  border-collapse: collapse;
}

.alerts :is(th, td) {
  padding: var(--space-3) var(--space-5);
  border-block-end: 1px solid var(--color-border);
  text-align: start;
  vertical-align: middle;
}

.alerts thead th {
  padding-block: var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: 600;
}

.alerts tbody th {
  font-weight: 400;
}

.alerts tbody b {
  display: block;
  font-weight: 600;
}

.alerts :is(td, th:not(:first-child)) {
  inline-size: 0;
  padding-inline-start: 0;
  white-space: nowrap;
}

.alerts tbody tr:last-child :is(th, td) {
  border-block-end: 0;
}
</style>

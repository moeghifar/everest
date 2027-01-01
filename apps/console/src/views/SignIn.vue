<script setup lang="ts" vapor>
import { useRouter } from "vue-router";
import Sparkline from "@/charts/Sparkline.vue";
import { toast } from "@/stores";
import Button from "@/ui/Button.vue";
import Field from "@/ui/Field.vue";
import Logo from "@/ui/Logo.vue";

const router = useRouter();

// There is no backend: a well-formed email and password is all the demo asks for.
function signIn(event: Event) {
  const form = event.currentTarget as HTMLFormElement;
  if (!form.checkValidity()) {
    form.querySelector<HTMLElement>(":invalid")?.focus();
    return;
  }
  toast("Signed in to Halden Labs.");
  router.push("/");
}
</script>

<template>
  <div class="page">
    <main>
      <Logo />
      <div class="intro">
        <h1>Sign in to everest</h1>
        <p>Billing operations for Halden Labs.</p>
      </div>
      <form novalidate @submit.prevent="signIn">
        <Field v-slot="f" label="Work email">
          <input
            :id="f.id"
            :aria-describedby="f.describedby"
            :aria-invalid="f.invalid"
            type="email"
            name="email"
            value="maren.solvik@haldenlabs.com"
            required
            autocomplete="username"
          >
        </Field>
        <Field v-slot="f" label="Password" hint="At least 8 characters.">
          <input
            :id="f.id"
            :aria-describedby="f.describedby"
            :aria-invalid="f.invalid"
            type="password"
            name="password"
            required
            minlength="8"
            autocomplete="current-password"
          >
        </Field>
        <div class="row">
          <label class="remember"
            ><input type="checkbox" name="remember" checked> Keep me signed in</label
          >
          <a href="mailto:support@everest.example">Forgot password?</a>
        </div>
        <Button type="submit" variant="primary">Sign in</Button>
      </form>
      <p class="demo">
        This is a demo workspace. Any valid email and an 8-character password will do.
      </p>
    </main>

    <aside>
      <figure>
        <blockquote>
          We closed December three days early. Nobody chased a spreadsheet to find out which
          invoices were still open.
        </blockquote>
        <figcaption>Idris Okafor, finance lead at Halden Labs</figcaption>
      </figure>
      <div class="glimpse">
        <p>Collected this month</p>
        <b>$76,163</b>
        <Sparkline
          class="line"
          label="Collected revenue, last 14 days"
          :values="[41, 44, 43, 48, 52, 51, 55, 58, 57, 62, 66, 65, 71, 76]"
        />
      </div>
    </aside>
  </div>
</template>

<style scoped>
.page {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  min-block-size: 100svb;
  font-size: var(--text-sm);
}

main {
  display: grid;
  align-content: center;
  gap: var(--space-5);
  inline-size: min(100%, 24rem + 2 * var(--space-5));
  margin-inline: auto;
  padding: var(--space-6) var(--space-5);
}

h1 {
  font-size: var(--text-2xl);
  line-height: 1.1;
}

.intro p,
.demo {
  color: var(--color-text-muted);
}

.intro p {
  margin-block-start: var(--space-1);
}

form {
  display: grid;
  gap: var(--space-4);
}

.row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--space-2);
}

.remember {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  cursor: pointer;
}

.demo {
  padding-block-start: var(--space-4);
  border-block-start: 1px solid var(--color-border);
  font-size: var(--text-xs);
}

aside {
  display: grid;
  align-content: center;
  gap: var(--space-6);
  padding: var(--space-7);
  border-inline-start: 1px solid var(--color-border);
  background: var(--color-surface);
}

blockquote {
  max-inline-size: 22ch;
  font-family: var(--font-display);
  font-size: var(--text-3xl);
  font-weight: var(--display-weight);
  font-stretch: var(--display-stretch);
  letter-spacing: var(--display-tracking);
  line-height: 1.08;
  text-wrap: balance;
}

figcaption {
  margin-block-start: var(--space-4);
  color: var(--color-text-muted);
}

.glimpse {
  display: grid;
  gap: var(--space-1);
  inline-size: min(100%, 22rem);
  padding: var(--space-4) var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-bg);
}

.glimpse p {
  color: var(--color-text-muted);
}

.glimpse b {
  font-family: var(--font-display);
  font-size: var(--text-2xl);
  font-weight: var(--display-weight);
  font-stretch: var(--display-stretch);
  font-variant-numeric: tabular-nums lining-nums;
  letter-spacing: var(--display-tracking);
  line-height: 1.1;
}

.line {
  inline-size: 100%;
  block-size: var(--space-7);
  margin-block-start: var(--space-2);
}

@media (width < 60rem) {
  .page {
    grid-template-columns: minmax(0, 1fr);
  }

  aside {
    display: none;
  }
}
</style>

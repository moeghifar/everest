<script setup lang="ts" vapor>
import { useStore } from "@nanostores/vue";
import { $scheme, $theme, setScheme, setTheme, type Theme, themes } from "@/stores";
import Segmented from "@/ui/Segmented.vue";

const theme = useStore($theme);
const scheme = useStore($scheme);

const about: Record<Theme, string> = {
  ridge: "Condensed grotesque, crisp corners",
  treeline: "Serif, roomy, soft corners",
  glacier: "Monospace figures, dense, square",
};

const schemeOptions = [
  { value: "auto", label: "Auto", icon: "monitor" },
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
] as const;
</script>

<template>
  <div class="picker">
    <fieldset class="themes">
      <legend>Theme</legend>
      <!-- Each swatch carries its own data-theme, so it previews that theme's real tokens. -->
      <label v-for="name in themes" :key="name">
        <input
          type="radio"
          name="theme"
          :value="name"
          :checked="name === theme"
          @change="setTheme(name)"
        >
        <span class="swatch" :data-theme="name" aria-hidden="true">
          <span class="type">Aa</span>
          <span class="bars"><i /><i /><i /></span>
        </span>
        <span class="name">{{ name }}</span>
        <span class="about">{{ about[name] }}</span>
      </label>
    </fieldset>
    <div class="scheme">
      <span class="legend" aria-hidden="true">Colour scheme</span>
      <Segmented
        label="Colour scheme"
        :options="schemeOptions"
        :model-value="scheme"
        @update:model-value="setScheme"
      />
    </div>
  </div>
</template>

<style scoped>
.picker {
  display: grid;
  gap: var(--space-4);
  container-type: inline-size;
}

.scheme {
  display: grid;
  justify-items: start;
}

legend,
.legend {
  margin-block-end: var(--space-2);
  padding: 0;
  font-size: var(--text-sm);
  font-weight: 600;
}

.themes {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
}

label {
  position: relative;
  display: grid;
  align-content: start;
  gap: calc(var(--space-1) / 2);
  /* Resolved here, outside the swatch: inside it the previewed theme's density would apply. */
  --swatch-size: calc(var(--size-control) * 2.75);
  --swatch-gap: var(--space-2);
  cursor: pointer;
}

input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.swatch {
  display: flex;
  align-items: end;
  justify-content: space-between;
  block-size: var(--swatch-size);
  margin-block-end: var(--swatch-gap);
  overflow: hidden;
  padding: var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
}

label:has(:checked) .swatch {
  outline: 2px solid var(--color-accent);
  outline-offset: 1px;
}

label:has(:focus-visible) .swatch {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.type {
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: var(--display-weight);
  font-stretch: var(--display-stretch);
  line-height: 1;
}

.bars {
  display: flex;
  align-items: end;
  gap: calc(var(--space-1) / 2);
  block-size: 100%;
}

.bars i {
  inline-size: var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--chart-1);
}

.bars i:nth-child(1) {
  block-size: 45%;
  background: var(--chart-3);
}

.bars i:nth-child(2) {
  block-size: 70%;
  background: var(--chart-2);
}

.bars i:nth-child(3) {
  block-size: 100%;
}

.name {
  font-size: var(--text-sm);
  font-weight: 600;
  text-transform: capitalize;
}

.about {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  line-height: 1.35;
}

@container (inline-size < 20rem) {
  .about {
    display: none;
  }
}
</style>

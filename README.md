# everest

A frontend starter you copy, rename and trim. One pnpm workspace holds:

- a **content site** (Astro) that hydrates islands written in Vue, React, Solid and Svelte;
- an **app dashboard** (Vite + Vue Vapor single-page app);
- a **landing page** built from the same parts;
- **one token system** (native CSS) and **one set of stores** (nanostores) shared by all of it.

Keep what you need, delete the rest: [Recipes](#recipes) says how.

> **Contributors and AI agents:** the working rules are in [`AGENTS.md`](AGENTS.md): what is
> enforced, how to verify, how to commit. This file explains how the project is built.

> **Pre-release parts.** Vapor mode needs Vue 3.6, which is a release candidate, pinned exactly
> to `3.6.0-rc.21`. The console imports `RouterLink` and `RouterView` from
> `vue-router/experimental/vapor`, which may change. See [Falling back from Vapor](#falling-back-from-vapor).

- [Quick start](#quick-start)
- [Structure](#structure)
- [Scripts](#scripts)
- [The three demos](#the-three-demos)
- [Styling: `packages/style`](#styling-packagesstyle)
- [Shared state: `packages/stores`](#shared-state-packagesstores)
- [The site: `apps/site`](#the-site-appssite)
- [The console: `apps/console`](#the-console-appsconsole)
- [Dependency direction](#dependency-direction)
- [Quality gates](#quality-gates)
- [Recipes](#recipes)
- [Deployment](#deployment)
- [Decisions](#decisions)

## Quick start

Needs Node **22.23.4** or newer (`engines`, `.nvmrc`) and pnpm **12** (`packageManager` in the
root `package.json`).

```bash
pnpm install       # also points git at .githooks/
pnpm dev           # site on http://localhost:4321
pnpm dev:console   # console on http://localhost:5174
pnpm verify        # lint, rules, typecheck, test, build
```

To start a project from it: copy the folder, change `name` in the root `package.json`, and
delete the demos and frameworks you do not use. Workspaces are named `@repo/<folder>`, so
nothing else needs renaming.

## Structure

```
package.json           scripts, root tooling, the pnpm version
pnpm-workspace.yaml    workspaces, the catalog, overrides, dependency permissions
tsconfig.base.json     strict compiler options every workspace extends
biome.json             lint and format
playwright.config.ts   end-to-end tests, run against the production builds
e2e/                   Playwright smoke and accessibility tests
scripts/               repo checks: check-rules.mjs, check-commit.mjs
.githooks/             pre-commit and commit-msg
apps/
  site/                Astro: pages, layouts, components, islands
  console/             Vite single-page app, Vue Vapor, no Astro
packages/
  style/               design tokens, cascade layers, themes (CSS only)
  stores/              framework-agnostic TypeScript: shared state, pure logic
```

`pnpm-workspace.yaml` lists `apps/*` and `packages/*`. There is one `pnpm-lock.yaml`. Workspaces
depend on each other with `workspace:*`. A version used by more than one workspace lives in the
`catalog:` (`vue`, `nanostores`, `@nanostores/vue`) and is written as `"catalog:"` in each
`package.json`. The root holds only tooling: Biome, TypeScript, Vitest, Playwright and axe.

`tsconfig.base.json` sets `strict`, `noUncheckedIndexedAccess` and `verbatimModuleSyntax`. Every
workspace `tsconfig.json` extends it and adds only what it needs.

## Scripts

Run from the root. `build` and `typecheck` run in every workspace that defines a script with
that name; nothing is registered at the root.

| Script             | Does                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| `pnpm dev`         | Site dev server                                                                                      |
| `pnpm dev:console` | Console dev server                                                                                   |
| `pnpm build`       | `astro build` and `vite build`                                                                       |
| `pnpm lint`        | Biome, read-only (`biome ci .`)                                                                      |
| `pnpm format`      | Biome, writing fixes                                                                                 |
| `pnpm rules`       | Repo rules a linter cannot express (`scripts/check-rules.mjs`)                                       |
| `pnpm typecheck`   | `astro check`, `vue-tsc` and `svelte-check` in the site, `vue-tsc` in the console, `tsc` in `stores` |
| `pnpm test`        | Vitest                                                                                               |
| `pnpm verify`      | `lint`, `rules`, `typecheck`, `test`, `build`, in that order                                         |
| `pnpm test:e2e`    | Playwright against the built apps. Run `pnpm build` first                                            |
| `prepare`          | Runs on install: points git at `.githooks/`. Does nothing outside a git clone                        |

The first `pnpm test:e2e` on a machine needs a browser:
`pnpm exec playwright install chromium`.

## The three demos

| Demo               | Where                                   | Shows                                                                                                                                                                                                                                          |
| ------------------ | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Content site       | `apps/site`: `/`, `/islands`, `/styles` | Static Astro pages. `/islands` hydrates one counter per framework, each with a different `client:` directive, all driven by one store. `/styles` is the styleguide: tokens, type scale, three themes in light and dark                         |
| Landing page       | `apps/site`: `/company/`                | A full marketing page for a fictional company, "Northing". All copy and numbers come from one data file; four islands (pricing, contact form, work filter, count-up) add behaviour; two of them share a store                                  |
| Dashboard, "Cairn" | `apps/console`                          | A billing-operations app: shell with sidebar, top bar, command palette and toasts; overview, invoices (list, detail, form), customers, analytics, settings and sign-in views; charts drawn as SVG; request state with loading, error and ready |

There is no backend. The console reads static JSON from `apps/console/public/api`, and the
landing page's contact form only waits and resolves.

## Styling: `packages/style`

The design system, as CSS and nothing else. Apps import one file:

```css
/* packages/style/style.css */
@layer reset, tokens, base, layout, components, utilities;

/* Self-hosted variable fonts, so every app that imports the package gets them. */
@import "@fontsource-variable/archivo/wdth.css";
@import "@fontsource-variable/newsreader/opsz.css";

@import "./reset.css";
@import "./tokens.css";
@import "./themes.css";
@import "./base.css";
@import "./layout.css";
@import "./components.css";
@import "./utilities.css";
```

The `@layer` line is the only place cascade order is decided. Import order and selector weight
do not matter after it. A component's own scoped styles are unlayered, so they win over every
layer without a specificity fight.

| File             | Layer        | Holds                                                                  |
| ---------------- | ------------ | ---------------------------------------------------------------------- |
| `reset.css`      | `reset`      | Browser default corrections                                            |
| `tokens.css`     | `tokens`     | Every token, and `color-scheme`                                        |
| `themes.css`     | `tokens`     | One block per theme, reassigning tokens                                |
| `base.css`       | `base`       | Element styles: body, headings, links, code                            |
| `layout.css`     | `layout`     | `.wrap`, `.stack`, `.cluster`, `.grid`, `.section`. They own no colour |
| `components.css` | `components` | Shared classes such as `.button`, `.card`, `.tag`                      |
| `utilities.css`  | `utilities`  | A few single-purpose classes. Keep it short                            |

Token families in `tokens.css`: colour (`--color-*`, including status colours with `-soft`
variants and a scrim), chart series (`--chart-1` to `--chart-6`), type (`--font-*`, `--text-xs`
to `--text-5xl`), space (`--space-1` to `--space-9`, scaled by `--density`), radius, shadow,
motion (`--ease-out`, `--duration-*`), sizes for app layouts (`--size-*`) and stacking
(`--z-*`).

```css
/* packages/style/tokens.css */
--color-accent: light-dark(oklch(49% 0.2 355), oklch(78% 0.13 355));

/* Space. A theme changes --density, never the individual steps. */
--density: 1;
--space-4: calc(1rem * var(--density));
```

Conventions:

- **Every colour, space, radius, font and motion value is a token.** Components read `var(--…)`
  and nothing else. No raw colours or pixel spacing outside `tokens.css` and `themes.css`;
  `pnpm rules` checks this.
- **A theme only reassigns tokens.** It never adds selectors for components. The default theme,
  `ridge`, is the `:root` block; `treeline` and `glacier` are `[data-theme="…"]` blocks.
- **Light and dark come from `light-dark()` and `color-scheme`,** not from duplicated blocks.
  `data-scheme="light"` or `"dark"` pins a side; without it the OS decides.
- `data-theme` and `data-scheme` work on any element, not only `<html>`, so a subtree can carry
  its own theme.
- `style` imports nothing from `stores` and contains no JavaScript.

## Shared state: `packages/stores`

Framework-agnostic TypeScript: state that more than one island or app reads, and the pure logic
that goes with it. The entry is `src/index.ts`, exported as `@repo/stores`. It is consumed as
source; there is no build step.

```ts
// packages/stores/src/index.ts
import { atom, computed } from "nanostores";

/** Shared across every island, whatever framework renders it. */
export const $count = atom(0);
export const $double = computed($count, (n) => n * 2);

export const increment = () => $count.set($count.get() + 1);
export const reset = () => $count.set(0);

export * from "./enquiry";
```

`src/enquiry.ts` belongs to the landing page: the plan a visitor picks in the pricing island,
which the contact form picks up, and the price arithmetic (`quote`, `volumeDiscount`).

Conventions:

- No framework imports (`vue`, `react`, `solid-js`, `svelte`), no DOM-only code at module top
  level, no CSS. It must run in Node, because Astro renders islands on the server and Vitest
  runs it there.
- Stores are nanostores and are named with a `$` prefix. Changes go through exported functions
  (`increment`, `reset`), not through `$count.set` in a component.
- State that only one component reads stays in that component. State that only one app reads
  stays in that app (`apps/console/src/stores.ts`). This package is for state that crosses an
  island or app boundary.
- Everything here has a unit test.

## The site: `apps/site`

An Astro site. Pages are HTML rendered at build time; JavaScript ships only for islands.

```
apps/site/
  astro.config.ts
  public/               files served as-is
  src/
    pages/              routes: one .astro file per URL; _app.ts is the Vue app entry
    layouts/            Layout.astro (docs shell), Landing.astro (landing page shell)
    components/         .astro components, no framework
      company/          the sections of the landing page
      vue/ react/ solid/ svelte/   islands, one folder per framework
    data/company.ts     every word and number on /company/
```

**Pages.** A file in `src/pages` is a route: `islands.astro` is `/islands`. A page imports a
layout, passes it `title` and `description`, and fills the slot. Pages hold content and
composition, not reusable markup. A file whose name starts with `_` is not a route.

**Layouts.** `Layout.astro` is the docs shell: header, navigation, footer. `Landing.astro` is
the landing page's shell with its own header and footer. Both import `@repo/style/style.css`
and render `components/BaseHead.astro`, whose inline script restores the saved theme and scheme
before first paint, so neither flashes.

**Components.** `.astro` components with no framework runtime. This is the default home for
anything reusable. A component that needs a little behaviour uses a plain `<script>` or a custom
element before it becomes an island: `ThemePicker.astro` is a native popover, radio inputs and
one small custom element.

**Islands.** An island is a framework component that needs client state or input. It lives in
`src/components/<framework>/` and is hydrated by a directive where it is used:

```astro
<ReactCounter client:idle label="React 19">Hydrates when the browser is idle.</ReactCounter>
```

- **Static by default.** Stay a `.astro` component until client state is needed.
- **Cheapest directive that works.** `client:visible` or `client:idle` first, `client:load` for
  controls a visitor reaches for immediately, `client:only` last: it renders nothing without
  JavaScript.
- **An island never imports an island of another framework.** Islands meet only in
  `@repo/stores`. One store drives all four counters on `/islands`.
- **An island renders on the server too.** It must produce useful HTML before hydration.
- **Styles are scoped and read tokens only**, using the framework's native mechanism (table
  below).

Each integration is registered once. React and Solid both own `.tsx`, so each is limited to its
folder:

```ts
// apps/site/astro.config.ts
export default defineConfig({
  integrations: [
    vue({ appEntrypoint: "/src/pages/_app" }),
    react({ include: ["**/components/react/**/*.tsx"] }),
    solid({ include: ["**/components/solid/**/*.tsx"] }),
    svelte(),
  ],
});
```

A `.tsx` file outside those two folders is compiled by neither. A file in the wrong one compiles
with the wrong JSX runtime. `pnpm rules` rejects both.

| Framework     | File                                                     | Reads a store with                          | Styles                       |
| ------------- | -------------------------------------------------------- | ------------------------------------------- | ---------------------------- |
| Vue 3.6 Vapor | `components/vue/*.vue`, `<script setup lang="ts" vapor>` | `useStore` from `@nanostores/vue`           | `<style scoped>`             |
| React 19      | `components/react/*.tsx`                                 | `useStore` from `@nanostores/react`         | CSS Modules (`*.module.css`) |
| Solid 2       | `components/solid/*.tsx`                                 | `useStore` from `components/solid/store.ts` | CSS Modules (`*.module.css`) |
| Svelte 5      | `components/svelte/*.svelte`, runes                      | the `$store` syntax, directly               | `<style>`                    |

- **Vue.** SFCs opt in to Vapor with the `vapor` attribute. `src/pages/_app.ts` installs
  `vaporInteropPlugin` so Vapor components run inside Astro's Vue app. Vue's server build does
  not export the plugin, so the entry checks for it; on the server a Vapor SFC compiles to
  ordinary SSR output.
- **React.** Nothing special. Props are typed inline; children arrive as `children`.
- **Solid.** Every file starts with `/** @jsxImportSource @solidjs/web */` so the type checker
  uses Solid's JSX types. Read props as `props.x`; never destructure them. `@nanostores/solid`
  still targets Solid 1, so `components/solid/store.ts` is a hand-written binding.
- **Svelte.** A nanostore satisfies the Svelte store contract, so no binding is needed. Import
  it under a name without the `$`, then read it with one: `import { $count as count }` and
  `{$count}`.

**The landing page.** `src/pages/company.astro` composes the sections in `components/company/`
inside `Landing.astro`. The sections only lay out what `src/data/company.ts` holds; to reuse the
page for another company, edit that file. Its islands:

| Island                     | Framework | Does                                                                                    |
| -------------------------- | --------- | --------------------------------------------------------------------------------------- |
| `vue/Pricing.vue`          | Vue       | Billing toggle and a team-size estimator over the plans                                 |
| `react/ContactForm.tsx`    | React     | Validation, then pending, success and error states; a plain form without JavaScript     |
| `svelte/WorkFilter.svelte` | Svelte    | Filters the case studies by category                                                    |
| `solid/CountUp.tsx`        | Solid     | Counts the figures up the first time they are seen; the server renders the final values |

All four hydrate with `client:visible`. Pricing writes the chosen plan to the enquiry store in
`@repo/stores`; the contact form reads it.

## The console: `apps/console`

"Cairn", a client-rendered single-page app for screens that are all interaction: plain Vite, Vue
Vapor, Vue Router. No Astro, no server rendering. It imports the same tokens as the site.

```
apps/console/
  index.html          Vite entry
  vite.config.ts
  env.d.ts            declares every VITE_* variable
  .env.example
  public/api/         static JSON standing in for a backend
  src/
    main.ts           creates and mounts the app
    router.ts         routes, page titles, focus on navigation
    env.ts            parses VITE_* once, at startup
    api.ts            getJson and useResource: the one place that talks to the backend
    stores.ts         state that crosses views: appearance, sidebar, palette, toasts
    table.ts          pure list logic: filter, sort, paginate
    format.ts         money, number and date formatting
    status.ts         label and colour family for each invoice and customer status
    icons.ts          every icon, as one path each
    types.ts          the shapes served from public/api
    App.vue           <RouterView>
    shell/            Shell, Sidebar, Topbar, CommandPalette, Toasts
    ui/               building blocks: Button, Card, DataTable, Field, Tabs, AsyncState, …
    charts/           XYChart, DonutChart, BarList, Sparkline; scale.ts holds the geometry
    views/            one component per route
```

```ts
// apps/console/src/main.ts
import "@repo/style";
import "@/env";
import { createVaporApp } from "vue";
import App from "@/App.vue";
import { router } from "@/router";

// createVaporApp, not createApp: the bundle carries no virtual DOM runtime.
createVaporApp(App).use(router).mount("#app");
```

- **Fully Vapor.** Every SFC is `<script setup lang="ts" vapor>`. `RouterLink` and `RouterView`
  come from `vue-router/experimental/vapor`.
- **Environment is parsed once.** `src/env.ts` validates the `VITE_*` variables when `main.ts`
  imports it; a bad value stops the app at startup. The rest of the app imports `env` (and
  `baseUrl`), never `import.meta.env`. Every variable is declared in `env.d.ts` and documented
  in `.env.example`.
- **`VITE_*` values are public.** They are compiled into the bundle. Unprefixed variables such
  as `API_PROXY_TARGET` stay in `vite.config.ts`.
- **Routes are lazy** except the shell and the first view:
  `component: () => import("@/views/Invoices.vue")`. Each route carries `meta.title`; after a
  navigation the router sets the document title and moves focus to `<main>`. `@` is an alias
  for `src`, declared in both `vite.config.ts` and `tsconfig.json`.
- **A view owns its request state.** `useResource` in `src/api.ts` returns loading, error or
  ready, reloads when its path changes and aborts when the view goes away.
  `ui/AsyncState.vue` renders the three states.
- **Logic is kept out of components** where it can be: `table.ts`, `charts/scale.ts` and
  `format.ts` are plain TypeScript, and the first two have unit tests.
- State that crosses views is nanostores in `src/stores.ts`. State shared with the site would go
  in `@repo/stores`. No second state library.

### Falling back from Vapor

If the Vue 3.6 release candidate or the experimental router entry blocks you, the app runs on
the ordinary runtime with three changes:

1. In `apps/console/src/main.ts`, use `createApp` instead of `createVaporApp`.
2. Drop the `vapor` attribute from each `<script setup lang="ts" vapor>`.
3. Import `RouterLink` and `RouterView` from `vue-router` instead of
   `vue-router/experimental/vapor`.

Then remove the Vapor rule (`checkVapor` in `scripts/check-rules.mjs`, rule 7 in `AGENTS.md`).
In the site, drop the attribute from the files in `src/components/vue/`; `src/pages/_app.ts`
then has nothing to install and can go, with its `appEntrypoint` in `astro.config.ts`. Once on
stable Vue, replace the exact pin in the `catalog:` and the `overrides:` entry in
`pnpm-workspace.yaml` with a caret range.

## Dependency direction

Arrows mean _"imports."_ They only point down.

```mermaid
flowchart TD
    site["apps/site"]
    console["apps/console"]
    style["packages/style"]
    stores["packages/stores"]

    site --> style
    site --> stores
    console --> style
    console --> stores
```

- **Apps import packages.** Packages never import from apps.
- **Apps never import from each other.** Code two apps need moves into a package.
- **`style` and `stores` import nothing from each other.**
- **Inside `apps/site`:** pages import layouts, components and islands. Layouts import
  components. Islands import `@repo/stores` and files in their own framework folder, never
  another framework's folder.

At runtime the islands on a page are separate framework roots. The only thing they share is the
module instance of `@repo/stores`.

## Quality gates

| Check           | Command          | Tool                                                           |
| --------------- | ---------------- | -------------------------------------------------------------- |
| Lint and format | `pnpm lint`      | Biome, read-only. `pnpm format` writes the fixes               |
| Repo rules      | `pnpm rules`     | `scripts/check-rules.mjs`, Node built-ins only                 |
| Types           | `pnpm typecheck` | `astro check`, `vue-tsc`, `svelte-check`, `tsc`                |
| Unit tests      | `pnpm test`      | Vitest                                                         |
| Build           | `pnpm build`     | `astro build`, `vite build`                                    |
| End to end      | `pnpm test:e2e`  | Playwright and axe, against `astro preview` and `vite preview` |

**Biome.** `biome.json` covers `.ts`, `.tsx`, `.json`, `.css`, and `.astro`, `.vue` and
`.svelte` through Biome's HTML support, which is still marked experimental. Framework lint rules
are off by default and switched on per location: React rules only in `components/react`, Solid
rules only in `components/solid`, Vue rules in `.vue` files, Svelte rules in `.svelte` files,
Astro rules in `.astro` files. Without that, React's hook rules would run on Solid code.
`noRestrictedImports` overrides flag an import that breaks the dependency direction while you
type.

**Repo rules.** `pnpm rules` checks what a linter cannot: dependency direction across workspaces
(imports and `package.json`), island isolation and framework folders, tokens-only styling, Vapor
on every Vue SFC, tracked `.env` and `.specify/` files, the toolchain (Node floor, one lockfile,
no second linter or styling tool), `import.meta.env` outside `env.ts`, and that the agent
pointer files stay pointers. Each finding prints `file:line` and the rule number from the table
in [`AGENTS.md`](AGENTS.md). Workspace paths are constants at the top of the script. A line may
opt out of the tokens rule with `/* rules-ignore: <reason> */`.

**Unit tests.** Vitest runs from the root with no config file and picks up every `*.test.ts` and
`*.test.mjs`. Tests sit next to the code they test (`packages/stores/src/index.test.ts`,
`apps/console/src/table.test.ts`, `scripts/check-rules.test.mjs`).

**End-to-end tests.** `e2e/smoke.spec.ts` runs against the production builds, which
`playwright.config.ts` serves on ports 4331 (site) and 4332 (console). It checks that the four
counters on `/islands` hydrate and share one store, and that the docs home, the landing page,
the console overview and the console invoices page have no axe violations and no console
errors.

**Git hooks.** `pnpm install` sets `core.hooksPath` to `.githooks/`. `pre-commit` runs
`biome ci` on the staged files and the repo rules. `commit-msg` runs
`scripts/check-commit.mjs`: Conventional Commits format, allowed types and scopes, a
72-character first line, and no AI attribution. There is no hook dependency to install.

**CI.** `.github/workflows/ci.yml` installs with a frozen lockfile, then runs
`pnpm permissions check`, `pnpm audit` on production dependencies, the commit-message check on
every commit of a pull request and on its title and body, the five `verify` checks, the
end-to-end tests, a gitleaks scan of the full history, and the Docker build. Actions are pinned
by commit.

**Editor.** `.vscode/` recommends the Biome, Astro, Vue and Svelte extensions and sets Biome as
the formatter, on save.

## Recipes

**A page.** Create `apps/site/src/pages/<name>.astro`, wrap the content in `Layout` with a
`title` and `description`. If it belongs in the main navigation, add it to the `nav` array in
`src/layouts/Layout.astro`.

**An island.** First check that a `.astro` component with a `<script>` will not do. Then add the
file to `apps/site/src/components/<framework>/`, style it with that framework's scoped mechanism
using tokens only, and render it from a page or a `.astro` component with a hydration directive.
State that another island needs goes in `packages/stores`.

**A token.** Declare it in the `:root, [data-theme]` block of `packages/style/tokens.css`.
Override it in `themes.css` only where a theme differs. Do not rename a token that components
already read without asking.

**A theme.** Add one `[data-theme="<name>"]` block to `packages/style/themes.css` that reassigns
tokens. Add the name to the `themes` array in `apps/site/src/components/ThemePicker.astro` and
in `apps/console/src/stores.ts`. Check it in both schemes.

**A store or shared function.** Add it under `packages/stores/src/`, export it from `index.ts`,
and add a test next to it.

**A console route or view.** Add `apps/console/src/views/<Name>.vue` as a Vapor SFC and a lazy
child route with `meta.title` under the shell route in `src/router.ts`. For a top-level page,
add it to the groups in `src/shell/Sidebar.vue`. Load data with `useResource("<path>")` and
wrap the template in `ui/AsyncState.vue`; the JSON goes in `public/api/<path>.json` until there
is a backend.

**A package.** Create `packages/<name>/package.json` named `@repo/<name>` with an `exports`
entry. Extend `tsconfig.base.json`, add a `typecheck` script, add
`"@repo/<name>": "workspace:*"` to the apps that use it and run `pnpm install`. State where it
sits in [Dependency direction](#dependency-direction). Its folder name becomes a commit scope
automatically.

**An app.** Create `apps/<name>` with a `package.json` named `@repo/<name>` and `dev`, `build`
and `typecheck` scripts; the root `build` and `typecheck` then include it. Add a `dev:<name>`
script at the root. It depends on packages, never on another app.

**A dependency.** `pnpm --filter @repo/<workspace> add <pkg>` in the workspace that imports it.
Only tooling goes in the root (`pnpm add -D -w <pkg>`). When a second workspace needs the same
package, move the version to `catalog:` in `pnpm-workspace.yaml` and write `"catalog:"` in both
`package.json` files. If pnpm reports the package as awaiting approval (a build script, agent
skills), decide it with `pnpm approve` and commit the `permissions:` entry it writes.

**Removing a framework you do not use.** In `apps/site`:

1. Delete `src/components/<framework>/` and every use of its islands: one counter on
   `src/pages/islands.astro`, and one landing-page island (see the table above) if you keep
   `/company/`.
2. Delete its line in `astro.config.ts` and its dependencies in `package.json`.
3. Vue only: delete `src/pages/_app.ts` and `vue-tsc --noEmit` from the `typecheck` script.
   Svelte only: delete `svelte-check` from the `typecheck` script.
4. Delete its overrides in `biome.json`, then run `pnpm install`.

Removing Vue from the site does not affect `apps/console`.

**Deleting the landing page.** Delete `apps/site/src/pages/company.astro`,
`src/layouts/Landing.astro`, `src/components/company/` and `src/data/company.ts`; the islands
`vue/Pricing.vue`, `react/ContactForm.tsx`, `svelte/WorkFilter.svelte` and `solid/CountUp.tsx`
with their `.module.css` files; `packages/stores/src/enquiry.ts`, its test and its export line
in `index.ts`; the `/company/` entry in the `nav` array of `Layout.astro`; and the
`landing page` entry in `e2e/smoke.spec.ts`.

**Deleting the console.** Delete `apps/console`, the `dev:console` script, the console server
in `playwright.config.ts` and the two console entries in `e2e/smoke.spec.ts`, the
`apps/console/**` override and the `@repo/console` paths in `biome.json`, and the `vue-router`
entry under `permissions:` in `pnpm-workspace.yaml`. Run `pnpm install`.

**Deleting the docs pages.** `index.astro`, `islands.astro` and `styles.astro` in
`apps/site/src/pages` describe the starter itself. Replace them with your own pages; keep
`Layout.astro` or write your own shell around `BaseHead.astro`. The `/islands` test in
`e2e/smoke.spec.ts` goes with them.

## Deployment

Both apps build to static files: `apps/site/dist` and `apps/console/dist`. Neither needs Node at
runtime.

- **Site.** The `Dockerfile` installs with pnpm from the frozen lockfile, builds the site and
  serves `apps/site/dist` from a Chainguard nginx image as a non-root user on port 8080. Base
  images are pinned by digest. `.dockerignore` is an allowlist, so `.env` files and local state
  never reach the build context.

  ```bash
  docker build -t site .
  docker run --rm -p 8080:8080 site
  ```

- **Console.** `pnpm --filter @repo/console build`, then serve `apps/console/dist` from any
  static host. It uses history-mode routing, so the host must answer unknown paths with
  `index.html`. `VITE_API_URL` is read at build time. In development, `/api` is served from
  `public/api`, or proxied to `API_PROXY_TARGET` when that is set.

Browser floor for both: `light-dark()` needs Chrome 123, Firefox 120 or Safari 17.5.

## Decisions

The choices made while building the starter, and the workarounds that should be removed when
their cause is gone.

1. **Astro for content, plain Vite for the app.** `apps/site` and `apps/console` are two setups
   on purpose: pages that are mostly content get HTML and islands, screens that are all
   interaction get a client-rendered app. Do not grow one into the other.
2. **Islands talk only through `@repo/stores`.** One nanostore drives Vue, React, Solid and
   Svelte islands on the same page, and an end-to-end test holds that. An island importing
   another framework's island would couple two runtimes and is not allowed.
3. **Framework components live in `src/components/<framework>/`,** the layout Astro's own
   documentation uses. React and Solid both own `.tsx`, so `astro.config.ts` gives each
   integration an `include` for its folder. The folder name is load-bearing.
4. **Vue is pinned to `3.6.0-rc.21`.** Vapor mode needs 3.6, which is not stable yet.
   `@astrojs/vue` peers on `^3.5`, so `pnpm-workspace.yaml` carries an `overrides` entry. When
   3.6 is stable, move the catalog to a caret range and drop the override.
5. **Vapor interop is installed in the browser only.** Vue's server build does not export
   `vaporInteropPlugin`, so `src/pages/_app.ts` checks for it. In `apps/console` there is no
   interop: the app is created with `createVaporApp`.
6. **Solid 2 with a hand-written store binding.** `@astrojs/solid-js` 8 needs Solid 2 and
   `@solidjs/web`. `@nanostores/solid` still targets Solid 1, so `components/solid/store.ts`
   replaces it. Delete that file when upstream supports Solid 2.
7. **Native CSS only.** Cascade layers, custom properties, nesting, `light-dark()` and container
   queries cover what a preprocessor or utility framework would be added for. This sets the
   browser floor. No CSS-in-JS. Ask before adding a styling tool.
8. **Scoping uses what each framework ships.** Scoped `<style>` in `.astro`, `.vue` and
   `.svelte`; CSS Modules in React and Solid. The four counters repeat the same rules four times
   because of this; that is the cost of the demonstration, not a pattern to copy.
9. **Biome instead of ESLint and Prettier.** One tool and one config. Its `.astro`, `.vue` and
   `.svelte` support is experimental; if it blocks real work, turn off
   `html.experimentalFullSupportEnabled` for that file type rather than adding a second linter.
10. **pnpm, with a catalog and explicit permissions.** One lockfile; shared versions in
    `catalog:`; `overrides:` for Vue and for two advisories under Astro's SVG optimiser (drop
    them when `svgo` updates). Dependencies that ask to install agent skills are denied under
    `permissions:`, because the repo has one rule book. `minimumReleaseAgeExclude` exempts a few
    Astro releases from pnpm's release-age policy; remove the entries once they are no longer
    needed.
11. **Workspaces are `@repo/*`.** A neutral scope, so a copy of the starter needs no renaming.
12. **Rules are checked by a script, not only written down.** `scripts/check-rules.mjs` is a
    zero-dependency Node script with one small function per rule and a Vitest file beside it. A
    rule that a machine can check fails `pnpm rules`, the pre-commit hook and CI; `AGENTS.md`
    marks the rest "review". It uses regular expressions, not parsers: cheap and readable, at
    the price of an occasional false finding, which the `rules-ignore` comment covers for the
    tokens rule.
13. **Import boundaries live in two places.** Biome's `noRestrictedImports` gives feedback in
    the editor but names the workspaces by hand and does not see CSS `@import`, `package.json`
    or relative paths that leave a workspace. The script covers those and is the authority; when
    a workspace is added or renamed, update the constants in the script and the overrides in
    `biome.json`.
14. **Git hooks without a hook manager.** Two files in `.githooks/`, enabled by a `prepare`
    script that sets `core.hooksPath` and does nothing when there is no git checkout (the Docker
    build). A hook can be skipped, so CI repeats the commit-message check.
15. **One rule book for every agent tool.** `AGENTS.md` is canonical. `CLAUDE.md`, `GEMINI.md`,
    `.github/copilot-instructions.md` and `.cursor/rules/agents.mdc` exist for tools that look
    for their own file and only point to it; `pnpm rules` fails if one grows past six lines.
16. **Tokens rule: what counts.** Raw means a hex, a colour function (`rgb()`, `hsl()`,
    `oklch()`, …) or a named colour, and any `px` length other than `0`, `1px` and `2px`
    (hairlines and focus rings). Inline SVG is painted with `currentColor`, `none` or
    `var(--token)`. Files under `public/` are exempt: a favicon cannot read the page's custom
    properties.
17. **End-to-end tests run against the builds.** Playwright starts `astro preview` and
    `vite preview`, so what is tested is what ships. axe runs on four pages as the accessibility
    floor; it does not replace checking a UI change by hand in every theme.

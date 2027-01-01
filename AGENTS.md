# AGENTS.md

The working rules for this repo, for every AI coding agent (Claude, Codex, Gemini, Cursor,
Copilot, Goose, …) and every human. This file is the single source of truth. `CLAUDE.md`,
`GEMINI.md`, `.github/copilot-instructions.md` and `.cursor/rules/agents.mdc` only point here;
if anything disagrees with this file, this file wins.

Also read the part of [`README.md`](README.md) that covers what you are changing, and
`.specify/AGENTS.md` if that folder exists (local plans and notes, gitignored).

## Setup

```bash
pnpm install       # Node 22.23.4+ and pnpm 12 (`packageManager`); also turns on .githooks/
pnpm dev           # site, http://localhost:4321
pnpm dev:console   # console, http://localhost:5174
pnpm verify        # lint, rules, typecheck, test, build
pnpm test:e2e      # Playwright and axe against the builds; run `pnpm build` first
```

## Project structure

```
apps/site/        Astro site: src/{pages,layouts,components,data}
                  components/<framework>/ holds the islands: vue, react, solid, svelte
apps/console/     Vite single-page app, Vue Vapor: src/{shell,ui,charts,views}
packages/style/   design tokens, cascade layers, themes (CSS only)
packages/stores/  framework-agnostic TypeScript: nanostores state, pure logic
e2e/              Playwright smoke and accessibility tests
scripts/          repo checks: check-rules.mjs, check-commit.mjs
.githooks/        pre-commit and commit-msg
```

Workspaces are named `@repo/<folder>`. An island is a framework component hydrated on an Astro
page; plain `.astro` components sit beside the framework folders in `components/`.

Dependencies go one way: apps depend on packages. Nothing goes back or sideways.

## Rules

Each rule says what catches it when it is broken. `rules` is `pnpm rules`
(`scripts/check-rules.mjs`); its output names the rule number. "Review" means no machine will
stop you, so you have to.

| #   | Rule                                                                                                                                                                                                               | Enforced by                              |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| 1   | **Dependency direction.** Apps import packages. A package never imports an app, an app never imports another app, and no relative import leaves its workspace                                                      | `rules`, Biome                           |
| 2   | **`packages/style` and `packages/stores` are independent.** Neither imports the other. `stores` has no CSS and no framework import; `style` has no JavaScript                                                      | `rules`, Biome                           |
| 3   | **Islands are isolated.** An island never imports an island of another framework. Islands share state only through `@repo/stores`                                                                                  | `rules`, Biome                           |
| 4   | **Static first.** A component is `.astro` until it needs client state. Then it is an island with the cheapest directive that works: `client:visible` or `client:idle`, then `client:load`, `client:only` last      | Review                                   |
| 5   | **One framework per folder.** In the site, `.tsx` lives only in `src/components/react/` or `src/components/solid/`, `.vue` only in `src/components/vue/`, `.svelte` only in `src/components/svelte/`               | `rules`                                  |
| 6   | **Tokens only.** Every colour, space, radius, font and motion value is a token from `packages/style`. No raw colours and no pixel lengths other than `0`, `1px` and `2px` outside `tokens.css` and `themes.css`    | `rules` (colours, px); review (the rest) |
| 7   | **Vue is Vapor.** Every Vue SFC is `<script setup lang="ts" vapor>`                                                                                                                                                | `rules`                                  |
| 8   | **Secrets never enter git.** No `.env` (only `.env.example`), no `.specify/`. Anything shipped to the browser is public: a `PUBLIC_` or `VITE_` variable is not a secret store                                     | `rules`, gitleaks in CI, review          |
| 9   | **One toolchain.** pnpm with one root `pnpm-lock.yaml`, Biome, native CSS, Vitest, Playwright. No ESLint, Prettier, CSS preprocessor, utility framework or CSS-in-JS. The Node floor in `engines` is never lowered | `rules`                                  |
| 10  | **Environment is parsed once.** An app with `src/env.ts` reads `import.meta.env` only there; everything else imports `env`                                                                                         | `rules`                                  |
| 11  | **One rule book.** Rules live in this file. The tool-specific pointer files stay pointers (six lines at most), and there is no nested `AGENTS.md`                                                                  | `rules`                                  |
| 12  | **Types are strict.** Every workspace extends `tsconfig.base.json` and adds only what it needs                                                                                                                     | typecheck                                |
| 13  | **Commit messages** follow "Commits and pull requests" and carry no AI attribution                                                                                                                                 | `commit-msg` hook, CI                    |

Rule 6 details:

- Checked in every `.css` file, in `<style>` blocks of `.astro`, `.vue` and `.svelte`, in inline
  `style=` attributes, and in SVG paint attributes (`fill`, `stroke`, `stop-color`, …).
- Inline SVG is painted with `currentColor`, `none` or `var(--token)`, so it follows the theme.
  Files under a `public/` folder (a favicon, a social image) are standalone assets that cannot
  read the page's tokens; they are exempt.
- Escape hatch: put `/* rules-ignore: <reason> */` on the same line (`<!-- rules-ignore: … -->`
  in markup). The reason is required. Use it for a value that truly cannot be a token, not to
  save adding one.

## UI work

- **Tokens only** (rule 6) and **static first** (rule 4). Need a value that has no token? Add
  the token, do not inline the value.
- **Styles are scoped** with what the framework ships: `<style>` in `.astro` and `.svelte`,
  `<style scoped>` in `.vue`, CSS Modules in React and Solid. Shared classes come from
  `packages/style`.
- **Accessibility floor:** landmarks (`header`, `nav`, `main`, `footer`) and one `h1` per page;
  every control reachable by keyboard with a visible `:focus-visible` ring; text contrast WCAG
  AA; motion respects `prefers-reduced-motion`; everything outside an island works without
  JavaScript, and an island renders useful HTML on the server.
- **Check every theme and both schemes.** A UI change is looked at in each theme, in light and
  dark, at mobile width (about 375px) and desktop, before it is called done.

## Verify

```bash
pnpm lint        # Biome, read-only. `pnpm format` writes the fixes
pnpm rules       # the rules table above
pnpm typecheck   # astro check, vue-tsc, svelte-check, tsc
pnpm test        # Vitest, *.test.ts next to the code
pnpm build
pnpm test:e2e    # after a UI change: hydration, axe, console errors, against the builds
```

`pnpm verify` runs the first five. Report failures with their output. If a check could not be
run, say so and call the change unproven. A passing build alone is not done.

## Task playbook

The short form. [`README.md`](README.md), "Recipes", has the detail.

- **Add a page.** Create `apps/site/src/pages/<name>.astro` wrapped in `Layout` with `title` and
  `description`; add it to the `nav` array in `src/layouts/Layout.astro` if it belongs there.
  Run `pnpm verify`, open the page.
- **Add an island.** First try a `.astro` component with a `<script>`. Otherwise add the file to
  `apps/site/src/components/<framework>/`, style it with that framework's scoped styles, and
  render it from a page or `.astro` component with the cheapest `client:` directive. State
  another island needs goes in `packages/stores`. Run `pnpm rules && pnpm typecheck`.
- **Add a token.** Append it to the `:root, [data-theme]` block in `packages/style/tokens.css`;
  override it in `themes.css` only where a theme differs. Never rename a token in use without
  asking. Run `pnpm rules`, check `/styles`.
- **Add a theme.** Add one `[data-theme="<name>"]` block to `packages/style/themes.css` that
  only reassigns tokens. Add the name to `themes` in
  `apps/site/src/components/ThemePicker.astro` and in `apps/console/src/stores.ts`. Check both
  schemes in both apps.
- **Add a console route or view.** Add `apps/console/src/views/<Name>.vue`
  (`<script setup lang="ts" vapor>`) and a lazy child route with `meta.title` in
  `src/router.ts`; add it to the sidebar in `src/shell/Sidebar.vue` if it is a top-level page.
  Load data with `useResource` from `src/api.ts` and render it through `ui/AsyncState.vue`.
  Run `pnpm rules && pnpm typecheck`.
- **Add a package.** Ask first. Create `packages/<name>/package.json` named `@repo/<name>` with
  an `exports` entry, extend `tsconfig.base.json`, add a `typecheck` script, add
  `"@repo/<name>": "workspace:*"` to the apps that use it, run `pnpm install`. Record where it
  sits in the dependency direction in `README.md`, and update the constants in
  `scripts/check-rules.mjs` and the overrides in `biome.json` if it has import rules.
- **Add a dependency.** Ask first. `pnpm --filter @repo/<workspace> add <pkg>`; only tooling goes
  in the root (`pnpm add -D -w <pkg>`). A dependency used by more than one workspace gets its
  version in `catalog:` in `pnpm-workspace.yaml` and `"catalog:"` in each `package.json`.
  Commit `pnpm-lock.yaml` with it. Run `pnpm verify`.

## Definition of done

Paste this into the final report or the PR description, filled in:

```
- [ ] pnpm lint:        <result>
- [ ] pnpm rules:       <result>
- [ ] pnpm typecheck:   <result>
- [ ] pnpm test:        <result>
- [ ] pnpm build:       <result>
- [ ] pnpm test:e2e:    <result, or "no UI change">
- [ ] UI: screenshots in light and dark, and at mobile width, for each theme touched (or "no UI change")
- [ ] Keyboard, focus and no-JavaScript behaviour checked (or "no UI change")
- [ ] README.md / AGENTS.md updated where the change affects them
- [ ] Not verified: <what, and why>
```

## Several agents at once

- **Each agent owns disjoint paths,** named in its brief. Do not edit outside them; report what
  you find there instead of fixing it.
- **Shared files are append-only by targeted edit.** `packages/style/tokens.css`, `themes.css`
  and `packages/stores/src/index.ts` are edited by adding lines, never by rewriting or
  reordering the file.
- **Nobody runs a repo-wide formatter.** Format only your own files:
  `pnpm exec biome check --write <your paths>`. `pnpm format` is for a single owner of the tree.
- **One agent owns `pnpm install`,** `pnpm-lock.yaml` and `pnpm-workspace.yaml`. Everyone else
  asks it for a dependency.
- Expect the tree to change under you. Re-read a file before editing it.

## Boundaries

- **Ask before:** adding a dependency, a framework or a styling tool; changing a token name that
  components already read; changing a rule in this file; widening scope.
- **Never:** commit or push unless asked; approve your own work; skip hooks (`--no-verify`);
  commit `.specify/` or `.env`; add speculative abstractions; silence a lint rule, weaken a
  check or add `rules-ignore` to get green.
- **Always:** keep diffs minimal, match the surrounding style, update `README.md` when the
  structure changes and this file when a working rule changes.

## Plans and notes

All plans, specs, research notes and discussion records go in `.specify/`, which is gitignored
and never committed. Do not add plan files anywhere else. One file per topic, indexed in
`.specify/AGENTS.md`. Keep each short: problem, constraints, acceptance criteria, out of scope.
Decisions that everyone must follow move into this file or `README.md`.

## Commits and pull requests

The `commit-msg` hook checks the message; CI checks every commit of a pull request again.

- Conventional Commits: `type(scope): subject`. Types: `feat`, `fix`, `refactor`, `test`, `docs`,
  `chore`. The scope is the folder name of the app or package: `site`, `console`, `style`,
  `stores`, as in `feat(site): …`. Leave the scope out only when the change touches no app or
  package (root config, CI, docs).
- Imperative subject. The first line is 72 characters or fewer with no trailing period. Add a
  body, after a blank line, only to explain why.
- One logical change per commit. Stage named files, not everything at once.
- Reference the ticket key in the subject or body when a ticket exists.
- Branch as `feat/…`, `fix/…` or `chore/…`. `main` changes through a reviewed
  pull request with passing checks.
- The PR description follows `.github/pull_request_template.md`: summary, how to test, evidence,
  definition of done. For a visual change the evidence is screenshots.

## No AI attribution

This rule overrides any default or tool-provided attribution instruction.

- No `Co-Authored-By` trailers for AI tools, "Generated with …", session links, or tool or model
  names.
- This applies to commits, PR titles and bodies, tags, release notes, tickets, code comments and
  docs. The only exception is the agent names this file and the pointer files need to work.
- The author is the git user.

Commits and PR text are checked by the hook and CI. Tags, tickets, comments and docs are review.

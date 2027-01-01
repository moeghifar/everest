#!/usr/bin/env node
// Repo rules that a machine can check. `pnpm rules` runs every check below against the
// working tree and exits 1 when one fails. Each finding names file:line and the rule number in
// AGENTS.md ("Rules"). Zero dependencies: Node built-ins only.
//
// A check is a pure function over `{ path, text }` records, so scripts/check-rules.test.mjs can
// feed it in-memory files. Paths are repo-relative with forward slashes.

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { posix, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

// ---- Layout. Rename a workspace or move a file: change it here, nowhere else. ----
export const APPS = "apps";
export const PACKAGES = "packages";
export const STYLE = "packages/style";
export const STORES = "packages/stores";
/** The only files that may hold raw colours and pixel lengths. */
export const TOKEN_FILES = [`${STYLE}/tokens.css`, `${STYLE}/themes.css`];
/** Folder under an Astro app's src/ that holds one sub-folder per framework. */
export const ISLANDS = "components";
/** Which island folders may hold which framework-owned extension. */
export const ISLAND_EXTENSIONS = {
  tsx: ["react", "solid"],
  jsx: ["react", "solid"],
  vue: ["vue"],
  svelte: ["svelte"],
};
export const NODE_FLOOR = [22, 23, 4];
/** Tool-specific agent files. Each must exist and stay a pointer to AGENTS.md. */
export const POINTER_FILES = [
  "CLAUDE.md",
  "GEMINI.md",
  ".github/copilot-instructions.md",
  ".cursor/rules/agents.mdc",
];
export const POINTER_MAX_LINES = 6;

const SKIP_DIRS = new Set(["node_modules", "dist", ".astro", ".git", ".specify", "test-results"]);
const CODE = /\.(?:[cm]?[jt]sx?|astro|vue|svelte|css)$/;
const MARKUP = /\.(?:astro|vue|svelte)$/;

/** @typedef {{ path: string, text: string }} File */
/** @typedef {{ rule: number, file: string, line: number, message: string }} Finding */

/** @returns {Finding} */
const finding = (rule, file, line, message) => ({ rule, file, line, message });
const lineAt = (text, index) => text.slice(0, index).split("\n").length;
const workspaceOf = (path) => new RegExp(`^(?:${APPS}|${PACKAGES})/[^/]+`).exec(path)?.[0];
const isApp = (workspace) => workspace.startsWith(`${APPS}/`);
const parseJson = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
};

/** Workspace package name -> workspace folder, read from each workspace package.json. */
function workspaceNames(files) {
  const names = new Map();
  for (const file of files) {
    const workspace = workspaceOf(file.path);
    if (workspace && file.path === `${workspace}/package.json`) {
      const { name } = parseJson(file.text);
      if (name) names.set(name, workspace);
    }
  }
  return names;
}

// ponytail: a regex, not a parser. It also matches import-looking text in comments and strings;
// swap in a real parser if that ever produces a false finding.
const IMPORT =
  /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*|@import\s+(?:url\(\s*)?)["']([^"']+)["']/g;

/** @returns {{ spec: string, line: number }[]} */
export function importsOf(text) {
  return [...text.matchAll(IMPORT)].map((m) => ({ spec: m[1], line: lineAt(text, m.index) }));
}

/** Repo-relative path a specifier points at, or null for a third-party or aliased import. */
function targetOf(path, spec, names) {
  if (spec.startsWith(".")) return posix.normalize(posix.join(posix.dirname(path), spec));
  for (const [name, workspace] of names) {
    if (spec === name || spec.startsWith(`${name}/`)) return `${workspace}/`;
  }
  return null;
}

function directionError(from, to) {
  if (!to || to === from) return null;
  if (!isApp(from) && isApp(to)) return [1, `a package must not depend on an app (${to})`];
  if (isApp(from) && isApp(to)) return [1, `an app must not depend on another app (${to})`];
  if ([from, to].sort().join() === [STYLE, STORES].sort().join())
    return [2, `${STYLE} and ${STORES} must not depend on each other`];
  return null;
}

/** Rules 1 and 2: dependencies go apps -> packages, never back, sideways or out of a workspace. */
export function checkDependencyDirection(files) {
  const names = workspaceNames(files);
  const out = [];
  for (const file of files) {
    const from = workspaceOf(file.path);
    if (!from) continue;
    if (file.path === `${from}/package.json`) {
      const pkg = parseJson(file.text);
      for (const section of ["dependencies", "devDependencies", "peerDependencies"]) {
        for (const dep of Object.keys(pkg[section] ?? {})) {
          const error = directionError(from, names.get(dep));
          if (error)
            out.push(
              finding(
                error[0],
                file.path,
                lineAt(file.text, file.text.indexOf(`"${dep}"`)),
                error[1],
              ),
            );
        }
      }
    }
    if (!CODE.test(file.path)) continue;
    for (const { spec, line } of importsOf(file.text)) {
      const target = targetOf(file.path, spec, names);
      if (!target) continue;
      if (spec.startsWith(".") && !target.startsWith(`${from}/`)) {
        out.push(
          finding(
            1,
            file.path,
            line,
            `relative import "${spec}" leaves ${from}; import the workspace by its package name`,
          ),
        );
        continue;
      }
      const error = directionError(from, workspaceOf(target));
      if (error) out.push(finding(error[0], file.path, line, `${error[1]}: "${spec}"`));
    }
  }
  return out;
}

const FRAMEWORK = /^(?:vue|react|react-dom|solid-js|svelte|astro|@solidjs\/|@nanostores\/(?!$))/;

/** Rule 2: the shared logic package has no framework and no CSS; the style package has no script. */
export function checkPackagePurity(files) {
  const out = [];
  for (const file of files) {
    if (file.path.startsWith(`${STYLE}/`) && /\.[cm]?[jt]sx?$/.test(file.path))
      out.push(finding(2, file.path, 1, `${STYLE} is CSS only: no JavaScript or TypeScript`));
    if (!file.path.startsWith(`${STORES}/`) || !CODE.test(file.path)) continue;
    if (file.path.endsWith(".css")) out.push(finding(2, file.path, 1, `${STORES} holds no CSS`));
    for (const { spec, line } of importsOf(file.text)) {
      if (FRAMEWORK.test(spec) || /^(?:vue|react|react-dom|solid-js|svelte|astro)\//.test(spec))
        out.push(finding(2, file.path, line, `${STORES} is framework-agnostic: no "${spec}"`));
      if (/\.css$/.test(spec)) out.push(finding(2, file.path, line, `${STORES} imports no CSS`));
    }
  }
  return out;
}

/** Rules 3 and 5: an island never imports another framework's island; files sit in their folder. */
export function checkIslands(files) {
  const names = workspaceNames(files);
  const astroApps = new Set(
    files
      .filter((f) => /\/astro\.config\.[cm]?[jt]s$/.test(f.path))
      .map((f) => workspaceOf(f.path)),
  );
  // Only the framework folders are islands; plain .astro components live beside them.
  const frameworks = [...new Set(Object.values(ISLAND_EXTENSIONS).flat())].join("|");
  const islandOf = (path) => new RegExp(`(?:^|/)${ISLANDS}/(${frameworks})/`).exec(path)?.[1];
  const out = [];
  for (const file of files) {
    const app = workspaceOf(file.path);
    const own = islandOf(file.path);
    const ext = file.path.split(".").pop();
    const allowed = ISLAND_EXTENSIONS[ext];
    if (astroApps.has(app) && file.path.startsWith(`${app}/src/`) && allowed) {
      if (!file.path.startsWith(`${app}/src/${ISLANDS}/`) || !allowed.includes(own))
        out.push(
          finding(
            5,
            file.path,
            1,
            `.${ext} belongs in src/${ISLANDS}/${allowed.join("/ or ")}/; elsewhere it compiles with the wrong runtime or not at all`,
          ),
        );
    }
    if (!own || !CODE.test(file.path)) continue;
    for (const { spec, line } of importsOf(file.text)) {
      const other = islandOf(targetOf(file.path, spec, names) ?? spec);
      if (other && other !== own)
        out.push(
          finding(
            3,
            file.path,
            line,
            `a ${own} island must not import from ${ISLANDS}/${other}/; share state through the stores package`,
          ),
        );
    }
  }
  return out;
}

// prettier-ignore
const NAMED_COLOURS =
  "aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgr[ae]y|darkgreen|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategr[ae]y|darkturquoise|darkviolet|deeppink|deepskyblue|dimgr[ae]y|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gr[ae]y|green|greenyellow|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgr[ae]y|lightgreen|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategr[ae]y|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategr[ae]y|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen";
const HEX = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b/i;
const COLOUR_FN = /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const NAMED = new RegExp(`(?<![\\w.#$@-])(?:${NAMED_COLOURS})(?![\\w(-])`, "i");
// A digit run before `px` that is not part of an identifier such as --space-4px.
const PX = /(?<![\w.]|[\w-]-)(\d*\.?\d+)px\b/g;
const IGNORE = /rules-ignore:\s*\w/;
const SVG_PAINT = /(?<![\w:.@-])(fill|stroke|stop-color|flood-color|lighting-color)=(["'])(.*?)\2/g;
const SVG_PAINT_OK =
  /^(?:none|currentcolor|inherit|transparent|context-(?:fill|stroke)|var\(.+\)|url\(.+\))$/i;
const USE_TOKEN = "use a token from the style package";

function rawValues(line, { named }) {
  const out = [];
  const colour = HEX.exec(line) ?? COLOUR_FN.exec(line) ?? (named ? NAMED.exec(line) : null);
  if (colour) out.push(`raw colour \`${colour[0].replace(/\($/, "()")}\`: ${USE_TOKEN}`);
  for (const [length, number] of line.matchAll(PX)) {
    if (![0, 1, 2].includes(Number(number)))
      out.push(`raw length \`${length}\`: ${USE_TOKEN} (only 0, 1px and 2px may be written raw)`);
  }
  return out;
}

/** Findings for a block of CSS that starts at `firstLine` of `path`. */
function cssFindings(path, css, firstLine = 1) {
  const blank = (m) => m.replace(/[^\n]/g, " ");
  const raw = css.split("\n");
  const clean = css
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/url\([^)]*\)|"[^"\n]*"|'[^'\n]*'/g, blank)
    .split("\n");
  const out = [];
  clean.forEach((line, i) => {
    if (IGNORE.test(raw[i])) return;
    // ponytail: whatever precedes the last `{` on a line is a selector or an at-rule prelude,
    // where `#fed` is an id and `tan` could be an element. Colours are not looked for there;
    // lengths still are.
    const brace = line.lastIndexOf("{") + 1;
    const messages = [
      ...rawValues(line.slice(0, brace).replace(HEX, ""), { named: false }).filter((m) =>
        m.startsWith("raw length"),
      ),
      ...rawValues(line.slice(brace), { named: true }),
    ];
    for (const message of messages) out.push(finding(6, path, firstLine + i, message));
  });
  return out;
}

/** Findings for inline `style=` and SVG paint attributes, line by line. */
function attributeFindings(path, text) {
  const out = [];
  text.split("\n").forEach((line, i) => {
    if (IGNORE.test(line)) return;
    for (const [, attr, , value] of line.matchAll(SVG_PAINT)) {
      if (!SVG_PAINT_OK.test(value.trim()))
        out.push(
          finding(
            6,
            path,
            i + 1,
            `${attr}="${value}": SVG paint must be currentColor, none or var(--token)`,
          ),
        );
    }
    // ponytail: only the line that carries `style=`; a multi-line style object is not followed.
    const inline = /(?<![\w-])style=["'{](.*)/.exec(line);
    for (const message of inline ? rawValues(inline[1], { named: false }) : [])
      out.push(finding(6, path, i + 1, `inline style, ${message}`));
  });
  return out;
}

/**
 * Rule 6: tokens only. Raw colours and pixel lengths other than 0, 1px and 2px are allowed only in
 * the token files. Checked in every .css file, in <style> blocks, in inline `style=` and in SVG
 * paint attributes. Files under a `public/` folder are standalone assets that cannot read the
 * page's custom properties, so they are exempt. A line carrying `rules-ignore: <reason>` is
 * skipped.
 */
export function checkTokens(files) {
  const out = [];
  for (const { path, text } of files) {
    if (TOKEN_FILES.includes(path) || /(?:^|\/)public\//.test(path)) continue;
    if (path.endsWith(".css")) out.push(...cssFindings(path, text));
    if (MARKUP.test(path) || path.endsWith(".svg")) {
      // A <style> tag that starts a line; one quoted in prose or a code sample is not a block.
      for (const block of text.matchAll(/^[ \t]*<style\b[^>]*>([\s\S]*?)<\/style>/gm)) {
        const start = block.index + block[0].indexOf(">") + 1;
        out.push(...cssFindings(path, block[1], lineAt(text, start)));
      }
    }
    if (MARKUP.test(path) || /\.(?:[jt]sx|svg)$/.test(path))
      out.push(...attributeFindings(path, text));
  }
  return out;
}

/** Rule 7: every Vue SFC opts in to Vapor with `<script setup ... vapor>`. */
export function checkVapor(files) {
  const out = [];
  for (const { path, text } of files) {
    if (!path.endsWith(".vue")) continue;
    const tags = [...text.matchAll(/<script\b([^>]*)>/g)];
    if (!tags.some((tag) => /\bsetup\b/.test(tag[1]) && /\bvapor\b/.test(tag[1])))
      out.push(
        finding(
          7,
          path,
          tags[0] ? lineAt(text, tags[0].index) : 1,
          'Vue SFC is not Vapor: use <script setup lang="ts" vapor>',
        ),
      );
  }
  return out;
}

/** Rule 8: no `.env` (other than `.env.example`) and no `.specify/` in git. */
export function checkTracked(trackedPaths) {
  const out = [];
  for (const path of trackedPaths) {
    const name = posix.basename(path);
    if (/^\.env(?:\..+)?$/.test(name) && name !== ".env.example")
      out.push(
        finding(8, path, 1, "env file is tracked by git: untrack it and rotate what it held"),
      );
    if (/(?:^|\/)\.specify\//.test(path))
      out.push(finding(8, path, 1, ".specify/ is local and must not be tracked by git"));
  }
  return out;
}

const BANNED_DEPS =
  /^(?:eslint|prettier|sass|sass-embedded|node-sass|less|stylus|tailwindcss|unocss|styled-components|styled-jsx)$|^(?:eslint-|prettier-|@eslint\/|@typescript-eslint\/|@tailwindcss\/|@unocss\/|@emotion\/|@stitches\/|@vanilla-extract\/|@pandacss\/|@linaria\/)/;
const LOCKFILES = /(?:^|\/)(?:yarn\.lock|package-lock\.json|bun\.lockb?|npm-shrinkwrap\.json)$/;

/** Rule 9: one toolchain. Node floor, one pnpm lockfile, no second linter or styling tool. */
export function checkToolchain(files) {
  const out = [];
  for (const { path, text } of files) {
    if (/\.(?:scss|sass|less|styl)$/.test(path))
      out.push(finding(9, path, 1, "CSS preprocessor file: the repo uses native CSS"));
    if (LOCKFILES.test(path) || /.\/pnpm-lock\.yaml$/.test(path))
      out.push(finding(9, path, 1, "second lockfile: the only one is the root pnpm-lock.yaml"));
    if (posix.basename(path) !== "package.json") continue;
    const pkg = parseJson(text);
    if (path === "package.json") {
      const floor = /^>=\s*(\d+)\.(\d+)\.(\d+)$/.exec(pkg.engines?.node ?? "");
      const lower =
        !floor ||
        NODE_FLOOR.reduce((acc, want, i) => acc || Math.sign(Number(floor[i + 1]) - want), 0) < 0;
      if (lower)
        out.push(
          finding(
            9,
            path,
            Math.max(1, lineAt(text, text.indexOf('"engines"'))),
            `engines.node must be ">=${NODE_FLOOR.join(".")}" or higher, never lower`,
          ),
        );
    }
    for (const section of ["dependencies", "devDependencies", "peerDependencies"]) {
      for (const dep of Object.keys(pkg[section] ?? {})) {
        if (BANNED_DEPS.test(dep))
          out.push(
            finding(
              9,
              path,
              lineAt(text, text.indexOf(`"${dep}"`)),
              `"${dep}" is outside the toolchain (Biome, native CSS): ask before adding it`,
            ),
          );
      }
    }
  }
  return out;
}

/** Rule 10: an app with `src/env.ts` reads environment only there. */
export function checkEnv(files) {
  const apps = new Set(
    files
      .filter((f) => /\/src\/env\.ts$/.test(f.path) && workspaceOf(f.path))
      .map((f) => workspaceOf(f.path)),
  );
  const out = [];
  for (const { path, text } of files) {
    const app = workspaceOf(path);
    if (!apps.has(app) || !path.startsWith(`${app}/src/`) || !CODE.test(path)) continue;
    if (/\/src\/env(?:\.test)?\.ts$/.test(path)) continue;
    text.split("\n").forEach((line, i) => {
      if (/\bimport\.meta\.env\b/.test(line))
        out.push(
          finding(10, path, i + 1, "read the parsed `env` from src/env.ts, not import.meta.env"),
        );
    });
  }
  return out;
}

const AGENT_FILE =
  /(?:^|\/)(?:CLAUDE\.md|GEMINI\.md|\.cursorrules|\.windsurfrules|\.clinerules|\.goosehints|copilot-instructions\.md)$|(?:^|\/)(?:\.cursor\/rules|\.github\/instructions)\//;

/** Rule 11: AGENTS.md is the only rule book. Tool-specific files exist and only point to it. */
export function checkPointers(files) {
  const out = [];
  const paths = new Set(files.map((f) => f.path));
  for (const path of POINTER_FILES) {
    if (!paths.has(path))
      out.push(finding(11, path, 1, "pointer file is missing: it must point to AGENTS.md"));
  }
  for (const { path, text } of files) {
    if (path !== "AGENTS.md" && posix.basename(path) === "AGENTS.md")
      out.push(
        finding(11, path, 1, "only the root AGENTS.md holds rules: move this content there"),
      );
    if (!AGENT_FILE.test(path)) continue;
    const [, frontmatter = "", body = text] = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text) ?? [];
    const lines = (s) => s.split("\n").filter((l) => l.trim()).length;
    if (!body.includes("AGENTS.md"))
      out.push(finding(11, path, 1, "pointer file must point to AGENTS.md"));
    if (lines(body) > POINTER_MAX_LINES || lines(frontmatter) > POINTER_MAX_LINES)
      out.push(
        finding(
          11,
          path,
          1,
          `pointer file has more than ${POINTER_MAX_LINES} lines: rules belong in AGENTS.md`,
        ),
      );
  }
  return out;
}

export const CHECKS = [
  checkDependencyDirection,
  checkPackagePurity,
  checkIslands,
  checkTokens,
  checkVapor,
  checkToolchain,
  checkEnv,
  checkPointers,
];

/** @returns {Finding[]} */
export function checkAll(files, trackedPaths = []) {
  return [...CHECKS.flatMap((check) => check(files)), ...checkTracked(trackedPaths)].sort(
    (a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.rule - b.rule,
  );
}

/** Every file under `root` as `{ path, text }`. Files over 512 KiB are listed with empty text. */
export function readTree(root, dir = "") {
  return readdirSync(resolve(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = posix.join(dir, entry.name);
    if (entry.isDirectory()) return SKIP_DIRS.has(entry.name) ? [] : readTree(root, path);
    if (!entry.isFile()) return [];
    const full = resolve(root, path);
    return [{ path, text: statSync(full).size > 512 * 1024 ? "" : readFileSync(full, "utf8") }];
  });
}

function trackedFiles(root) {
  try {
    const out = execFileSync("git", ["ls-files", "-z"], {
      cwd: root,
      stdio: ["ignore", "pipe", "ignore"],
    });
    return out.toString().split("\0").filter(Boolean);
  } catch {
    return []; // not a git checkout (a Docker build, a tarball): nothing is tracked
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(fileURLToPath(import.meta.url), "..", "..");
  const findings = checkAll(readTree(root), trackedFiles(root));
  for (const f of findings)
    console.error(`${f.file.split("/").join(sep)}:${f.line}  rule ${f.rule}  ${f.message}`);
  if (findings.length) {
    console.error(
      `\n${findings.length} rule violation(s). Rule numbers refer to AGENTS.md, "Rules".`,
    );
    process.exit(1);
  }
  console.log("rules: ok");
}

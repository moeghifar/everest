import { describe, expect, it } from "vitest";
import {
  checkAll,
  checkDependencyDirection,
  checkEnv,
  checkIslands,
  checkPackagePurity,
  checkPointers,
  checkTokens,
  checkToolchain,
  checkTracked,
  checkVapor,
  POINTER_FILES,
} from "./check-rules.mjs";

const file = (path, text = "") => ({ path, text });
const pkg = (path, json) => file(path, JSON.stringify(json, null, 2));
/** Rule numbers and lines a check reports, as "rule@line". */
const hits = (findings) => findings.map((f) => `${f.rule}@${f.line}`);

const workspaces = [
  pkg("apps/site/package.json", { name: "@repo/site" }),
  pkg("apps/console/package.json", { name: "@repo/console" }),
  pkg("packages/stores/package.json", { name: "@repo/stores" }),
  pkg("packages/style/package.json", { name: "@repo/style" }),
  file("apps/site/astro.config.ts"),
];

describe("rules 1 and 2: dependency direction", () => {
  const run = (...files) => hits(checkDependencyDirection([...workspaces, ...files]));

  it("accepts apps importing packages and their own files", () => {
    expect(
      run(
        file(
          "apps/site/src/pages/index.astro",
          'import "@repo/style";\nimport L from "../layouts/L.astro";',
        ),
        file(
          "apps/console/src/main.ts",
          'import { $count } from "@repo/stores";\nimport App from "@/App.vue";',
        ),
        file(
          "packages/stores/src/index.ts",
          'import { atom } from "nanostores";\nexport * from "./more";',
        ),
      ),
    ).toEqual([]);
  });

  it("rejects a package importing an app", () => {
    expect(
      run(file("packages/stores/src/index.ts", '\nimport x from "@repo/site/src/x";')),
    ).toEqual(["1@2"]);
  });

  it("rejects an app importing another app, in code and in package.json", () => {
    expect(run(file("apps/site/src/x.ts", 'const m = await import("@repo/console");'))).toEqual([
      "1@1",
    ]);
    expect(
      hits(
        checkDependencyDirection([
          ...workspaces.slice(1),
          pkg("apps/site/package.json", {
            name: "@repo/site",
            dependencies: { "@repo/console": "*" },
          }),
        ]),
      ),
    ).toEqual(["1@4"]);
  });

  it("rejects style and lib importing each other", () => {
    expect(run(file("packages/stores/src/index.ts", 'import "@repo/style";'))).toEqual(["2@1"]);
    expect(run(file("packages/style/style.css", '@import "@repo/stores/x.css";'))).toEqual(["2@1"]);
  });

  it("rejects a relative import that leaves the workspace", () => {
    expect(
      run(file("apps/site/src/x.ts", 'import { a } from "../../../packages/stores/src/lib";')),
    ).toEqual(["1@1"]);
    expect(run(file("apps/site/astro.config.ts", 'import p from "../../package.json";'))).toEqual([
      "1@1",
    ]);
  });
});

describe("rule 2: package purity", () => {
  it("accepts plain TypeScript in lib and CSS in style", () => {
    expect(
      checkPackagePurity([
        file("packages/stores/src/index.ts", 'import { atom } from "nanostores";'),
        file("packages/style/style.css", '@import "./tokens.css";'),
      ]),
    ).toEqual([]);
  });

  it("rejects frameworks and CSS in lib, and script in style", () => {
    expect(
      hits(
        checkPackagePurity([
          file(
            "packages/stores/src/index.ts",
            'import { ref } from "vue";\nimport "./x.css";\nimport { useStore } from "@nanostores/react";',
          ),
          file("packages/style/theme.ts", "export {};"),
        ]),
      ),
    ).toEqual(["2@1", "2@2", "2@3", "2@1"]);
  });
});

describe("rules 3 and 5: islands", () => {
  const run = (...files) => hits(checkIslands([...workspaces, ...files]));

  it("accepts islands in their folder importing lib and their own files", () => {
    expect(
      run(
        file(
          "apps/site/src/components/react/Counter.tsx",
          'import s from "./Counter.module.css";\nimport { $count } from "@repo/stores";',
        ),
        file("apps/site/src/components/solid/Counter.tsx", 'import { useStore } from "./store";'),
        file("apps/site/src/components/vue/Counter.vue"),
        file("apps/site/src/components/svelte/Counter.svelte"),
        file("apps/console/src/views/Home.vue"),
      ),
    ).toEqual([]);
  });

  it("rejects an island importing another framework's island", () => {
    expect(
      run(file("apps/site/src/components/react/A.tsx", 'import B from "../solid/B";')),
    ).toEqual(["3@1"]);
    expect(
      run(
        file(
          "apps/site/src/components/vue/app.ts",
          'import B from "/src/components/svelte/B.svelte";',
        ),
      ),
    ).toEqual(["3@1"]);
  });

  it("rejects framework files outside their folder in an Astro app", () => {
    expect(
      run(
        file("apps/site/src/components/Card.tsx"),
        file("apps/site/src/components/react/Card.vue"),
        file("apps/site/src/pages/Thing.svelte"),
      ),
    ).toEqual(["5@1", "5@1", "5@1"]);
  });
});

describe("rule 6: tokens only", () => {
  const css = (text, path = "apps/site/src/components/react/a.module.css") =>
    hits(checkTokens([file(path, text)]));

  it("accepts tokens, hairlines and token-derived colours", () => {
    expect(
      css(`.a:hover {
  color: var(--color-text);
  border: 1px solid var(--color-border);
  outline-offset: -2px;
  margin: 0;
  padding: var(--space-4) 1.5rem;
  background: color-mix(in oklch, var(--color-accent) 40%, transparent);
  fill: currentColor;
  white-space: nowrap;
  content: "#fff is 12px red";
  /* #fff 12px red */
}
#fed { inline-size: var(--space-4px); }`),
    ).toEqual([]);
  });

  it("accepts anything inside the token files and public assets", () => {
    expect(css(":root { --c: oklch(50% 0.2 30); --s: 4px; }", "packages/style/tokens.css")).toEqual(
      [],
    );
    expect(css("[data-theme] { --c: #fff; }", "packages/style/themes.css")).toEqual([]);
    expect(
      hits(checkTokens([file("apps/site/public/favicon.svg", '<path fill="#123456" />')])),
    ).toEqual([]);
  });

  it("rejects raw colours", () => {
    expect(
      css(`.a {
  color: #fff;
  background: rgb(0 0 0 / 50%);
  border-color: oklch(50% 0.2 30);
  outline-color: red;
  fill: color-mix(in srgb, var(--color-accent), white);
}`),
    ).toEqual(["6@2", "6@3", "6@4", "6@5", "6@6"]);
  });

  it("rejects pixel lengths other than 0, 1px and 2px", () => {
    expect(
      css(".a {\n  padding: 4px 1px;\n  margin: -8px;\n}\n@media (min-width: 640px) {\n}"),
    ).toEqual(["6@2", "6@3", "6@5"]);
  });

  it("honours rules-ignore with a reason, and only with a reason", () => {
    expect(css(".a {\n  width: 24px; /* rules-ignore: matches the icon grid */\n}")).toEqual([]);
    expect(css(".a {\n  width: 24px; /* rules-ignore: */\n}")).toEqual(["6@2"]);
  });

  it("checks <style> blocks, inline styles and SVG paint in markup", () => {
    const astro = `---
const sample = "<style> .x { color: #000 } </style>";
---
<svg><path fill="currentColor" stroke="var(--color-border)" /><path fill="#ff0000" /></svg>
<p style="color: #123; margin: 8px">x</p>
<p style="color: var(--color-text)">x</p>
<style>
  p { color: hsl(0 0% 0%); }
</style>`;
    expect(hits(checkTokens([file("apps/site/src/pages/x.astro", astro)]))).toEqual([
      "6@8",
      "6@4",
      "6@5",
      "6@5",
    ]);
    expect(
      hits(
        checkTokens([
          file("apps/site/src/components/react/A.tsx", '<i style={{ color: "#fff" }} />'),
        ]),
      ),
    ).toEqual(["6@1"]);
  });
});

describe("rule 7: Vapor", () => {
  it("accepts <script setup vapor>", () => {
    expect(checkVapor([file("a.vue", '<script setup lang="ts" vapor>\n</script>')])).toEqual([]);
  });

  it("rejects an SFC without it", () => {
    expect(
      hits(checkVapor([file("a.vue", '<template />\n<script setup lang="ts">\n</script>')])),
    ).toEqual(["7@2"]);
    expect(hits(checkVapor([file("b.vue", "<template><p /></template>")]))).toEqual(["7@1"]);
  });
});

describe("rule 8: nothing secret is tracked", () => {
  it("accepts .env.example", () => {
    expect(
      checkTracked(["apps/console/.env.example", "README.md", "apps/console/src/env.ts"]),
    ).toEqual([]);
  });

  it("rejects tracked env files and .specify", () => {
    expect(
      hits(checkTracked([".env", "apps/console/.env.production", ".specify/plan.md"])),
    ).toEqual(["8@1", "8@1", "8@1"]);
  });
});

describe("rule 9: toolchain", () => {
  const root = (extra = {}) => pkg("package.json", { engines: { node: ">=22.23.4" }, ...extra });

  it("accepts the current floor, a higher one and ordinary dependencies", () => {
    expect(checkToolchain([root(), file("pnpm-lock.yaml")])).toEqual([]);
    expect(checkToolchain([pkg("package.json", { engines: { node: ">=24.0.0" } })])).toEqual([]);
    expect(
      checkToolchain([pkg("apps/site/package.json", { dependencies: { astro: "^7" } })]),
    ).toEqual([]);
  });

  it("rejects a lowered or missing Node floor", () => {
    expect(hits(checkToolchain([pkg("package.json", { engines: { node: ">=22.1.0" } })]))).toEqual([
      "9@2",
    ]);
    expect(hits(checkToolchain([pkg("package.json", {})]))).toEqual(["9@1"]);
  });

  it("rejects a second linter, a styling tool, a preprocessor file and a second lockfile", () => {
    expect(
      hits(
        checkToolchain([
          root({ devDependencies: { eslint: "^9", "@emotion/react": "^11" } }),
          file("apps/site/src/a.scss"),
          file("apps/site/pnpm-lock.yaml"),
          file("package-lock.json"),
        ]),
      ),
    ).toEqual(["9@6", "9@7", "9@1", "9@1", "9@1"]);
  });
});

describe("rule 10: env is parsed once", () => {
  const env = file("apps/console/src/env.ts", "export const env = parse(import.meta.env);");

  it("accepts import.meta.env in env.ts and in an app without env.ts", () => {
    expect(
      checkEnv([
        env,
        file("apps/console/src/main.ts", 'import { env } from "@/env";'),
        file("apps/site/src/x.ts", "import.meta.env.DEV"),
      ]),
    ).toEqual([]);
  });

  it("rejects it elsewhere in that app", () => {
    expect(
      hits(
        checkEnv([env, file("apps/console/src/api.ts", "\nfetch(import.meta.env.VITE_API_URL);")]),
      ),
    ).toEqual(["10@2"]);
  });
});

describe("rule 11: pointer files", () => {
  const pointers = POINTER_FILES.map((path) => file(path, "# Pointer\n\nRead AGENTS.md.\n"));

  it("accepts short pointers, with frontmatter", () => {
    expect(checkPointers(pointers)).toEqual([]);
    expect(
      checkPointers([
        ...pointers.slice(1),
        file(POINTER_FILES[0], "---\nalwaysApply: true\n---\n\n@AGENTS.md\n"),
      ]),
    ).toEqual([]);
  });

  it("rejects a missing pointer, one that points nowhere and one that grew rules", () => {
    expect(hits(checkPointers(pointers.slice(1)))).toEqual(["11@1"]);
    expect(hits(checkPointers([...pointers, file(".cursorrules", "Use tabs.")]))).toEqual(["11@1"]);
    expect(
      hits(
        checkPointers([
          ...pointers.slice(1),
          file(POINTER_FILES[0], `See AGENTS.md\n${"- a rule\n".repeat(7)}`),
        ]),
      ),
    ).toEqual(["11@1"]);
    expect(hits(checkPointers([...pointers, file("apps/site/AGENTS.md", "more rules")]))).toEqual([
      "11@1",
    ]);
  });
});

describe("checkAll", () => {
  it("runs every check and sorts by file and line", () => {
    const findings = checkAll(
      [file("b.vue", "<template />"), file("a.css", ".a {\n  color: #fff;\n}")],
      [".env"],
    );
    expect(findings.map((f) => f.file).slice(0, 2)).toEqual([".cursor/rules/agents.mdc", ".env"]);
    expect(findings.some((f) => f.rule === 6 && f.file === "a.css" && f.line === 2)).toBe(true);
    expect(findings.some((f) => f.rule === 7)).toBe(true);
  });
});

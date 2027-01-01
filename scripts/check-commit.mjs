#!/usr/bin/env node
// Commit message rules from AGENTS.md ("Commits and pull requests", "No AI attribution").
// Zero dependencies. Three ways in:
//
//   node scripts/check-commit.mjs <file>         one message file (.githooks/commit-msg)
//   node scripts/check-commit.mjs --range A..B   every non-merge commit in the range (CI)
//   node scripts/check-commit.mjs --text         attribution check only, text on stdin (PR title and body)

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const TYPES = ["feat", "fix", "refactor", "test", "docs", "chore"];
export const SUBJECT_MAX = 72;
/** Folders whose sub-folder names are the allowed commit scopes. */
export const SCOPE_DIRS = ["apps", "packages"];

// Names that mean an AI tool wherever they appear.
const TOOLS =
  "claude|anthropic|chatgpt|openai|codex|copilot|gemini|gpt-?\\d[\\w.]*|aider|devin|windsurf|codeium";
// ponytail: these are also ordinary words ("pointer cursor"), so they only count next to
// "Co-Authored-By" or "generated with". Review catches the rest.
const AMBIGUOUS = "cursor|goose|cline|amp|jules|kiro|opus|sonnet|haiku|fable|ai|llm|an? ai|an? llm";
// The exception in AGENTS.md: the agent file names the repo needs in order to work.
const AGENT_PATHS =
  /\S*(?:CLAUDE|GEMINI|AGENTS)\.md|\S*copilot-instructions\.md|\.(?:cursor|claude)\/\S*/g;

const ATTRIBUTION = [
  [
    new RegExp(`^co-authored-by:.*\\b(?:${TOOLS}|${AMBIGUOUS})\\b`, "im"),
    "Co-Authored-By trailer for an AI tool",
  ],
  [
    new RegExp(
      `\\b(?:generated|written|created|authored|assisted)\\s+(?:with|by)\\s+(?:${TOOLS}|${AMBIGUOUS})\\b`,
      "i",
    ),
    '"Generated with …" attribution',
  ],
  [/\bAI[- ](?:generated|assisted|authored|written)\b|\u{1F916}/iu, "AI attribution phrase"],
  [/^[\w-]*session[\w-]*:\s*\S/im, "session trailer"],
  [
    /https?:\/\/\S*(?:claude\.ai|chatgpt\.com|chat\.openai\.com|gemini\.google\.com|cursor\.com|copilot\.microsoft\.com|\/session[_/])/i,
    "session link",
  ],
  [new RegExp(`\\b(?:${TOOLS})\\b`, "i"), "AI tool or model name"],
];

/** Text git would keep: no comment lines, nothing below the scissors line. */
const clean = (raw) =>
  raw
    .split(/^# -+ >8 -+\n/m)[0]
    .split("\n")
    .filter((line) => !line.startsWith("#"))
    .join("\n")
    .trim();

/** @returns {string[]} one message per AI attribution found */
export function checkAttribution(text) {
  const body = text.replace(AGENT_PATHS, "");
  const hits = ATTRIBUTION.filter(([pattern]) => pattern.test(body)).map(
    ([pattern, what]) =>
      `${what}: "${pattern.exec(body)[0].trim()}" (AGENTS.md, "No AI attribution")`,
  );
  return hits.slice(0, 1); // the patterns overlap; the first is the most specific
}

/** @returns {string[]} problems with a commit message; empty when it is fine */
export function checkMessage(raw, scopes) {
  const message = clean(raw);
  const [header = "", second] = message.split("\n");
  const errors = checkAttribution(message);
  // Messages git writes itself.
  if (/^(?:Merge |Revert ")/.test(header)) return errors;
  const m = new RegExp(`^(${TYPES.join("|")})(?:\\(([^)]*)\\))?!?: (\\S.*)$`).exec(header);
  if (!m) {
    errors.push(
      `header must be "type(scope): subject" with type one of ${TYPES.join(", ")}; got "${header}"`,
    );
    return errors;
  }
  if (m[2] !== undefined && !scopes.includes(m[2]))
    errors.push(`scope "${m[2]}" is not an app or package; use one of ${scopes.join(", ")}`);
  if (header.length > SUBJECT_MAX)
    errors.push(`header is ${header.length} characters; the limit is ${SUBJECT_MAX}`);
  if (header.endsWith(".")) errors.push("subject must not end with a period");
  if (second) errors.push("leave a blank line between the subject and the body");
  return errors;
}

function scopesIn(root) {
  return SCOPE_DIRS.flatMap((dir) => {
    try {
      return readdirSync(resolve(root, dir), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name);
    } catch {
      return [];
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(fileURLToPath(import.meta.url), "..", "..");
  const [mode, arg] = process.argv.slice(2);
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" });
  /** @type {[string, string[]][]} */
  let results;
  if (mode === "--text") {
    results = [["text", checkAttribution(readFileSync(0, "utf8"))]];
  } else if (mode === "--range" && arg) {
    const scopes = scopesIn(root);
    results = git("log", "--no-merges", "--format=%H", arg)
      .split("\n")
      .filter(Boolean)
      .map((sha) => [sha.slice(0, 9), checkMessage(git("log", "-1", "--format=%B", sha), scopes)]);
  } else if (mode && !mode.startsWith("--")) {
    results = [["commit message", checkMessage(readFileSync(mode, "utf8"), scopesIn(root))]];
  } else {
    console.error("usage: check-commit.mjs <file> | --range A..B | --text < text");
    process.exit(2);
  }
  const failed = results.filter(([, errors]) => errors.length);
  for (const [label, errors] of failed)
    for (const error of errors) console.error(`${label}: ${error}`);
  if (failed.length) {
    console.error(
      '\nSee AGENTS.md, "Commits and pull requests". Example: feat(site): add pricing page',
    );
    process.exit(1);
  }
}

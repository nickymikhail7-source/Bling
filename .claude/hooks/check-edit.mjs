#!/usr/bin/env node
// PostToolUse on Edit/Write: fast checks on the file Claude just changed.
// 1. Any text file: no em dash or en dash characters (Bling's writing rule).
// 2. A .ts/.tsx file in web/: run the TypeScript check.
// Exit 2 sends the problems back to Claude so it fixes them right away.
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, relative } from "node:path";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const file = input.tool_input?.file_path;
if (!file || !existsSync(file)) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const rel = relative(root, file);
const problems = [];

const ownsDashRule = !rel.startsWith(".claude/skills/") && !rel.startsWith(".claude/agents/impeccable-") && !rel.includes("node_modules") &&
  /\.(md|mdx|tsx?|jsx?|json|html|css|txt)$/.test(file);
if (ownsDashRule) {
  readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    if (/[\u2013\u2014]/.test(line)) problems.push(`${rel}:${i + 1} has an em or en dash. Rewrite without it.`);
  });
}

const web = join(root, "web");
if (/^web\/.*\.tsx?$/.test(rel) && existsSync(join(web, "node_modules"))) {
  try {
    execFileSync("npx", ["tsc", "--noEmit"], { cwd: web, stdio: "pipe", timeout: 120000 });
  } catch (e) {
    const out = `${e.stdout || ""}${e.stderr || ""}`.trim().split("\n").slice(0, 30).join("\n");
    problems.push(`TypeScript errors in web/:\n${out}`);
  }
}

if (problems.length) {
  process.stderr.write(problems.join("\n") + "\n");
  process.exit(2);
}
process.exit(0);

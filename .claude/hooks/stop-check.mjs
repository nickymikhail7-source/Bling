#!/usr/bin/env node
// Stop: before Claude says it is done, run the typecheck if anything in web/ changed.
// Exit 2 keeps Claude working with the errors. stop_hook_active prevents an endless loop.
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
if (input.stop_hook_active) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
let changed = "";
try {
  changed = execFileSync("git", ["status", "--porcelain", "--", "web"], { cwd: root, encoding: "utf8" });
} catch {
  process.exit(0);
}
if (!/\.(tsx?|css)\b/.test(changed) || !existsSync(join(root, "web", "node_modules"))) process.exit(0);

try {
  execFileSync("npm", ["run", "typecheck", "--silent"], { cwd: join(root, "web"), stdio: "pipe", timeout: 150000 });
} catch (e) {
  const out = `${e.stdout || ""}${e.stderr || ""}`.trim().split("\n").slice(0, 30).join("\n");
  process.stderr.write(`Typecheck fails in web/. Fix it before finishing:\n${out}\n`);
  process.exit(2);
}
process.exit(0);

#!/usr/bin/env node
// PreToolUse: stop Claude from reading, printing or editing secrets.
// Exit 2 blocks the tool call and shows the message to Claude.
import { readFileSync } from "node:fs";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const tool = input.tool_name || "";
const t = input.tool_input || {};

const secretFile = (p = "") => /(^|\/)\.env(\.[^/]*)?$/.test(p) && !p.endsWith(".env.example");
const block = (why) => {
  process.stderr.write(`Blocked by .claude/hooks/guard-secrets.mjs: ${why}\n`);
  process.exit(2);
};

if (["Read", "Edit", "Write", "MultiEdit"].includes(tool) && secretFile(t.file_path)) {
  block(`${tool} on ${t.file_path}. Secrets stay out of Claude's context. Use .env.example to document settings.`);
}

if (tool === "Bash") {
  const cmd = t.command || "";
  const touchesEnvFile = /\.env(\.local|\.production|\.development)?\b(?!\.example)/.test(cmd) &&
    /\b(cat|less|more|head|tail|grep|sed|awk|cp|source|\.)\b|>/.test(cmd);
  const printsKey = /\$\{?(ANTHROPIC_API_KEY|SUPABASE_SERVICE_ROLE_KEY|CLAUDE_CODE_OAUTH_TOKEN)\b/.test(cmd);
  const dumpsEnv = /(^|[;&|]\s*)(env|printenv|export -p|set)\s*($|[;&|])/.test(cmd);
  if (touchesEnvFile) block("this command reads or changes a .env file.");
  if (printsKey) block("this command uses a secret key variable directly.");
  if (dumpsEnv) block("this command would print every environment variable, including keys.");
}
process.exit(0);

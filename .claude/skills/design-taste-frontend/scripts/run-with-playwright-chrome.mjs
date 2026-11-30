#!/usr/bin/env node
// Bling addition (not upstream): runs a taste-skill script with CHROME_PATH
// pointed at Playwright's Chromium when CHROME_PATH is not already set, so the
// checks work without a system Chrome. Usage:
//   node run-with-playwright-chrome.mjs <script.mjs> [args...]
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const [script, ...args] = process.argv.slice(2);
if (!script) { console.error('usage: run-with-playwright-chrome.mjs <script.mjs> [args...]'); process.exit(2); }
const env = { ...process.env };
if (!env.CHROME_PATH) {
  try {
    const require = createRequire(path.join(process.cwd(), 'package.json'));
    const exe = require('playwright').chromium.executablePath();
    if (existsSync(exe)) { env.CHROME_PATH = exe; env.CHROME = exe; }
    else console.error('Playwright Chromium is not installed yet: run `npm run browsers`.');
  } catch { console.error('Playwright not found: run `npm install` first, or set CHROME_PATH.'); }
}
const r = spawnSync(process.execPath, [script, ...args], { stdio: 'inherit', env });
process.exit(r.status ?? 1);

# Design skills in this repo

Two open source design skills are vendored here as Claude Code project skills.
They load automatically when Claude Code runs inside this repo.

| Skill | Folder | Upstream | Pinned commit | License |
|---|---|---|---|---|
| Impeccable 4.12.1 | `impeccable/` (plus `../agents/impeccable-*.md`) | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | `e133001fee028d577d3640aecc107f4d6805cf34` | Apache 2.0 |
| tasteskill 2.5.1 | `design-taste-frontend/` | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | `952435f63acece7d2fcb4b4d3c1786c1c43603e0` | MIT |

Both were copied from the commits above and reviewed before install. Updating
means copying a newer commit over these folders and re-applying the changes below.

## Impeccable: what changed from upstream

- **Engine download disabled.** Upstream's `scripts/impeccable` launcher downloads a
  prebuilt Rust binary from GitHub releases on first run (checksum verified), or
  runs any `impeccable` found in `~/.impeccable` or on `PATH`. The binary is large
  and was not reviewed, so the launcher here is replaced with a fail-closed one. It
  runs only `$IMPECCABLE_BIN` or a binary you built yourself at
  `impeccable/scripts/bin/<os>-<arch>/impeccable` (gitignored). Otherwise it exits,
  and the skill's documented "Launcher unavailable" path takes over: Claude reads
  `PRODUCT.md`, `DESIGN.md` and the `reference/*.md` playbooks directly. All the
  design guidance still works; the automated detector, `shot`, and `live` modes do not.
- **Hooks not installed.** Upstream ships `.claude/settings.json` hooks that run the
  engine on every session start, every Edit/Write, and every stop. They are left out.
- **Removed:** `impeccable.cmd` (Windows), `scripts/data/` (engine font index), and
  the `live-browser*.js` / `modern-screenshot.umd.js` scripts (only used by `live`,
  which needs the engine).

To turn the engine on later, build it from the pinned source and drop it in place:

```sh
git clone https://github.com/pbakaus/impeccable && cd impeccable
git checkout e133001fee028d577d3640aecc107f4d6805cf34
cargo build --release -p impeccable
mkdir -p <bling>/.claude/skills/impeccable/scripts/bin/darwin-arm64
cp target/release/impeccable <bling>/.claude/skills/impeccable/scripts/bin/darwin-arm64/
```

## tasteskill: what changed from upstream

- **Stop hook narrowed.** Upstream's hook (in `SKILL.md` frontmatter) searches several
  folders, including `~/.claude` and `~/.agents` in your home folder, for a `gate.mjs`
  and runs the first one with Node. Here it runs only
  `$CLAUDE_PROJECT_DIR/.claude/skills/design-taste-frontend/scripts/gate.mjs`, and
  exits quietly if that is missing. It also stopped writing debug files with env values.
- **Playwright Chromium for the finish gate.** If `CHROME_PATH` is unset, the hook
  points it at Playwright's Chromium (from this repo's `node_modules`), so the gate's
  headless checks run without a system Chrome. Added
  `design-taste-frontend/scripts/run-with-playwright-chrome.mjs` for manual runs.

What the scripts do, from review: they render your local page in headless Chrome
over the DevTools protocol, and lint copy, layout and assets. Network use is limited
to fetching icons from jsDelivr, licensed photos from Wikimedia Commons and Picsum,
map data from Overpass (one demo bake script), and Google Fonts links in generated
CSS. No telemetry, no shell-outs beyond Node and Chrome, and the gate only checks
local pages (files, localhost, `*.test`).

## Setup on a new machine

```sh
npm install            # installs pinned Playwright
npm run browsers       # downloads Playwright's Chromium
```

`.mcp.json` also registers the Playwright MCP server (`@playwright/mcp@0.0.85`),
so Claude can open, click through and screenshot pages it builds. Claude Code asks
once before enabling a project MCP server.

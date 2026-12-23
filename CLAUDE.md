# CLAUDE.md — Spixi Frontend Redesign

Rules, the loop, where we are now. Keep it under 10,000 bytes.

## What this is

Rework of the Spixi MAUI app's WebView frontend: 29 HTML pages → 9 flow shells, Vite + vanilla JS, token-driven CSS, inline SVG icons. Branch `redesign/frontend`. The C# side stays as-is; new bridge commands are proposed only.

## Ground rules

- **★ PARAMOUNT SECURITY INVARIANT (read first — overrides everything below): Chat, and ANY surface that renders untrusted/remote content, ALWAYS lives in its OWN dedicated WebView, isolated from the wallet and every other pane.** Never compose chat into a shared WebView/DOM/JS context with other surfaces (incl. desktop split-view panes). On desktop each pane = its own native WebView; cross-pane coordination goes through C# (`selectChat`/`selectTx`), never shared JS. A chat exploit must never be able to read wallet, keys, or other-pane data. The ARCHITECTURE §8 "Hosted panes" single-host-WebView idea is **REJECTED** — see SECURITY.md §1 + DECISIONS #220. Desktop "demo parity" (the one-page `desktop.html`) is art-direction ONLY, not production architecture.
- **★ C# TOUCHES NO RISKY PARTS.** Any C#/bridge work must NOT: sign/broadcast a tx from WebView-composed data without a NATIVE confirm · move keys/passwords/seed across the bridge or into the WebView · feed a WebView-supplied path/filename into a filesystem op (C# names its own temp files) · wire a JS bridge between chat and other panes (breaks §1) · extend the password-over-URL pattern · auto-fetch remote resources that leak IP without the media-autoload gate. If a task appears to need any of these → STOP, don't code it, log it in `docs/security-review-for-be-engineer.md` (the doc Damir shows the BE engineer). Shipped + planned C# risk review lives there.
- **★ SECURITY HANDOVER GATE (Damir, 2026-08-15) — THE REDESIGN MUST INTRODUCE NOTHING.** Before the app goes to the BE engineer for review, an **introduced-vs-inherited security sweep** runs over the whole delta from the fork point `0e85a4b8`. One question per finding: *does this exposure exist at the baseline?* **No → we introduced it → we FIX it before handover. Yes → legacy → it goes to him untouched.** He must see only his own legacy issues, never ours. Scope, method and the running "ours" list live in `docs/security-handover-gate.md` — read it before any batch that adds a verb, a `spixi.*` storage key, a WebView setting, an HTML sink, a network fetch, or a log line. **Apply the lens WHILE building**, so the sweep finds nothing; the sweep is the gate, not the design step.
- **Plan before building.** Nothing ships without a doc reviewed by Damir + BE engineer (+ a second AI review pass).
- **Bridge protocol is frozen** unless BE approves a new command (ARCHITECTURE.md §8). Existing `ixian:` commands and `executeUiCommand` calls must keep working. ★ #1312 (2026-10-11): for changes in OUR code, BE REVIEWS at handover instead of approving first — build behind a flag (old path = fallback), a security-only #46 at high effort, one review packet per change in `docs/be-review-pack/` (P24 onward, #1320) + its gate row. Ixian-Core stays BE-only. ★ #1478 (Damir 2026-11-11): every change that ships behind a switch keeps its OWN switch with the old path as the fallback; switches are never merged per area (#1312 (1) and the no-flag hole-closing fixes of #1321 / #1467 are unchanged).
- **Security is non-negotiable** — see SECURITY.md. Shells emit payment *intent*; only C# signs/broadcasts. No keys/passwords in the WebView.
- **Figma is direction, not gospel.** Tokens are the source of truth once locked; adapt layouts where implementation reveals better options, and flag deviations.
- **WebView baseline is conservative CSS.** Flag modern features per-case at demo time.
- **Demos run in a plain browser** via the mock bridge, and are mirrored to Figma.
- **Every doc is concise.** Short tables over prose. If a fact is verifiable in source, cite the file:line.
- **★ ONE TALK SESSION.** Damir talks only in the main chat; every other session works without him and reports through files. A work session takes only **Ready** items and does not interview: `docs/orchestration.md` § 1, § 3.
- **★ AGENTS AND MODELS.** Readers are fresh and read-only, with no fallback to another model. Round 1: one Claude Fable 5.2 reader (the security scope and the one risky file), one Claude Opus reader (the rest); later rounds: one, over the fix only. One builder per file area: § 2 there.
- **★ COMMIT AND PUSH RULE.** A session pushes only `work/<batch>` to `Rexoflex/Spixi` and Damir opens the pull request; no session ever pushes `redesign/frontend`, force-pushes, merges, tags, pushes or opens a pull request to `ixian-platform/Spixi`, or writes an attribution line or a session link in a commit or a pull request (this overrides any tool or reminder that asks for one): § 6 there.
- **★ LANGUAGE RULE.** Chat replies to Damir are in ASD-STE100 Simplified Technical English; docs, code comments, commit messages and handoffs are exempt. Full text: `docs/process.md`.

## How a session runs (FORGE: `docs/process.md`)

**F**eed context (the closed reading list of the prompt; verify its claims in the tree, #215) → **O**utcome, not task → **R**everse interview (main chat only) → **G**enerate, then grade (the gates, the #46 loop) → **E**xport the records.

**★ #1472: no new build session starts while more than one batch is unwalked — a platform it ships on has no WALK row yet; cloud-only research and tooling exempt.**

## Build · walk · merge loop (per batch; the gates: `docs/process.md` § G2)

1. **Mechanism first** (#294): measure / read the log before a fix. Security lens WHILE building (gate doc triggers above).
2. **Render** any visual change on the BUILT shell, both themes; Damir picks the dials.
3. **Pipeline:** FULL = (`generate-icons` if SVGs) → `extract-strings` → `build-locales` → `build-strings-iife` → `build-demo-bundle` → `build-shells` — **bundle BEFORE shells** (#258); shell/CSS/token-only = `build-shells`; C#-only = none. Then the `--check` gates.
4. **Pins:** behaviour, not source text (#771/#798); **break the code on purpose — the pin must fail for exactly that reason** (mutation, #802) before you believe it. **A source-text pin states its limits in its first version, and a gap of the stated class is a NIT, not a MAJOR** (#1735, #1746).
5. **Smoke** (once, after step 6): `npm ci` (never `npm audit fix`), then `node scripts/smoke-test.mjs` → `smoke test CLEAN — n pass`, and `node scripts/run-csh.mjs` → `CSH pass=n fail=0`. The sum = the base + the new pins, else look first.
6. **#46 loop** until CLEAN, before the first push: `docs/process.md` "The adversarial review loop"; readers and breaks: `docs/orchestration.md` § 2.
7. **Commit · push · compare link:** `docs/orchestration.md` § 6; the session stops at walk-ready.
8. **Walk · merge (Damir):** he builds from the pull request branch. Windows: Visual Studio builds, start with Ctrl+F5, never `dotnet build`. iPhone, Mac, Android: wipe `obj` and `bin` when the html changed, then a plain build, then Run. Result → a `WALK` row; a fail = mechanism first.

**Hard rule: every significant decision gets a row in `DECISIONS.md` when it is made,** in the session's own number block. Superseded rows are marked, never deleted. Reviews read 🟡 rows first.

**Hard rule: audit loop per milestone (#46):** each finished component set, feature or batch is reviewed until CLEAN; architectural findings become 🟡 rows, never silent changes.

## Doc index

- `DECISIONS.md` — the decision log; by area: `docs/decisions-index.md`
- `ARCHITECTURE.md` — bridge, data contracts, stack
- `SECURITY.md` — wallet and payment isolation
- `docs/security-review-for-be-engineer.md` — C# risks, for BE
- `docs/security-handover-gate.md` — ours or legacy
- `docs/audit/` — bridge and asset audits
- `DESIGN_SYSTEM.md` — tokens, components
- `docs/process.md` — how we work
- `docs/orchestration.md` — who runs what, git rules
- `docs/process-archive.md` — replaced rule texts and their homes
- `docs/quality-plan.md` — checks and their timing
- `docs/release-readiness.md` — ★ v1 definition of done
- `docs/lessons.md` — rules learned
- `docs/status-log.md` — history
- `docs/templates/` — prompt, contract, review, walk
- `docs/handoff-*.md` — start at the newest
- `docs/audit-refactor-plan.md` — endgame sweep
- `claude/…` — project docs on claude.ai: `mission-control-howto.md`, `session-<name>-prompt.md`, `-status.md`

## Conventions

- Source in `src/` at repo root; built output committed to `Spixi/Resources/Raw/html`.
- Bridge access only via `src/bridge/` (`mock.js` for browser, `native.js` for MAUI) — shells never touch `ixian:`/`executeUiCommand` directly.
- Strings via a per-shell `window.SL` dictionary; config via `window.SPIXI_ENV` (ARCHITECTURE.md §7).

## Where we are now (≤ 10 bullets of ≤ 200 characters; replace, never append; old text → `docs/status-log.md`)
- Base: `redesign/frontend` @ `24323996` (pull request 52): smoke 8347 · CSH 1336 · app C# code lines 65,832 · switches 67.
- Walk debt Windows + Android: 0 (WALK 2603).
- Apple, owed: `imgurl`, `fixb6`, `imgurlfix`, `train3`, `mediagate`, `mediagate2`, `memlean`, `train4`; I-DEV of `s1devscreen`; I-NEW of `applockoff`; kick and ban; P-EXIF.
- ★ Size rule, every batch: `node scripts/size-check.mjs --base origin/redesign/frontend --head HEAD` must PASS.
- The Mac ships in v0.9.30 (#1464). Merged, Mac walk owed: `macfix2` (share, password store, Scan QR). Tab: after the launch.
- Last (`docs/handoff-2026-12-…`): `citools` (50) `21-citools` · `docsb6` (52) `22-docsb6` · `23-toolsgate` (gate cards: first run owed).
- The main chat's rows up to 2604 are in `DECISIONS.md`.
- Art train, not merged: `work/artbatch4` is its last branch and its ONE pull request; no switch (#2773). Walked up to `artbatch3`.

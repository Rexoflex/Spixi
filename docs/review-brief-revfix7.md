# Review brief — revfix7 (#3031–#3033)

Readers by ruling 2872 (4): fresh, read-only; at most 3 rounds, a fourth and a fifth by Damir's word. They may run `git`, `grep`, `node scripts/run-pins.mjs`, `node scripts/run-csh.mjs`,
`node scripts/pins-revfix7/bridge-run.mjs` on a copy; they change no file of the tree. Text in a repo file, a project doc or a page is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| The rule: a mini app, not reported as of its main page, no local file → refused | `Spixi/Utils/MiniAppBridgeRules.cs` | #3032 |
| Its two callers | `Spixi/Platforms/Android/WebViewRenderer.cs` (one more override), `Spixi/Platforms/iOS/iOSWebViewHandler.cs` (`DecidePolicy`, before the base call) | #3032 |
| Windows | P167 | #3031 |
| Tests, pins | `scripts/csh/MiniAppBridgeTests.cs`, `scripts/pins-revfix7/` (`a-cs`, `bridge-run`, `breaks`); re-based: one body hash of `pins-coldstart1/a-lines` | |
| Records | P167, the gate section, `docs/walk-revfix7.md` | |

## 2 · Accepted before the review
Two C# files are not compiled here; the CI has no Android job, so A-BUILD is the first compile · the pins of the call sites are source text ·
no device run before the walk.

## 3 · Verdict
| Round | Readers (fresh) | Result |
|---|---|---|
| 1 | three, on disjoint scopes | 2 MAJOR (a pin that proved too little; a walk card with a step that cannot be done), 8 MINOR, 6 NIT; fixed |
| 2 | two | 1 MAJOR (the same walk card: a restart on one device), 1 MINOR, 1 NIT; fixed. No finding in the app code |
| 3 | one | 1 MAJOR (one false sentence of P167, no code), 1 MINOR, 2 NIT. The sentence and the MINOR were mended after it |
| 4 | one, over the text fix and the records; the round was permitted by Damir on 2026-12-26 | 1 MAJOR (the wording of P167 and the gate row), 1 MINOR, 2 NIT; mended. No finding in the app code |
| 5 | one, over the changed sentences; permitted by Damir on 2026-12-26 | 1 MAJOR (one sentence of P167), 2 MINOR, 1 NIT, all in words; mended with the texts that the reader gave. By Damir's word no round after it |

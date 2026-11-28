# Handoff — session imgurl fix (`imgurlfix`), 2026-11-28

Lead Claude Opus (high effort). Prompt `claude/session-imgurlfix-prompt.md`; re-run `claude/session-imgurlfix-rerun.md` (Damir's
option (a), ruling #2161). DECISIONS #2122–#2127 · lessons L341–L342 · no packet. Status doc `claude/session-imgurlfix-status.md`.

## 1 · Where things are
- Branch `work/imgurl` = `86eb39d6` (imgurl, 8 commits) + `031cb1a6` (the merge of `redesign/frontend` @ `e3d69266`, train 1 +
  train 2) + `0ea37885` (the allow-list) + the records. A fast-forward of `86eb39d6`. Damir opens ONE pull request with
  https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/imgurl?expand=1 (the title and the description: the status doc).
- No app file changed in this session: `git diff 031cb1a6 HEAD -- Spixi/` is empty. imgurl's C# is still uncompiled on the PC
  (Windows: `redesign-ci`; iPhone and Mac: `apple-compile`; Android: the walk's A-BUILD).
- Walk: `docs/walk-imgurlfix.md` = the page "Spixi walk — imgurl on the new base" (one card per row). It replaces
  `docs/walk-imgurl.md` for this branch: the same rows, the new set-up, the before-number on `e3d69266`, the seed check.

## 2 · The first stop and the re-run
The first run stopped on item 2 (12:50, nothing pushed): the view of `iOSWebViewHandler.createMediaView` is the native view of
EVERY trusted shell WebView while `MediaOrigin` is ON, so the prompt's "no bridge" and "no remote URL" could not hold. The re-run
checks (a), (b') "nothing beyond MAUI's own shell view", (c') the same for remote loads, (d) "a page that made no grant gets
nothing"; what was read for each is in #2122 with file:line (MAUI 10.0.71 source compared line by line).

## 3 · What the next session must know
- **The census cannot count.** It matches setting · file · value (`scripts/quality/isolation-check.mjs` head): an identical second
  `SetUrlSchemeHandler` in the same file is covered by the same row. `pins-imgurlfix/a-nogrant` n1 counts the calls in the whole
  tree (#2124, L342). A change of the scheme handler's site must update n1, n4 and the census row together.
- **Least privilege is owed, not built (#2125):** the Mission Control item "iPhone / Mac: give the media scheme handler only to the
  chat page's WebView" (phase Later); the P113 line asks the BE engineer.
- **The before-number base moved:** `docs/walk-imgurlfix.md` A-BUILD-BASE builds `e3d69266` (the base of this pull request), not
  `ae7b8303`.
- The seed button still has no guard (#1977 (2)): the walk says "press ONCE and wait".
- Recorded for `docsb3`, unchanged from imgurl: the list in `claude/session-imgurl-status.md`.

## 4 · Numbers
Smoke `BASELINE OK — 7739 pass / the 2 KNOWN` (= 7657 + 62 + 20; observed on `22ee6cbc` and on `61bbccb7`; one run killed by the memory
group at 6.1 GB — use `node --max-old-space-size=4608` in this cloud twin) · CSH `pass=1018 fail=0` · isolation check 0 findings ·
`gate-diff.mjs --base e3d69266` OK · both `--check` gates · cs-syntax-check 303 files · size PASS (R1 app C# +499 against `e3d69266`;
this session +0). Cloud twin: Ixian-Core @ `097341a`, `npm ci` (jsdom 29.1.1), Node 22.23.5, .NET SDK 10.0.115,
`TZ=America/Los_Angeles`.

## 5 · Review
CLEAN at round 3 (the last permitted): the Fable 5.2 security reader 0 · 3 · 4 (all four criteria HOLD), Opus 0 · 1 · 3. Rounds
and fixes: `docs/review-brief-imgurlfix.md` § 4 and § 5. **Owed (#2127):** two pin gaps of the media view — the body of
`withMediaRule` and the `ConnectHandler` delegates as unconditional; `_mediaScheme` at disconnect; gate-diff and `SetUrlSchemeHandler`.

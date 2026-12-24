# Handoff — artbatch4, 2026-12-23

## 0 · State
- **Later the same day (#2789): this branch gets no pull request of its own.** It is merged into `work/fixb9`, the ONE pull request of the train; the walk is `docs/walk-fixb9.md`.
- `work/artbatch4` from `work/artbatch3` @ `8e15505a`; the base `redesign/frontend` @ `24323996` (docsb6, documents only) is merged in as the first commit. DECISIONS #2771–#2774 · L431 · no packet. **The last branch of the art train and its ONE pull request** (`artbuild`, `artbuild2`, `artbatch2`, `artbatch3`, `artbatch4`); no switch (#2773).
- Numbers: `smoke test CLEAN — 8399 pass` (8395 + 4 new rows, none retired; one run, 64 minutes) · CSH `pass=1336 fail=0` · both `--check` gates · `cs-syntax-check` · `size-check` PASS · `gate-diff` MISSING 0. App C# +0, bridge +0, strings +0. Review: `docs/review-brief-artbatch4.md` § 3.
- `src/**` against `artbatch3`: `settings-screens.js` +15 / −14 (code: 4 lines in, 4 out), `settings-screens.css` +11 / −6, `tokens.css` 22 lines changed. No builder: the lead wrote it.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| The sent bubble in dark, 12 % less colour; the sent cards of Aurora and Spixi | `tokens.css` | #2771 |
| Chat appearance: the bubble controls in the preview card; Canvas and Background in one card | `settings-screens.js` (where elements are appended), `settings-screens.css` | #2772 |

The sent bubble, measured on the built chat in Chromium (before → after):
| Canvas | Sent | White text | Meta ink | Time and ticks as painted | Read tick | Against the received bubble |
|---|---|---|---|---|---|---|
| Mist | #1C4A95 → #244B8D | 8.16 → 8.15 | 7.21 → 7.20 | 4.40 → 4.44 | 6.45 → 6.44 | 1.91 → 1.92 |
| Iris | #4B30B7 → #4A38AB | 8.35 → 8.22 | 7.38 → 7.26 | 4.45 → 4.42 | 6.60 → 6.50 | 1.87 → 1.90 |
| Spixi | #3A49B5 → #3D4DAA | 7.18 → 7.07 | 6.34 → 6.25 | 3.98 → 3.94 | 5.67 → 5.59 | 2.18 → 2.21 |
| Meadow | #136040 → #215E42 | 7.24 → 7.32 | 6.40 → 6.47 | 4.01 → 4.06 | 5.73 → 5.79 | 2.16 → 2.13 |
| Aurora | #6931AC → #6639A2 | 7.62 → 7.52 | 6.74 → 6.65 | 4.14 → 4.12 | 6.03 → 5.95 | 2.05 → 2.08 |
| Dusk | #A52564 → #9E3164 | 6.59 → 6.53 | 5.82 → 5.77 | 3.57 → 3.62 | 5.21 → 5.16 | 2.37 → 2.39 |
| Ocean | #18729A → #2A7194 | 5.14 → 5.17 | 4.54 → 4.57 | 3.03 → 3.09 | 4.06 → 4.09 | 3.04 → 3.02 |

The pinned column (two columns, 14 languages, px): window 700 → card 616, preview 332 · 800 → 716, 432 · 1,100 → 924, 640 · 632 → 548, 264 (the last pinned height) · under it the column scrolls with the page.

## 2 · Pins
#2774 has the list. No row retired, no floor lower. 23 breaks in one runner, each red for its own reason.

## 3 · Not checked, and for whoever comes next
- Recorded, not changed: `docs/review-brief-artbatch4.md` § 2 (big text in a low window; the older overlap at 320 px).
- Two columns start at 720 px of CONTENT: with the rail of the app that is a window of about 840 px.
- Not tested: WebKit, a WebView of the app itself. The row batch writes the main chat's rows, the readiness rows and the line of the pack about "no switch".

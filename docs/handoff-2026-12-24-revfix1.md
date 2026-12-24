# Handoff — revfix1, 2026-12-24

## 0 · State
- `work/revfix1` from `redesign/frontend` @ `94209ed3`. Batch 1 of chain B of the review fix train; `revfix4` starts from this branch. DECISIONS #2876–#2878 · L441 · no packet · no switch · no C#.
- Numbers: SMOKE · CSH not run (no C# changed; the base has 1339) · app C# code lines 65,833 · switches 67 · `size-check` PASS · both `--check` gates · `gate-diff` MISSING 0. Review: `docs/review-brief-revfix1.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| Delete account says that the wallet goes (it, id, lt, cn, ja) | `src/strings/draft/` + the built files | #2876 |
| 25 more danger texts corrected (id, lt, ja, sr, ru, sq) | the same + `Spixi/Resources/Raw/lang/` | #2877 |
| Pins, 12 breaks | `scripts/pins-revfix1/` | #2877 |

## 2 · For whoever comes next
- **A translation is edited in `src/strings/draft/<code>.json`,** or in `Spixi/Resources/Raw/lang/<code>.txt` when `build-locales` takes the text from there (a legacy id with the same English wins over the draft, except in sq-al). `src/strings/<code>.json` and `.js` are built.
- **You change the English of Delete account:** `pins-revfix1` d4 goes red. Read all 13 translations, then put the new English into the pin.
- **Open, for Damir (the status doc has the tables with ready texts):** 31 danger keys show English in it, id, lt, cn, ja (leave group, remove contact, cancel request, "No answer from the app. Check your wallet activity before you try again."); "ban" is "block" in es, fr, ja, sr; 11 wrong native texts that no code uses; 4 native texts of the restore and send errors show English in every language but sq-al (three restore-file errors, "This amount plus the network fee is more than your available balance.").
- The app's Decline button says "Ignore" in es, fr, ja, pt (`decline`); the tip text follows it. Change both or none.

## 3 · Owed
The walk `docs/walk-revfix1.md` (Windows, A52s) on the ONE build of the train's last batch.

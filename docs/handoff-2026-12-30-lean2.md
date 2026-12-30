# Handoff — double blocks of the chat page became one (`lean2`), 2026-12-30

## 0 · State
- `work/lean2` on `work/walkfix13` @ `16d777eb` (#3531–#3533, L495, no packet). Not merged, not walked.
- Numbers: `smoke test CLEAN — 8851 pass` (one full run, alone, at `8d24191f`; behind it only numbers in the records) · CSH `pass=1605 fail=0` · app C# code lines 68,894 (−164) · switches 78 · verbs 202 · the `--check` gates, `cs-syntax-check`, the bridge contract, the isolation check, size PASS, gate-diff MISSING 0 · MSBuild harness: every scenario held, `--fake` and `--real` · `equal-run.mjs`: 80,725 cases, 0 different, 11 of 11 breaks red · `breaks.mjs` 18 of 18.
- ⚠ C# UNCOMPILED: `SingleChatPage.xaml.cs`, `SingleChatPage.MediaOrigin.cs`, `HomePage.xaml.cs`, `ViewerImage.cs`. `ChatHeal.cs` and `S10FixRules.cs` compile in the C# harness. All C# of the app was bound by Roslyn with Core and without the MAUI libraries, base against head, for Windows, Android, iPhone and Mac: no new error (a name that is wrong on purpose is found).

## 1 · What is built
`docs/review-brief-lean2.md` part 1; what stays and why: #3532.

## 2 · For the join
- Hashes made again, each after a look at the diff: `page` (`pins-imgurl/b-page`), `scp` and `SCP_LINES` (`pins-honesttick/b-cs`), `sclRest` (`pins-histcs/a-path`), `logging` (`pins-histcs/b-lines`: 183), `undo` (`pins-quotebox2/a-sweep`), `BASE_HP` (`pins-macfixa/b-icon`), `HOME_BASE_SHA` and `HOME_LINES` (`pins-renewkeys/b-cs`). A join that changes one of the two pages makes them again.
- Four comments in `Platforms/*/SThumbnail.cs` name `ViewerImage.dataUriOf` as the only caller of `makeViewerJpeg`: its callers are `ViewerImage.jpegHeld` and the media send of `SingleChatPage`.
- No page file, no text, no switch: no build of the pages.

## 3 · Owed
- The compile, and the walk `docs/walk-lean2.md` (2 cards, about 8 minutes) with the next join.

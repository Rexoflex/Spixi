# Handoff — one rule for the shown name, three small points (`scanfix`), 2026-12-30

## 0 · State
- `work/scanfix` on `work/walkfix13` @ `16d777eb` (#3521–#3524, L494, no packet). Not merged, not walked.
- Numbers: `smoke test CLEAN — 8862 pass` (8851 + 11; one full run to its end, alone, on the last code and tests) · CSH `pass=1609 fail=0` (1605 + 4) · app C# code lines 69,069 (+11) · switches 78 · verbs 202 · the `--check` gates, `cs-syntax-check`, the bridge contract, the isolation check, size PASS, gate-diff MISSING 0 · MSBuild harness: every scenario held, `--fake` and `--real` · 48 deliberate breaks, each red as planned · `chat.html` and `index.html` are smaller than before.
- ⚠ C# UNCOMPILED: `Spixi/Utils/SConfirm.cs`, `SPayments.cs`, `DownloadsIndex.cs`, `Spixi/Pages/MiniApps/MiniAppPage.xaml.cs`, `AppNewPage.xaml.cs`, `Spixi/Pages/Launch/LaunchPage.xaml.cs` (this one runs in the harness `pins-revfix3/flow-run`). `MemberNameRule.cs`, `AuditRules.cs`, `AddAgainRules.cs`, `GroupAvatarRule.cs`, `SNotificationPrefs.cs` compile in the C# harness. `FileRowRules.cs`: one comment.

## 1 · What is built
`docs/review-brief-scanfix.md` part 1; what was accepted: part 2; the rounds: part 4. The recorded points: the status doc of the session.

## 2 · For the join
- Hashes made again, each after a look at the diff: `launchBytes` and the two files of d8 (`pins-defaultsb/a-defaults`), `TODAY_SHA`, `FILE_FROZEN` (`pins-fixb1/a-confirm`), `FIXB1_NONWIN_SHA` (`pins-fixb2/a-confirm-focus`), `PAY_BASE_BYTES`, `PAY_FILE_REST`, `APP_BASE_BYTES`, `APP_HA_REST`, `APP_FILE_REST` (`pins-fixb2/d-pay-confirm`), `BASE_REST` (`pins-fixb3/a-miniapp-guard`). A join that changes `LaunchPage`, `SConfirm`, `SPayments` or `MiniAppPage` makes them again.
- A new place that shows a contact uses `realNick`; `pins-scanfix/a-names` N6 looks for a name that is compared with an address by hand.
- Build the pages again. No Developer row, no switch, no verb, no text.
- The walk sheet names a script for the card RESTORE (`walk-start`, `start`, `put-back`): made with the names of the join.

## 3 · Seen, not of this batch
- `pins-pushfreeze/push-run.mjs` and `pins-pushfix/account-run.mjs` do not build, on the base too: their stand-in for `Node` has no `fetchMayBegin`.

## 4 · Owed
- The compile, and the walk `docs/walk-scanfix.md` (3 cards, about 9 minutes) with the next join.

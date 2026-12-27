# Handoff — revfix13, 2026-12-27

## 0 · State
- `work/revfix13` on `work/train8` @ `5edb05d4` (merged into `redesign/frontend` as `3bc28d1d` while this session ran, with the same files). DECISIONS #3231–#3233 (#3234–#3240 stay empty) · L469 · packet P179. No switch, no verb, no push; one new text. No change in Ixian-Core, `Node.cs`, `chat.html`, `src/`, the native confirm dialog.
- **C# UNCOMPILED by the app's project:** `SPayments.cs`, `ArrivalGuard.cs`, `StreamProcessor.cs` (one line), `SingleChatPage.xaml.cs` (`updateRequestFundsStatus`). The first two were compiled and RUN with the real Ixian-Core `097341a`.
- Numbers: `smoke test CLEAN — 8598 pass` (8591 + 7) · CSH `pass=1471 fail=0` (1457 + 14) · app C# code lines 67,399 (+57; the limit was 60) · switches 70 · 23 deliberate breaks, each one caught (two of them count a case with threads: `docs/review-brief-revfix13.md` § 3) · the run with the real Core: 31 of 31 cases, on the base 22 of them are wrong. Review: CLEAN at round 4, `docs/review-brief-revfix13.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| The answer to a request is kept | `ArrivalGuard.change`, `SPayments.rowsWith`, `answerRequest`, one line in `StreamProcessor.cs`, `updateRequestFundsStatus` | #3231 |
| The words after a throw in a send | `SPayments.textAfterThrow`, `queuedPayments`; `wallet-send-noanswer-text` in 14 language files | #3232 |
| Tests | `RevFix13Tests` (14), `scripts/pins-revfix13/` (`a-cs` in the smoke; `breaks.mjs`, `pay-run.mjs` by hand) | |

## 2 · For whoever comes next
- **A stored row that is changed in place goes through `ArrivalGuard.change`.** The older places that change a row and call `markDirty` (a delete, a tip, "sent") are not moved yet.
- **`pay-run.mjs` is the tool for each change beside a payment:** the real Core with the real `SPayments.cs`, in one minute, with a throw at a chosen place. Without nuget.org it takes the four libraries from a folder (`--libs`).
- The page has nothing to change: it shows the reason that comes with "fail", in `home.html`, `chat.html` and `contact_details.html`.
- Hash pins that moved, for the join: `pins-honesttick/b-cs` (`spCode`, `scp`, the 14 language files), `pins-imgurl/b-page` (`page`), `pins-histcs/a-path` (`sclRest`, seven counts), `pins-s5/p0`, `pins-defaultsb/a-defaults` and `pins-fixb2/d-pay-confirm` (`SPayments.cs`).

- **Owed to `ArrivalGuard.change`, with the next change of that file:** one statement for a gap of microseconds (P179 "Left open", first point), with pin r7 and the breaks g6, g7.

## 3 · Owed
The walk `docs/walk-revfix13.md` (four cards, two payments of 0.01 IXI) on the joined build · the first compile · P179 read by the backend engineer.

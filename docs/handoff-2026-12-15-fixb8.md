# Handoff — fix batch 8 (`fixb8`), 2026-12-15

## 0 · State
- `work/fixb8` on `redesign/frontend` @ `595f9c18` (pull request 44, train 7). No C# change, no bridge change, no switch. DECISIONS #2501–#2504 · L407 · no packet.
- Numbers: @@NUMBERS@@

## 1 · What is in
| Item | Files | Row |
|---|---|---|
| 1 The privacy words (Damir's copy) | `docs/legal/privacy-policy.md` (3 lines), `PRIVACY_HELD_SUMMARY` and its comment (`src/components/launch-shell.js`), the baked and built files; pin `pins-fixb8/a-words` (4), `breaks-a.mjs` (16), `a-policy-render.mjs`, `docs/renders/fixb8-policy/` | #2501 |
| 2 Two CI findings of pull request 44 | `namesKey` in `scripts/pins-renewkeys/b-cs.mjs`, f8 and f9 in its `breaks-a.mjs`; one row in `docs/security-handover-gate.md` (section `fixb7`) | #2502 |
| 3 Core ask OPENFAIL-5 | `docs/be-review-pack/core-asks.md` | #2503 |

## 2 · The truth check of § 4.4 (`flagPushRow` OFF: every release build)
- (a) No row, OneSignal for every account: the cap `pushProvider` is withheld (`PushRowRules.capGiven`), `SNotificationPrefs.pushProviderEnabled` reads On whatever is stored (`PushRowRules.preference`).
- (b) With the phone's notifications off the SDK still starts: Android `registerEarly()` and `initialize()`, iPhone `initialize()` call `OneSignal.Initialize` before any permission step, and Android gives consent from the preference alone.
- (c) No code deletes the record: the only request of our own is the opt-out `PATCH` of P144, not reachable while the switch is OFF; there is no `DELETE` and no user delete call.
- 🟡 Two notes for Damir (the words are not changed): (1) Account › Notifications keeps the switch "Allow notifications". It only hides notifications; the push and OneSignal go on. So "no switch for push" is true of OneSignal, but a user may take that row for one. (2) § 11 says the push token is "removed when you … turn off notifications"; § 4.4 says this does not delete OneSignal's record. Our code removes nothing then; what OneSignal does with the token is not in this repo.

## 3 · Corrected against the prompt
- Item 3: the prompt's text says the sender repeats with "no expiry". At the pin there is one: 5 days (`PendingMessageProcessor.cs:322`, `CoreConfig.cs:227`), and Spixi's `onMessageExpired` then removes the message. The ask, its heading and its "Why" cell say so.

## 4 · Review
@@REVIEW@@

## 5 · Owed
- Damir: open the pull request with the compare link; merge when `redesign-ci` and the check "CodeQL" are green.
- The next walk takes the three cards of `docs/walk-fixb8.md` (W-POLICY, A-POLICY; I-POLICY on the Apple walk).
- The gate document's `fixb7` row "⚠ OPEN … the in-app privacy policy" is answered by #2501; its text is not changed here (the batch adds one row to that file).

## 6 · Lesson
- L407 — "no limit, no expiry" is proven by every place that removes the item, in both repos, not by the loop alone.

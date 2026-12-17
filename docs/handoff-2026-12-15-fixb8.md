# Handoff — fix batch 8 (`fixb8`), 2026-12-15

## 0 · State
- `work/fixb8` on `redesign/frontend` @ `595f9c18` (pull request 44, train 7). No C# change, no bridge change, no switch. DECISIONS #2501–#2504 · L407 · no packet.
- Numbers: smoke on `799bb0c`: 8,322 rows (= 8,318 + 4 `pins-fixb8/a-words`), 8,321 pass + 1 hashed value re-based after it (`pins-on1/ring-geometry.json` for `launch-shell.js`, the geometry the same; `pins-on1/d-look` green alone) · CSH **1315** (pass=1315 fail=0) · both `--check` gates and `build-legal-docs --check` · `cs-syntax-check` · `size-check` PASS (app C# +0, `src/**` code +0, switches 65) · `gate-diff` over `0152059d..HEAD`: `:967` row found, MISSING 0 · breaks: `pins-fixb8/breaks-a` 20/20, `pins-renewkeys/breaks-a` 152/153 (f8, f9 red as planned; `d4` is not red, and it is the same on the base: § 5).
- **After the first push (the Note of the main chat, 16:40 UTC; #2505):** ruling 2489 gave § 11 new words ("…, and then until OneSignal's processes delete it"), so the question of § 2 and § 5 is answered; the gate document's OPEN row (§ 5) is closed; ruling 2490 keeps the Core ask. `a-words` 4 rows, `breaks-a.mjs` now 21; no second full smoke (`redesign-ci` is the full run).

## 1 · What is in
| Item | Files | Row |
|---|---|---|
| 1 The privacy words (Damir's copy) | `docs/legal/privacy-policy.md` (3 lines), `PRIVACY_HELD_SUMMARY` and its comment (`src/components/launch-shell.js`), the baked and built files; pin `pins-fixb8/a-words` (4), `breaks-a.mjs` (20), `a-policy-render.mjs`, `docs/renders/fixb8-policy/` | #2501 |
| 2 Two CI findings of pull request 44 | `namesKey` in `scripts/pins-renewkeys/b-cs.mjs`, f8 and f9 in its `breaks-a.mjs`; one row in `docs/security-handover-gate.md` (section `fixb7`) | #2502 |
| 3 Core ask OPENFAIL-5 | `docs/be-review-pack/core-asks.md` | #2503 |

## 2 · The truth check of § 4.4 (`flagPushRow` OFF: every release build)
- (a) No row, OneSignal for every account: the cap `pushProvider` is withheld (`PushRowRules.capGiven`), `SNotificationPrefs.pushProviderEnabled` reads On whatever is stored (`PushRowRules.preference`).
- (b) With the phone's notifications off the SDK still starts: Android `registerEarly()` (also called by `initialize()`) and iPhone `initialize()` call `OneSignal.Initialize` before any permission step, and Android gives consent from the preference alone.
- (c) No code deletes the record: the only request of our own is the opt-out `PATCH` of P144, not reachable while the switch is OFF; there is no `DELETE` and no user delete call.
- Not visible in the code, and not contradicted: what the phone shows after its own setting is off; that only OneSignal's processes can delete the record.
- 🟡 **Question for Damir (the security reader's MAJOR; the words are not changed):** § 11 says the push token is "removed when you … turn off notifications"; § 4.4 says this does not delete OneSignal's record. Our code removes nothing then; what OneSignal does with the token is not in this repo. Options: (a) keep both; (b) new words for § 11, for example only "for as long as the installation is active, and then until OneSignal's processes delete it"; (c) ask OneSignal first. It is in G-PRIVACY-ROW.
- Note: Account › Notifications keeps the switch "Allow notifications". It only hides notifications; the push and OneSignal go on. "No switch for push" is true of OneSignal, but a user may take that row for one.

- **Correction, 2026-12-16 (`docsb4`):** the question above is closed. By ruling 2489 the § 11 cell is "for as long as the installation is active, and then until OneSignal's processes delete it" (built, #2505). "Not contradicted" covers only the new paragraph "Turning it off": the older sentence of § 4.4 "The SDK does not initialise until you have accepted these documents." is contradicted on Android (ruling 2491: a measure first, then new words, before the release).

## 3 · Corrected against the prompt
- Item 3: the prompt's text says the sender repeats with "no expiry". At the pin there is one: 5 days (`PendingMessageProcessor.cs:322`, `CoreConfig.cs:227`), and Spixi's `onMessageExpired` then removes the message. The app's stop does not end the repeat (the queue is on disk). The ask, its heading and its "Why" cell say so.

## 4 · Review
- Round 1: Claude Fable 5.2 (security only): `namesKey` equal for every input, the gate row true, no sentence of § 4.4 contradicted; 1 MAJOR (§ 11 against § 4.4: ruled copy, carried as the question of § 2), 1 MINOR (the OPEN row of the gate document, § 5). Claude Opus: 4 MINOR, 4 NIT: the ways out of the queue and the pause at an app stop (the Core ask), the pin did not hold the head line and the § 11 cell in the bundles (w3 + c5 to c8), the OPEN row of the gate document (§ 5), the train 7 bullet, step 4 of I-POLICY: fixed, except the OPEN row (owed, § 5).
- Round 2: one fresh Claude Opus reader over the fix: **CLEAN**, 4 NIT in records and the Core ask (applied after it, words only).

## 5 · Owed
- Damir: open the pull request with the compare link; merge when `redesign-ci` and the check "CodeQL" are green.
- Damir: the question on § 11 of the policy (§ 2).
- The next walk takes the three cards of `docs/walk-fixb8.md` (W-POLICY, A-POLICY; I-POLICY on the Apple walk).
- The main chat: the gate document's `fixb7` row "⚠ OPEN … the in-app privacy policy" (`docs/security-handover-gate.md:2913`, and the tails of `:2911`, `:2912`) is answered by #2501 but still says OPEN. Not changed here: the prompt gives this batch one new row in that file. Close it in the next docs change, before the handover.
- The next script batch: break `d4` of `pins-renewkeys/breaks-a.mjs` is a miss of train 7, not of this batch (not red on `595f9c18` too). Train 7 moved the refused widths of `a-card` a13 to 10 and 12 digits; the break still lets 9 in. Fix: `parts.length === 9` → `10` and its why.

- **Correction, 2026-12-16 (`docsb4`):** done since: pull request 45 is merged, the § 11 question is answered (#2505), the three texts of the gate document are closed (#2505), I-POLICY is walked (P, WALK 2517). Still owed: W-POLICY and A-POLICY (with the walk of `s1devscreen`), break `d4` of `pins-renewkeys/breaks-a.mjs`.

## 6 · Lesson
- L407 — "no limit, no expiry" is proven by every place that removes the item, in both repos, not by the loop alone.

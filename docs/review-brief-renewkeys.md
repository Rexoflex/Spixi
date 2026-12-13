# Review brief — renewkeys ("Add again" on the "already in your contacts" card) (#2416–#2430)

Work order for the #46 adversarial loop of session `renewkeys` (lead Claude Opus). Written before round 1. The verdict goes
into § 5 when the loop closes (#660). Contract: `docs/contract-renewkeys.md` (§ 1a the mechanism, § 1b the state table).

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 | Ruling 2389 ("One button: delete + add"): on the Add contact card "(name) is already in your contacts" a second button "Add again" with the line "Use this when messages with (name) do not arrive."; C# offers it with an optional 6th argument of `onKnownAddress` (`addagain`); the button sends the existing `ixian:request:` + C#'s address; C# (one entry for both hosts) asks a NATIVE confirmation that names the contact and says that its history is deleted, then removes the contact by the app's own Remove (`SContacts.removeContact`) and adds it again by the add tail of the base's `pendingDeletion` re-add; a group participant (checked first, `SContacts.sharedGroups`) changes nothing and gets a plain message; the open conversation of the removed entry is closed. Switch `AddAgainFlags.On` (`flagAddAgain`, default ON), a ninth Developer row | `Spixi/Utils/AddAgainRules.cs` (new, pure), `Spixi/Utils/SAddAgain.cs` (new), `Spixi/Pages/Contacts/ContactNewPage.xaml.cs`, `Spixi/Pages/Home/HomePage.xaml.cs` (one line in place), `Spixi/Utils/SpixiFlags.cs`, `Spixi/Utils/SwitchRowRules.cs`, `Spixi/Resources/Raw/lang/*.txt`; `src/components/contacts-shell.js`, `src/shells/contact_new.html`, `src/bridge/contacts-page.js`, `src/shells/home.html`, `src/shells/dev.html`, `src/strings/**` + the built files; `scripts/csh/AddAgainRulesTests.cs`, `scripts/pins-renewkeys/**`, re-based pins; docs | #2416–#2421 |

Not built, and why: the contact page and the chat row menu as doors (v1.0.x, ruling 2349); a pre-check of group membership
before the dialog (Core's `isFriendInGroup` is private; the prompt orders the check after the "yes").

## 2 · How to run
- Tree: the cloud clone `work/renewkeys` (uncommitted until CLEAN, or the commits named in the round's prompt) · range
  `279e4c0b..` the working tree (`git diff 279e4c0b`; new files with `git status --short`).
- Pipeline: FULL (bundle before shells) · smoke on the base: `smoke test CLEAN — 8223 pass` (2026-12-09, a clean worktree of
  `279e4c0b`) · CSH 1191 on the base · Ixian-Core @ `097341a` at `../Ixian-Core` (read only).
- Known failures: none.

## 3 · Reader scopes (disjoint)
| Reader | Model | Scope (files) | Focus |
|---|---|---|---|
| S (security-only) | Claude Fable 5.2 | the whole diff | the security handover gate: what a hostile page in either host can do with the new argument and with `ixian:request:` for a known contact; that nothing is deleted or sent before a NATIVE yes; that no key or handshake field is written; the log lines; the switch; P143 and the gate rows say it plainly |
| C (the C# entry) | Claude Fable 5.2 | `SAddAgain.cs`, `AddAgainRules.cs`, `ContactNewPage.xaml.cs` (`addContactCore`, `onRequest`, `answerCheckAddress`, `finishSent`), the one line of `HomePage.xaml.cs` | which stored contact a request can delete; the order lookup → native yes → lookup again → run; the latch (a second request, two fast yes); `removeFriend`'s false; the switch OFF = the base word for word; threading (the continuation of `SConfirm.askAsync`); nothing compiles wrong (⚠ uncompiled: read as the compiler would) |
| B (page) | Claude Opus | `contacts-shell.js`, `contact_new.html`, `contacts-page.js`, `home.html`, `dev.html`, strings, lang files | the card with and without the word, the latch, the quiet un-latch, the Send guard, O-12, both hosts, an older exe / an older shell, the translations keep `{0}` / `{name}` and the meaning of the deletion |
| P (pins) | Claude Opus | `scripts/csh/AddAgainRulesTests.cs`, `scripts/pins-renewkeys/**`, every re-based pin | each pin fails when the behaviour breaks (the break runner); a re-base keeps the pin's rule; the three CodeQL patterns; a source-text pin states its limits (#1735) |

## 4 · Non-negotiables and accepted dials
- Must hold: the PARAMOUNT isolation invariant · C# touches no risky parts · no WebView value starts a delete without a
  native yes · the name in the dialog comes from C#'s stored contact · no new verb name, push name or `spixi.*` key · no key or
  handshake field written · R6: `HomePage.xaml.cs` and `SpixiContentPage.cs` do not grow · at most ONE new log line per action,
  fixed words · the word `renewkeys` in no app code.
- Accepted (do not re-open): rulings 2349, 2386 (1, 2, 3, 5, 6), 2389 (quoted in the prompt): one door (the card), both
  buttons, the label and the line, the existing request verb, own switch default ON, no limit per contact, delete + add (the
  history does NOT stay; the "request sent" look is allowed), the group case gives a plain message after the "yes".

## 5 · Verdict
**CLEAN at round 3** (tree `2cb6269c`, 13 commits on `279e4c0b`; after `smoke test CLEAN — 8244 pass` on that tree, 2026-12-12
22:51–23:55 UTC): the security-only reader S3 (Claude Fable 5.2) CLEAN, MAJOR 0 · MINOR 0 · NIT 5 (doc words); the C# entry reader
C3 (Claude Fable 5.2) CLEAN, MAJOR 0 · MINOR 0 · NIT 4; the page and proof reader BP3 (Claude Opus) MAJOR 0 · MINOR 1 (a pin gap of
the reason line's glyph) · NIT 5 — the MINOR fixed before S3 and C3 read the tree (a6 / a9 keys; breaks x10 / x11 red; the full break
run `BREAKS: 151/151 red for exactly their reason`, control 21 rows 0 red, CSH 1230). MAJOR per round: 2 → 1 → 0. The code files are
committed exactly as S3 and C3 read them (`2cb6269c`); after them only doc corrections (P143, the gate rows, the BE addendum, this
brief). Recorded, not changed (no code change after the last reader): the doc comment above `addContactCore` (C3 NIT-1; P143 says it);
the spend of a check answered for another address under the dialog (C3 NIT-2; fail closed; P143); the card older than the entry
(C3 NIT-3; the dialog names the current entry; P143); the group message on Windows after the safe-default dialog (C3 NIT-4; the base's
kick / ban precedent; P143); the other page's offer (S3 NIT-4; P143); a late `save()` of a network handler (S3 NIT-5; base class;
P143). Fixed in the docs: S3 NIT-1 (the offer rule is a guard for the honest page, not a control; the gate row and the BE addendum
point to P143's limits), NIT-2 (P143's diff and item 2), NIT-3 (four existing C# files changed).

(the round log below)

### Round 1 (2026-12-09; tree `14e1fcd5` = 4 commits on `279e4c0b`) — NOT CLEAN: MAJOR 2 · MINOR 6 · NIT 17
| Reader | Finding | Disposition |
|---|---|---|
| C (Fable 5.2) MAJOR-1 · S MINOR-1 | the open conversation of the removed entry stays on screen in a wide window (FAB → Add contact over the chat), bound to the removed `Friend`: its writes reach the new entry's files | fixed: `SAddAgain.Effects.run` resolves `Utils.getChatPage` before the remove and pops it when the old entry is gone (as `HomePage` `removecontact`) |
| P (Opus) MAJOR | `b-cs` b4 does not hold most of `SAddAgain.cs` (switch arguments, the snapshot, the outcome map, the answers): mutations S1–S6 survive | fixed: `SAddAgain.cs` held whole + word rows; one break per mutation |
| S MINOR-2 · C MINOR-1 | the five `pendingDeletion` clears miss the kept media (`ChatMediaStore.deleteChat`), the favourite, the sighting of a LIVE contact | fixed: the remove step is the app's own Remove `SContacts.removeContact(friend, false, …)`; the `pendingDeletion` branch is the base text again |
| C MINOR-2 | a throw or a failed Remove after the yes gave the quiet un-latch | fixed: `Answer.Failed` + `contact-new-addagain-failed` (14 files) on the error line |
| B (Opus) MINOR-1 | after the group refusal `setError` cleared the known row: Send then sent the known address and opened the dialog | fixed: a refusal with a reason keeps the known row; the again row hides; the error line shows |
| B MINOR-3 | sq-al showed the English "Add again" (no draft; sq-al reuses no lang value) | fixed: draft `addAgain` |
| P MINOR | no pin that nothing is sent before the click (S8 survived) | fixed: a-card counts sends from the mount |
| B NIT-2 | a Send in the 250 ms debounce window reaches the dialog | fixed: a request runs only for the address the page's last answer offered, once (`AddAgainRules.noteOffer`) |
| S NIT-3 | an empty dialog text still asked | fixed: empty title / text / OK → un-latch, no dialog |
| S NIT-2 · C NIT-3 · C NIT-4 | the group case after `removeFriend` (Core logs the address; the race false read as "group"); `RemoveRefused` reachable by structure only | fixed by the `sharedGroups` check before the Remove and the separate branch |
| B NIT-4 · NIT-5 · NIT-6 | the again row not announced; focus lost after "no"; a nick equal to the address printed whole | fixed: role=status; focus back on the button; the short address |
| B NIT-7 | the light render shows Send in the primary colour | recorded: the base shows the same (`disabled=true`, the same computed colour on `279e4c0b`) — inherited, not this batch |
| S NIT-1 | the dialog names the contact by name only | recorded: the words are the main chat's draft that Damir checks at the walk; P143 says it |
| S NIT-4 · NIT-5 · C NIT-1 · C NIT-2 · P NIT 3–5 | doc and comment words (NativeConfirm clause, four log words, "today's", stale pin texts, the base verb lists, the p0 window) | fixed in the docs, the comments and the pins |


### Round 2 (2026-12-10; tree `8d3016ab`; after `smoke test CLEAN — 8244 pass`) — NOT CLEAN: MAJOR 1 · MINOR 5 · NIT 13
| Reader | Finding | Disposition |
|---|---|---|
| BP2 (Opus) MAJOR-1 · C2 (Fable 5.2) MINOR-1 · S2 (Fable 5.2) MINOR-2 | the round-1 offer memory was spent by the first request: after a "no" (or busy, or a moved entry) a second tap on "Add again" got the "already added" answer and lost the row | fixed: `hasOffer` does not spend the offer; the start of the remove clears it (after the yes and the second lookup) |
| S2 MINOR-1 · C2 MINOR-2 | the close of the removed entry's conversation was skipped when the remove or the add threw after the entry left the list; a throwing lookup | fixed: the close runs in a `finally`; a throwing lookup counts as gone |
| BP2 MINOR-1 · NIT-1 | the in-flight disable of View contact and Scan, and the hidden-row guard of the click, were not pinned | fixed: a-card rows + breaks |
| S2 NIT-2 | the add-again branch trusted its caller for "not a bot, not a group" (removeContact would take the leave path) | fixed: a bot or non-normal entry → AlreadyContact |
| C2 NIT-1 · NIT-5 | `addFriend` null after the Remove still answered Sent; "blocked" from a group join between the check and the Remove read as "could not finish" | fixed: RemoveFailed; "blocked" → RemoveRefused |
| C2 NIT-2 | a throwing log line turned a finished run into a quiet un-latch | fixed: the log has its own try |
| S2 NIT-1 · C2 NIT-3 · BP2 NIT-2 | the offer lives until the page's next answer (the home shell keeps it across panel visits; a Send in the check delay of a field set back to that address, or before the answer arrives, reaches the dialog) | recorded as a limit (rules comment, P143, contract): a native yes still gates it |
| S2 NIT-3 · NIT-4 · C2 NIT-4 | stale words (pack index, "look here first", the gate's Files line, the rules header, the contract); the residue bound to a removed entry | fixed in the docs; the residue listed in P143 |
| BP2 NIT-3 · NIT-4 | a duplicate break (k20 = k55); most locales drop "finish" in the failed text | the duplicate dropped; the wording is a walk note (the meaning holds) |

Cost note before round 3 (lead skill § 4 rule 10): MAJOR per round 2 → 1; each round costs three fresh readers (two Claude Fable 5.2, one Claude Opus, about 10–50 minutes each), the pin-builder's re-proof (about 1.5 hours with the 137+ breaks) and one full smoke (about 60 minutes). Round 3 is in the limit (5); the reader models stay as ruled (#1606).

### Round 3 (2026-12-10; tree `77110e87`; after `smoke test CLEAN — 8244 pass`) — PARTLY READ: the two Claude Fable 5.2 readers (security-only S3, the C# entry C3) stopped at once on the account's Fable limit (resets 2026-12-12 23:00 Europe/Ljubljana); no reader below the named model (#1606). The Claude Opus reader BP3 (page and proof): MAJOR 0 · MINOR 1 · NIT 5
| Reader | Finding | Disposition |
|---|---|---|
| BP3 MINOR-1 | the glyph of the reason line (group / failed text) is not pinned (mutation x10 survived) | fixed: a6 / a9 keys + a break |
| BP3 NIT-2 | the focus went to the page body after a refusal with a reason | fixed: `input.focus()` in that path (pinned) |
| BP3 NIT-1 | removing `latched ||` from the again guard is equivalent in both hosts | recorded in the a-card LIMITS |
| BP3 NIT-3 · NIT-4 | a Send that reaches the dialog through the recorded offer window shows the Send texts after a "no"; after a Failed with the entry gone the known row stays | recorded (the limit of P143; the contract's "a reason keeps the known row") |
| BP3 NIT-5 | the break runner's head and two stale test names | fixed |
| S3 · C3 | not read (the Fable limit) | owed: round 3's two Fable 5.2 readers run after the reset, on the tree with these fixes; then the full smoke if code changes again |

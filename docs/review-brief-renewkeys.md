# Review brief — renewkeys ("Add again" on the "already in your contacts" card) (#2416–#2430)

Work order for the #46 adversarial loop of session `renewkeys` (lead Claude Opus). Written before round 1. The verdict goes
into § 5 when the loop closes (#660). Contract: `docs/contract-renewkeys.md` (§ 1a the mechanism, § 1b the state table).

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 | Ruling 2389 ("One button: delete + add"): on the Add contact card "(name) is already in your contacts" a second button "Add again" with the line "Use this when messages with (name) do not arrive."; C# offers it with an optional 6th argument of `onKnownAddress` (`addagain`); the button sends the existing `ixian:request:` + C#'s address; C# (one entry for both hosts) asks a NATIVE confirmation that names the contact and says that its history is deleted, then removes the contact and adds it again by the code of the base's `pendingDeletion` re-add; a group participant (`removeFriend` false) changes nothing more and gets a plain message. Switch `AddAgainFlags.On` (`flagAddAgain`, default ON), a ninth Developer row | `Spixi/Utils/AddAgainRules.cs` (new, pure), `Spixi/Utils/SAddAgain.cs` (new), `Spixi/Pages/Contacts/ContactNewPage.xaml.cs`, `Spixi/Pages/Home/HomePage.xaml.cs` (one line in place), `Spixi/Utils/SpixiFlags.cs`, `Spixi/Utils/SwitchRowRules.cs`, `Spixi/Resources/Raw/lang/*.txt`; `src/components/contacts-shell.js`, `src/shells/contact_new.html`, `src/bridge/contacts-page.js`, `src/shells/home.html`, `src/shells/dev.html`, `src/strings/**` + the built files; `scripts/csh/AddAgainRulesTests.cs`, `scripts/pins-renewkeys/**`, re-based pins; docs | #2416–#2421 |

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
(open)

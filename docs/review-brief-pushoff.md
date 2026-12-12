# Review brief — pushoff (#2431–#2439)

Work order for the #46 adversarial loop (`docs/process.md`). Written BEFORE round 1. The verdict is written into § 5 when
the loop closes (#660). Readers are fresh and read-only (#1471): **Claude Fable 5.2 for the security-only pass and for
`Spixi/Platforms/Android/SPushService.cs`** (the file where an error costs most), Claude Opus for every other reader
(#1606). A reader gets this brief and the tree, never the lead's chat.

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 | On Android, when "Instant delivery via OneSignal" goes Off: consent is withdrawn first, the app sends OneSignal's own opt-out request itself (ONE `PATCH …/apps/<app>/subscriptions/<id>`; a fixed User-Agent, no redirect, no cookie), then the SDK's model is opted out locally; only the server's answer sets the stored proof; owed until proven (the switch, a node start, a connectivity change; a held automatic trigger runs once, one gap later); a phone already Off is repaired at its next start; On gives consent and calls `OptIn()` always. No switch of its own (#1321) | `Spixi/Utils/PushUnsubRules.cs` (new, pure) · `Spixi/Platforms/Android/SPushService.cs` (`initialize()` one call; `applyPushProviderPreference()`; new `sendUnsubscribeIfOwed`) · `Spixi/Meta/SNotificationPrefs.cs` (`pushUnsubDone`) · `scripts/csh/PushUnsubTests.cs` + one `Compile` line of `scripts/csh/csh.csproj` · `scripts/pins-pushoff/a-cs.mjs`, `breaks-a.mjs` · the inline pin "★★ #708 [Android]" of `scripts/smoke-test.mjs` (re-based) | #2431–#2435 |
| 2 | The group avatar value: a read (no value of another user reaches a picture address unchecked; C# holds it) and one pin module; NO app change | `scripts/pins-pushoff/b-avatar.mjs`, `breaks-b.mjs` | #2436 |
| — | One registration line in `scripts/smoke-test.mjs` (after the `pins-bgpause` line); the records: `docs/contract-pushoff.md`, P144, the gate section, the BE review addendum, two `docs/release-readiness.md` rows, `docs/walk-pushoff.md`, the handoff, the status-log entry, lessons L394–L395, `CLAUDE.md` "Where we are now" | docs | #2437–#2439 |

Not built, and why: the SDK's GET requests with consent withheld (found, question Q-1, #2434: outside the scope of the
prompt) · a check of the row avatar argument in the chat shell (item 2 is "read and test"; the chat page has 138 characters
left under its ceiling) · anything on the iPhone (the prompt: Android only; walk card I-1).

The design and the SDK facts it rests on: `docs/contract-pushoff.md` § 2 (the mechanism table and the four ways) and § 4.
The SDK sources are on this machine: `/home/claude/sdk/dotnet` (OneSignalSDK.DotNet, tag 6.1.9) and `/home/claude/sdk/android`
(OneSignal Android SDK, tag 5.9.3). **A reader of item 1 checks the SDK facts in those sources, not in the contract.**

Other pins that read the changed files (the builder's grep for `applyPushProviderPreference`, `ConsentGiven`, `OptOut`,
`OptIn`, `notif_push`, `pushProviderEnabled`): smoke `[prefs]` `:25153`, `[SettingsPage]` `:25158`, `[iOS]` `:25169`, the
Windows / Mac stubs `:25175`, the census of catches that log a bare exception `:32532` (the new catch logs the type name
only), the `initialize()` checks `:15453-15460`, `pins-s8/cs-wiring`, `pins-s15/b-native` — none holds a changed line; the
full smoke is the proof.

## 2 · How to run
- Tree: the cloud twin `/home/claude/spixi`, branch `work/pushoff` on base `279e4c0b` ("Merge pull request 42 from
  Rexoflex/work/train5"); `git log 279e4c0b..HEAD` and `git diff 279e4c0b` show the batch. The commits are local: nothing
  is pushed before the verdict.
- Pipeline: none (C#, pins and docs; no `src/**` change, no built shell change). Smoke before:
  `smoke test CLEAN — 8223 pass` (observed 2026-12-09 19:14–20:16 UTC on the untouched base) · CSH before 1191 ·
  `../Ixian-Core` @ `097341a` present · .NET SDK 10.0.115 · jsdom 29.1.1.
- A reader may run: `node scripts/run-pins.mjs pins-pushoff/a-cs`, `node scripts/run-pins.mjs pins-pushoff/b-avatar`,
  `node scripts/run-csh.mjs` (`CSH pass=1230 fail=0`), `node scripts/cs-syntax-check.mjs`, single breaks of the two break runners by id — in a COPY
  of the tree for anything that writes. Never the full smoke; never an edit of the tree; no commit.
- Known failures: none. ⚠ The cloud cannot compile `SPushService.cs` (Android only) or `SNotificationPrefs.cs`: a compile
  error that a reader can see by reading (a wrong type, a missing `using`, an ambiguous name, a wrong signature of an SDK,
  MAUI or .NET member) is a MAJOR.

## 3 · Auditor scopes (disjoint)
| Auditor | Model | Scope (files) | Focus |
|---|---|---|---|
| A | Claude Fable 5.2 | `Spixi/Platforms/Android/SPushService.cs` (the whole diff), `Spixi/Utils/PushUnsubRules.cs`, `Spixi/Meta/SNotificationPrefs.cs` (the diff); the SDK sources | security-only pass + correctness of the riskiest file: when consent is given and withdrawn on every path (the switch, the start, the continuation, the connectivity handler, a failure of any step); does any path give the SDK consent while the preference is Off or leave it given; what exactly leaves the phone after Off, how often, to whom; the request text against the SDK's own (`SubscriptionBackendService.kt`, `JSONConverter.kt`); the checks of the id and the token; threading (the lock, the epoch, the busy flag, re-entry from the continuation); the marker's every write; the log lines (no id, token, URL, body, exception text); will it compile (types, names, `using`s, signatures in the SDK / MAUI / .NET sources); the "C# touches no risky parts" fence; the rules R2 (a comment says what or why, never history), R5, R6; the claims of P144 and of the gate section against the code |
| B | Claude Opus | `scripts/csh/PushUnsubTests.cs`, `scripts/pins-pushoff/a-cs.mjs`, `scripts/pins-pushoff/breaks-a.mjs`, the re-based inline pin and the registration line of `scripts/smoke-test.mjs`, `scripts/csh/csh.csproj` | does each test and each pin key fail when the behaviour breaks (derive breaks of your own; do not trust the listed ones); are the cases derived from the rule tables of the contract (§ 4.1), not from the code; a source-text pin states its limits in its first version, and a gap of the stated class is a NIT (#1735); the three CodeQL patterns (an escape that does not escape the backslash; a regular expression with a misleading anchor; a `replace` of a multi-character pattern that is not repeated until nothing changes); the re-based inline pin keeps its rule |
| C | Claude Opus | item 2: `scripts/pins-pushoff/b-avatar.mjs`, `scripts/pins-pushoff/breaks-b.mjs`; the claim of #2436 against `src/shells/chat.html`, the built `Spixi/Resources/Raw/html/chat.html`, `Spixi/Pages/Chat/SingleChatPage.xaml.cs`, `Spixi/Utils/Utils.cs`, the fork point `0e85a4b8` (`git show 0e85a4b8:<path>`); and the records: `docs/walk-pushoff.md` (every card against the code's log words and the standing walk rules), P144, the gate section, the two release-readiness rows, the DECISIONS rows, the handoff | is the read of #2436 true (find a C# place that sends an avatar value made from another user's text, or show there is none); does the behaviour pin fail when the shell's check breaks; the stated limits; the walk cards: can each "You should see" be seen with THIS build (the exact log words), no placeholder in angle brackets, never `adb uninstall` / `pm clear`, `adb -d` in every adb line, a log extract to a file; do the records say only what the code does |

## 4 · Non-negotiables and accepted dials
- Must hold: the PARAMOUNT isolation invariant (#220 / #221) · C# touches no risky parts · no id, token, URL, address, name
  or text in logs · the frozen bridge (the verb `ixian:notifPushProvider:` and its caller are unchanged) ·
  `SettingsPage.xaml.cs` and `Node.cs` do not grow (R6) and are byte-equal to the base · `Spixi/Platforms/iOS/**`, `src/**`,
  the built shells, `SpixiFlags.cs`, `SwitchRowRules.cs`, `dev.html`, the decision code of an incoming push are untouched ·
  the batch name is not an identifier, a file name of app code or in a comment of app code.
- Accepted (do not re-open): the fix goes before the launch (ruling 2393) · with the switch Off the app may send ONE
  unsubscribe call, at the switch and once at the next start of a phone that is already Off; offline = sent when online
  again, also after a restart; no new text on the page (ruling 2395 (1) (2)) · no switch of its own (#1321) · Android only
  (the prompt) · item 2 is read and test, a finding is not fixed here (ruling 2395 (3), 2396) · the way W2 and the lead's
  reading of the prompt's rule (#2432 🟡: a reader may attack whether W2 keeps the rule's intent, not that it was chosen) ·
  the limits that P144 "Known limits" records (a reader says if one of them is worse than recorded).
- R1: the budget is app C# +45 code lines; the batch is over it (the count and the reason: the status doc and #2437).

## 4a · Round 1 so far, and what round 2 attacks
Reader A (Claude Fable 5.2, the security-only pass and `SPushService.cs`) read the tree at `0cc67df`: **0 MAJOR · 5 MINOR ·
3 NIT**. It read BEFORE a full smoke of the changed tree (the pins, CSH and the gates were green) — a deviation from the
fixed order, recorded in the handoff § 5. The fixes are the commits `062f923` and the one after it:

| Finding of reader A | Fix |
|---|---|
| MINOR 1 — a held automatic trigger was dropped (a try with no answer, then the network back within 60 s: nothing tried again) | `PushUnsubStep.Later` + ONE deferred call (`Task.Delay(GapMs)`, one pending at a time). Not fixed, recorded in P144 "Known limits": a try with no answer or no proof is not repeated on a timer; an Off before the SDK has a server id |
| MINOR 2 — the client followed redirects and kept cookies | `HttpClientHandler { AllowAutoRedirect = false, UseCookies = false }`; a 3xx is no proof (a test row) |
| MINOR 3 — "three values OneSignal already holds" is not sure for the token | the records corrected (P144, the gate section, the contract) |
| MINOR 4 — OneSignal's server can switch the SDK's gate off (`requires_user_privacy_consent`) | recorded as a condition (P144 "Known limits", the gate section, #2431 (7)); inherited since P1, with Q-1 |
| MINOR 5 — "`OptIn()` always queues `enabled:true`" is false with the OS permission denied | the comment and the records reworded |
| NIT 6 — the continuation could leave busy set | nothing that can throw stands before the lock block |
| NIT 7 — the Off branch skipped the app's call when `OptOut()` threw | the order: consent withdrawn → the app's call → `OptOut()` → the log line |
| NIT 8 — record details (a path, the `Accept` header, the width of a known limit) | corrected |
| the reader's notes | the false sentence of the P2 comment in `initialize()` corrected; a log line for "owed, not sent" |
| (the lead, after round 1) the size gate, first run on a commit, failed rule R5 for six lines with the tag `[NOTIFDIAG]` | the two diagnostic lines inside `#if SPIXI_DEV_COEXIST`; the catch's error line untagged; the three existing lines byte-equal to the base |

## 4b · Rounds 1 and 2 for the three scopes (the tree `a331488`), their fixes, and the cost line
The full smoke that the lead started on `a331488` was stopped by the lead at 5,583 rows (0 red; the re-based inline pin
"★★ #708 [Android]" was among the green rows) when round 2 of scope A asked for a code change: the full smoke runs once on
the final tree, before the last readers (#1503, #1753 (2)).

| Round · scope · reader | MAJOR | MINOR | NIT | What it found | Fix |
|---|---|---|---|---|---|
| r1 · A · Claude Fable 5.2 (`0cc67df`) | 0 | 5 | 3 | § 4a | § 4a |
| r2 · A · Claude Fable 5.2, fresh (`a331488`) | 0 | 1 | 4 | an automatic trigger that arrives while a try is in flight was dropped (round 1's fix covered only "after the try"); record details: "at every start of the node", stale line numbers, two absolute order claims, the threading comment | the rule gives `Later` also while a try is in flight (`auto && (busy \|\| sinceLastMs < GapMs)`); the comment and the records corrected; the two microsecond windows written into the gate row |
| r1 · B · Claude Opus (`a331488`) | 5 | 5 | 2 | the source pin `a-cs` passed 14 real mutations of the push file (an unconditional re-send, a compound write of the marker, a second request, `ConsentRequired = false`, a sixth call before consent, the clock of the last try removed, a foreign log call …): its statement-by-statement keys claimed more than they held; 10 mutants of the rule file survived the tests | the pin redesigned as a TRIPWIRE: the four consent methods held whole by SHA-256 + exact token counts over every `.cs` file of `Spixi/`; its head says it guards against mistakes, not against hiding; a break per survivor; the missing test cases added |
| r1 · C · Claude Opus (`a331488`) | 1 | 2 | 4 | the avatar pin's ten hostile values did not depend on the anchors or the media-type list of the shell's check; the gap key missed `out` and tuple writes; record details (a second `img.src` sink in the media viewer, `setAvatar` is ours not inherited, stale line numbers, `offAtStart` can be 2) | 21 near-miss values and five positive controls, 29 breaks; the gap key refuses the bare name; the records and the walk card corrected. The claim of #2436 itself held |

**The cost line (before round 3, `lead-work-session` step 10):** MAJOR per round so far — r1: 0 (A) + 5 (B) + 1 (C), all six in
PINS, none in app code; r2: 0 (A). One more round = the builder's fix run (the whole break runner, about 45 minutes), ONE
full smoke (about 60 minutes on this machine), three fresh readers (one Claude Fable 5.2, two Claude Opus; about 20
minutes). The limit is round 5. The next round is round 3 for scope A and round 2 for scopes B and C.

## 4c · The readers of the tree `3e96568` (after full smoke 2), and fix round 3 of the pins
Full smoke 2 ran on `3e96568` (2026-12-10 00:43–01:43 UTC): 8240 rows, 8239 ✓ and 1 ✗ = the known late-run timing row
`pins-fixb1/f-scrollbar` 1c (green alone, 2 of 2); the 17 `★ pushoff` rows ✓.

| Round · scope · reader | MAJOR | MINOR | NIT | What it found | Fix |
|---|---|---|---|---|---|
| r3 · A · Claude Fable 5.2, fresh (`3e96568`) | 0 | 1 | 3 | records only: a third microsecond window inside the SDK (its params fetch copies the config and replaces the live one, `ConfigModelStoreListener.kt:74-75`, `:115`; inherited since P2); "runs once, 60 s later" was too strong; the "how often" cell; a token outside the allowed set stays owed | the records corrected (P144 known limits, the gate row, the addendum). **App code: no change — the C# files stay as this reader read them** |
| r2 · B · Claude Opus, fresh (`3e96568`) | 1 | 4 | 4 | pin `a-cs`: `span()` took the first `{` after a signature, so an expression-bodied redirect (`registerEarly() => other();` with the old body renamed) left three held texts green; a second request that reuses `PushUnsubRules.url()` was not counted; counts depended on a space before `(`; the unsubscribe fields and a new caller of `applyPushProviderPreference` were not counted; `stripCode` (the harness helper) is blind after a comment token in a quoted interpolation hole. The 39 tests: 83 mutants of the rule file, 81 red, 2 equivalent. The break runner and the inline pin: sound | fix round 3 of the pin: `span` fails closed; exact counts of `PushUnsubRules.url` / `.body`, `HttpClient`, the `…Async` tokens, `OptIn` / `OptOut`, the unsubscribe fields, `applyPushProviderPreference`, `PushSubscription.Id` / `.Token`, the lower-case word `onesignal`; a break per case; the `stripCode` class named in LIMITS |
| r2 · C · Claude Opus, fresh (`3e96568`) | 0 | 2 | 4 | pin `b-avatar`: the gap key missed a verbatim identifier `@avatar`; four one-character loosenings of the literal head of the shell's check stayed green; record details (a walk card for an answer 404 / 410, one line number) | fix round 3 of the pin: the gap key without `@`, four near misses with their breaks; the walk cards and the row corrected |

**The cost line (before round 3 of scopes B and C):** MAJOR per round — scope A 0 · 0 · 0; scope B 5 · 1; scope C 1 · 0. All
seven in PINS, none in app code. One more round = the builders' break runs (about 45 minutes), two fresh Claude Opus readers
of the two pins (about 20 minutes), then ONE full smoke on the final tree (about 60 minutes; #1503: once, after the last
fix). The limit is round 5.

## 4d · Round 3 of scopes B and C (the tree `b146eb3`), and fix round 4 of the pins
| Round · scope · reader | MAJOR | MINOR | NIT | What it found | Fix |
|---|---|---|---|---|---|
| r3 · B · Claude Opus, fresh (`b146eb3`) | 1 | 4 | 5 | every green edit of round 2 is red now, but the three breaks of the block-finder fix held a decoy member, so they were red with the OLD finder too (a break that does not prove its fix); `PushSubscription?.Id` and an alias were not counted; the gate flags that the held texts read (`oneSignalReady`, `isInitialized`, `isInitializing`) and a new writer of the preference were free; the `.cs`-any-case fix had no break | the three breaks without the decoy; the word `PushSubscription`, the three flags (declarations held, words counted) and the writes of `pushProviderEnabled` counted; a `.CS` break; **the revert proof for every fix of rounds 3 and 4** (the fix taken out of the pin → the break is no longer red as planned); the class "a token that no count names is not held" stated in LIMITS |
| r3 · C · Claude Opus, fresh (`b146eb3`) | 1 | 3 | 4 | the avatar pin's own block finder had the fault that round 2 fixed in `a-cs` only (an expression-bodied `avatarForRow` with the old body renamed stayed green); break c14 did not prove the gap-key fix; combined one-character loosenings of the literal head of the shell's check stay green (no network address admitted); record details (36 hostile values, "until the next `initialize()`", the 404 card) | the finder fails closed, break c15; c14 as `out @avatar`; LIMITS; the records corrected |

**The cost line (before round 4):** MAJOR per round — scope A 0 · 0 · 0 (closed); scope B 5 · 1 · 1; scope C 1 · 0 · 1. All nine
in PINS or their breaks, none in app code. The two MAJORs of round 3 are not a new class of fault in a pin: one is an
unproven fix, one is the class of round 2 in the sibling pin (the lead did not carry the fix across the two files; the handoff names it as a lesson without a number, the block L394–L395 is used).
One more round = the builders' break runs (about 50 minutes), two fresh Claude Opus readers (about 20 minutes), ONE full
smoke on the final tree (about 60 minutes). Rounds 4 and 5 are left; not CLEAN at round 5 = stop, push nothing.

## 4e · Round 4 of scopes B and C (the tree `f42c0f5`), and what the lead did after it
| Round · scope · reader | MAJOR | MINOR | NIT | What it found | What was done |
|---|---|---|---|---|---|
| r4 · B · Claude Opus, fresh (`f42c0f5`) | 0 | 2 | 4 | the revert proof holds for every fix it took out and every green edit of round 3 is red; a LIMITS parenthetical was wrong (a new caller of `initialize()` that runs BEFORE the node start is the first call, not a no-op); `providerWrites` misses a compound or tuple write; the store of the preference is not held; the MSBuild sentence; the map order | LIMITS corrected (comment text); the three gaps recorded there with their class; no executable line changed |
| r4 · C · Claude Opus, fresh (`f42c0f5`) | 0 | 2 | 6 | every revert proof holds, the whole break runner 42 / 42; one LIMITS sentence was false (a combination of loosenings of the literal head CAN admit another scheme: `^[a-z]+:[a-z.]+\/` admits `http:evil.example/png;base64,…` with all rows green; C#'s `data:` guard, held by b5, keeps such a value out); the third SDK window lasts across a restart; wording | the LIMITS sentence and the records corrected (comment text and docs) |

After round 4 the lead changed ONLY comment text in the heads of `a-cs.mjs` and `b-avatar.mjs`, one comment line of
`breaks-b.mjs`, and records (`git diff f42c0f5 2c01925`: 0 changed lines of the three pin files outside a comment; both
pins green; breaks c15 and s21 run again). No reader read those sentences (the rule for a correction of a record,
`lead-work-session` § 4 (8)). The C# files are byte-equal to the tree that the last reader of scope A read (`3e96568` =
`e108084` for them): SHA-256 `SPushService.cs` (Android) `91a07c53…d0a8cdeb`, `SNotificationPrefs.cs` `0b73433f…38e830f`,
`PushUnsubRules.cs` `6b8008a8…f7c8c1f`, `PushUnsubTests.cs` `6f563c15…67bae08`.

## 5 · Verdict
**Verdict: CLEAN at round 4** (scope A closed at its round 3; scopes B and C at their round 4: 0 MAJOR; every MINOR fixed
or recorded with its reason). DECISIONS 2438.
Protocol: 3 disjoint read-only auditors (A: the app C# and the security-only pass, Claude Fable 5.2; B: the source pin
`a-cs`, the harness tests, the break runner, the inline pin, Claude Opus; C: the avatar pin, the records and the walk
sheet, Claude Opus) → the lead verified each finding against the tree → fixes by the builders → a FRESH reader per round
and scope. The lead ran on Claude Fable 5.2 (the prompt names Claude Opus) and wrote no app code.

| Round | Reader | MAJOR | MINOR | NIT | Where |
|---|---|---|---|---|---|
| r1 | A (Fable 5.2) · B (Opus) · C (Opus) | 0 · 5 · 1 | 5 · 5 · 2 | 3 · 2 · 4 | § 4a, § 4b |
| r2 | fresh: A (Fable 5.2) · B (Opus) · C (Opus) | 0 · 1 · 0 | 1 · 4 · 2 | 4 · 4 · 4 | § 4b, § 4c |
| r3 | fresh: A (Fable 5.2) · B (Opus) · C (Opus) | 0 · 1 · 1 | 1 · 4 · 3 | 3 · 5 · 4 | § 4c, § 4d |
| r4 | fresh: B (Opus) · C (Opus) | 0 · 0 | 2 · 2 | 4 · 6 | § 4e |

## The MAJORs (nine, all in the pins or their breaks; none in app code)
- **r1 B (5):** the first source pin held the rules statement by statement and passed 14 real mutations of the push file.
  Fix: the pin is a TRIPWIRE (four methods whole by SHA-256 + exact token counts; its head says: mistakes, not hiding).
- **r1 C (1):** the avatar pin's hostile values did not depend on the anchors or the type list of the shell's check.
  Fix: near-miss values (32 at the end) and positive controls.
- **r2 B (1):** the block finder took the first `{` after a signature: an expression-bodied redirect of a held method
  stayed green. Fix: the finder fails closed.
- **r3 B (1):** the three breaks of that fix held a decoy member and were red with the OLD finder too. Fix: the breaks
  without the decoy, and the REVERT PROOF for every fix of rounds 3 and 4 (the fix out of the pin → its break is no longer
  red as planned); the reader of round 4 repeated the proof.
- **r3 C (1):** the same finder fault stood in the sibling pin `b-avatar` (the lead had not carried the fix across).
  Fix: the same line, break c15 with its revert proof.
- Lessons (no free number in the block L394–L395; the handoff § 6 gives them to the main chat): a fix in one of two sibling
  pins is carried to the other in the same round; a break counts only with its revert proof; state the class "what no
  count names is not held" in the first version of a counting pin.

## Deliberate breaks (mutations)
`breaks-a`: 171 (123 on the pin, 48 on the rules) · `breaks-b`: 42. Whole runs: `breaks-a` 169 / 169 on the tree of fix
round 4 (the two last breaks S10, S11 then 2 / 2 by id); `breaks-b` 42 / 42 by the builder and again whole by reader C of
round 4. Readers' own mutants of the rule file (round 2, scope B): 83, 81 red, 2 equivalent. Survivors at close: 0 known;
the gaps that the readers of round 4 showed are recorded below.

## Recorded, not fixed (each with its class and the direction of a fix)
- `a-cs`: `providerWrites` counts the writes spelled `pushProviderEnabled =` — a compound assignment or a tuple write is
  not counted (direction: count the word per file). The store of the preference (`KEY_PUSH_PROVIDER`, its string, getBool)
  is not held (direction: hold it like the marker's key). WHEN `initialize()` first runs is not held (direction: count
  `SPushService.initialize` over the app). The maps are compared in the file walk's order (direction: sort the keys). The
  OneSignal package version is not held. All five are named in the pin's LIMITS.
- `b-avatar`: a combination of loosenings of the literal head of `AVATAR_URI_RE` can admit another scheme with all rows
  green; C#'s `data:` guard (b5) keeps the value out (direction: one held value `http:image/png;base64,…` with a break
  `^[a-z]+:image\/`). Named in LIMITS.
- The harness helper `stripCode` (older than this batch) is blind after a comment token inside a quoted interpolation
  hole; no such hole stands in `Spixi/` today. Named in both heads.
- App code, records only (scope A round 3; scope B round 3's note): the three microsecond windows, the token outside the
  allowed set, an answer 404 / 410 after a change of the app id — P144 "Known limits" and the gate row.
- 🟡 2432 (consent is withdrawn at once) and 🟡 2434 (Q-1: the SDK's GET requests) are Damir's.

## Final numbers
Suite (cloud twin, `npm ci` → jsdom 29.1.1, `../Ixian-Core` @ `097341a`, .NET SDK 10.0.115, `TZ=America/Los_Angeles`,
`node --max-old-space-size=4608`): **Full smoke 3 (the final tree `2c01925`, 2026-12-12 22:08–23:12 UTC): 8240 rows, 8239 ✓ and 1 ✗ = the same late-run timing row `pins-fixb1/f-scrollbar` 1c; the module alone right after it: `RESULT pass=7 fail=0`, 2 of 2; the 17 `★ pushoff` rows ✓ and the re-based inline pin "★★ #708 [Android]" ✓. The line `smoke test CLEAN` was therefore not printed by this machine's full run (the same state as train 5, #2411); `redesign-ci` runs the full smoke on the pull request (expected: `smoke test CLEAN — 8240 pass`).** Checks: `build-shells --check` ✓ · `build-locales --check` ✓ ·
`cs-syntax-check` ✓ · `size-check` PASS · CSH `pass=1230 fail=0` · `pins-pushoff/a-cs` 11 / 11 · `pins-pushoff/b-avatar`
6 / 6. ⚠ C# UNCOMPILED: `Spixi/Platforms/Android/SPushService.cs`, `Spixi/Meta/SNotificationPrefs.cs`.

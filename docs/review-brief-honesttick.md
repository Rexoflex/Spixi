# Review brief — honesttick (a message that cannot be opened: no empty row, no false receipt, one honest row; #2449–#2460)

Work order for the #46 adversarial loop (`docs/process.md`). Written BEFORE round 1 by the lead (Claude Opus). The verdict
goes into § 5 when the loop closes (#660). Readers by #1606: **Claude Fable 5.2** for the security-only pass and for
`Spixi/Network/StreamProcessor.cs` (the file where an error costs most: a wrong test there drops a READABLE message);
**Claude Opus** for every other reader. Every reader is a fresh, read-only instance (#1471). Not CLEAN at round 5 → stop.

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| A · the rule and the branch | After `base.receiveData`, an encrypted message whose `originalData` is null failed to decrypt (Core sets it only on success). With `flagOpenFail` ON the app returns before its switch: nothing stored under the message id, no receipt from the app, and a known approved normal 1:1 contact (header asks a receipt, the newest row is not the notice) gets ONE row under a fresh nine-byte id `08…` through `Node.addMessageWithType` (standard, channel 0) — a notification and an unread mark like a message; one log line of fixed words. OFF / readable / a throw in the failure test → the old path | NEW `Spixi/Utils/OpenFailRules.cs` (pure), NEW `Spixi/Utils/OpenFail.cs` (glue), ONE line in `Spixi/Network/StreamProcessor.cs` (+ one comment line folded: 1,801 lines kept) | #2449, #2450 |
| A · the notice id and the read receipt | `SystemLineRules.isOpenFailNoticeId` (9 bytes, first 8); `isReservedId` = one byte OR that shape (a peer's chat / chatStream with it is dropped before Core); the third argument of `PrivacyRules.sendsReadReceipt` also true for the notice (no `msgRead` for it) | `Spixi/Utils/SystemLineRules.cs`, ONE line of `Spixi/Pages/Chat/SingleChatPage.xaml.cs` (10,685 lines kept) | #2451 |
| A · the switch | `OpenFailFlags` (`flagOpenFail`, absent = ON, a stored 0 acts only in dev mode), `[FLAGS] openfail on=0|1`, the tenth Developer row `openfail` | `Spixi/Utils/SpixiFlags.cs`, `Spixi/Utils/SwitchRowRules.cs`, `src/shells/dev.html` | #2452 |
| A · the native text | `chat-open-failed` in 14 languages (the stored text: the chat list shows it) | `Spixi/Resources/Raw/lang/*.txt` | #2449 |
| B · the chat shell | a row whose id matches `/^08[0-9a-f]{16}$/` draws as the existing event chip (glyph `lock`) with the shell's OWN words `openFailedLine` (textContent), never the stored text; a notice right after a notice (in the render plan) is skipped | `src/shells/chat.html` (+ built), `src/strings/**` (+ built) | #2453 |
| B · the size ceiling | `CHAT_KB_CEIL` 997 → 998: built `chat.html` 1,020,790 → 1,021,396 characters (+606) | `scripts/smoke-test.mjs` | #2454 |
| pins | `pins-honesttick/a-shell` (7 rows, BUILT shells, jsdom; 8 after round 1), `b-cs` (11 rows, source text, limits in its head; 12 after round 1), `breaks-a` (21; 23 after round 1) and `breaks-b` (53: 40 pin + 13 csh; 60 after round 1); csh `OpenFailRulesTests` (15); re-based pins of 12 other batches (ten Developer rows, the new switch block, the receipt line, the reserved id; rules unchanged) | `scripts/pins-honesttick/**`, `scripts/csh/**`, the re-based files | #2455 |

Not built, and why: Core's own receipt for a random type (`CoreStreamProcessor.cs:931`) — BE only, known and accepted for
v1 (`n-20261202-core-continues-after-decrypt-fail`); an empty row that an older build stored stays (no migration,
proposal (e)); no new verb, push, `spixi.*` key or bridge change.

## 2 · How to run
- Tree: the cloud clone `/home/claude/spixi`, branch `work/honesttick`, range `0152059d..HEAD` (`git diff 0152059d..HEAD`).
  `../Ixian-Core` @ `097341a` is at `/home/claude/Ixian-Core` (read only).
- Pipeline: FULL (done) · smoke on the base `smoke test CLEAN — 8261 pass`; on this tree (`2babb6c1`) `smoke test CLEAN — 8279 pass` (= 8261 + 7 a-shell + 11 b-cs); after the fixes (`be5dbcc9`) `smoke test CLEAN — 8281 pass` (= 8261 + 8 + 12) · CSH 1269 → 1284.
- A single pin module: `node scripts/run-pins.mjs pins-honesttick/a-shell` (or `b-cs`); breaks:
  `node scripts/pins-honesttick/breaks-a.mjs` / `breaks-b.mjs` (each works in a temp copy). CSH: `node scripts/run-csh.mjs`.
- ★ While `/home/claude/SMOKE_RUNNING` exists, execute nothing (read only). Never edit the tree: you are read-only.
- Contract with the state tables: `docs/contract-honesttick.md` (§ 1a the mechanism with Core lines, § 1b the base, § 1c
  the new table).

## 3 · Auditor scopes (disjoint)
| Auditor | Model | Scope (files) | Focus |
|---|---|---|---|
| S · security-only | Fable 5.2 | the whole diff, read through `docs/security-handover-gate.md` (the triggers) and `CLAUDE.md` ★ rules | what an attacker who sends garbage with a contact's address can now cause (a row, a notification: bounded by the one-per-run rule) against the base (an empty row, a receipt, a notification); that no text of the peer reaches the row (C# text, the shell's own words, the id gate); can a peer forge the notice id on ANY path that stores a row under a peer id (not only chat / chatStream)?; every new log line fixed words; the notice never sends a receipt or a `msgRead`; no new verb / push / key / sink; the switch's dev-only OFF |
| P · the risky file | Fable 5.2 | `Spixi/Network/StreamProcessor.cs` (the one call and its place), `Spixi/Utils/OpenFail.cs`, `Spixi/Utils/OpenFailRules.cs`, read against Core @ `097341a` (`CoreStreamProcessor.receiveData :644–:1600`, `StreamMessage.cs :119, :524–:538`, `SpixiMessage.cs :98–:137`, `FriendList.addMessageWithType`) | ★ a READABLE message is never dropped: is `encryptionType != none && originalData == null` true ONLY for a failed decryption, on EVERY path that reaches the app's `receiveData` (the push fetch, a bot room, a group, a Temporary / Payment friend, a re-sent copy, a message decrypted elsewhere)? Is the OFF path the base line for line? Is the place of the call right (after presence, after the null-payload return, before every store and receipt)? The sender rule (the house rule); the one-per-run rule (`metaData.lastMessage`); exceptions; threading (the network thread, `Node.addMessageWithType` from it) |
| H · the shell and the strings | Opus | `src/shells/chat.html` (the diff), `src/shells/dev.html`, `src/strings/**`, the built `chat.html` / `dev.html` / `spixi.strings.js`, `scripts/pins-honesttick/a-shell.mjs` + `breaks-a.mjs`, the `CHAT_KB_CEIL` line and the registration line of `scripts/smoke-test.mjs`, `docs/renders/openfail/*` | the chip: the id gate alone, our words as textContent, both themes; the skip of a notice after a notice — in every render path (the first paint, a live insert, a load of older rows, a delete of the row between, an update push); does any other row kind (file, payment, voice, app) with the notice id hit the gate? does the a-shell pin fail when the behaviour breaks (derived cases, not author-listed)? the translations; the measured ceiling |
| C · the C# rest, csh and the re-bases | Opus | `Spixi/Utils/SystemLineRules.cs`, `Spixi/Utils/SpixiFlags.cs` (the block and the `init` line), `Spixi/Utils/SwitchRowRules.cs`, the one line of `SingleChatPage.xaml.cs`, `Spixi/Resources/Raw/lang/*.txt`, `scripts/csh/**` (OpenFailRulesTests, the re-based tests, the csproj line), `scripts/pins-honesttick/b-cs.mjs` + `breaks-b.mjs`, the re-based pins of the other batches (`git diff 0152059d..HEAD -- scripts/pins-*` except `pins-honesttick`) | every row of § 1c covered by a csh test that fails when the rule breaks; b-cs rows hold what they claim (limits stated, #1735); each re-base keeps its rule (no loosened check, no dropped break); the notice id never gets a `msgRead`; the switch: absent = ON, stored 0 dev-only, the `[FLAGS]` line; the row order (tenth after addagain) |

## 4 · Non-negotiables and accepted dials
- Must hold: the PARAMOUNT isolation invariant · C# touches no risky parts (no key code: the batch only READS
  `originalData`) · no new verb, push name, `spixi.*` key or bridge change · no id / address / text in a log line · bundle
  BEFORE shells · R6: `StreamProcessor.cs` and `SingleChatPage.xaml.cs` do not grow · a readable message is never dropped
  (#1972 (3)) · switch OFF = the base path.
- Accepted (do not re-open): the row text "A message could not be opened." exactly, a notification and an unread mark
  like a message, `CHAT_KB_CEIL` raised by the measured growth (#2403) · only this fault (#2404) · Core's own receipt for
  a random type stays for v1 · the system-line look (the event chip), the row is kept, one row per run of failures, the
  row only for a known approved 1:1 contact, an old empty row stays (proposals (a)–(e), confirmed by #2474) · R1 +70
  (the budget).

## 5 · Verdict
**CLEAN at round 3 — 0 MAJOR in every round** (MAJOR · MINOR · NIT per reader).

| Round | Reader (model, fresh, read-only, high effort) | Scope | Result | Fixed by |
|---|---|---|---|---|
| 1 | S · Claude Fable 5.2 | security-only, the whole diff | CLEAN 0 · 0 · 5 | NIT-1 (newest row bound to a standard row from the contact), NIT-4 (`written` = Core stored it) fixed; NIT-2, -3, -5 recorded (contract § 1d) |
| 1 | P · Claude Fable 5.2 | `StreamProcessor.cs`, `OpenFail.cs`, `OpenFailRules.cs` against Core | CLEAN 0 · 0 · 5 — the readable-message property proven on every path | NIT-1 (b12, Core's premise), NIT-2 fixed; NIT-3 (race), -4 (an unknown encryption code), -5 recorded |
| 1 | H · Claude Opus | the shell, strings, a-shell | 0 · 1 · 3 | MINOR-1 (the older-history, delete, update paths pinned: a8, r6), NIT-1 (the previous DRAWN row: r5), NIT-3 fixed; NIT-2 recorded (§ 1d) |
| 1 | C · Claude Opus | the C# rest, csh, the re-bases | 0 · 0 · 2 | NIT-1 (the renewkeys key count) fixed; NIT-2 recorded (§ 1d) |
| 2 | Claude Fable 5.2 | round 1's fix + the whole batch, security | 0 · 2 · 6 | MINOR-1 (b12 stated as the SAFE half only; Core ask OPENFAIL-4), MINOR-2 (what Core does with a failed packet: § 1d, OPENFAIL-1), NIT-1, -2, -4, -5 fixed (docs); NIT-3 (a throw after Core stored the notice logs notice=0), NIT-6 (a failed packet still counts as a sighting before the call; inherited) recorded |
| 2 | Claude Opus | round 1's fix, the shell | 0 · 0 · 3 | NIT-1, -2 fixed; NIT-3 (these counts) fixed in this section |
| 3 | Claude Fable 5.2 | round 2's delta | 0 · 1 · 3 | MINOR-1 (a docs wording: only seven signature tests are skipped, the handshake types keep theirs) and NIT-1, -2, -3 corrected in the docs after the round (doc corrections; no code or pin change) |

The code and pin files are byte-identical to the tree that the round 3 reader read (`be5dbcc9`); the commits after it change
docs only. The round 3 reader started while the full smoke ran on that same commit and executed nothing; the smoke ended
`smoke test CLEAN — 8281 pass` on it (#1753 (2) asks the smoke first; recorded). Seven reader runs, no reader below the
named model. Recorded, not changed: `docs/contract-honesttick.md` § 1d and `docs/handoff-2026-12-13-honesttick.md` § 5.

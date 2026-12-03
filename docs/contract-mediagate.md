# Agent contract — mediagate

File name: `docs/contract-mediagate.md`. Written by the lead (Claude Opus) before any agent started (`docs/orchestration.md` § 4).
Scope: ruling #2168 (C# gives the value of "Load pictures and GIFs" to the chat page) — Mission Control item
`n-20261127-remote-media-gate-page-store`. ONE item.

## 0 · Mechanism and the three graded options (the lead, before the build)
**Mechanism (read in the tree at `97fd1459`).** `mediaAutoloadOn()` (`src/shells/chat.html` :9082) reads
`spixi.media.autoload` from the page store; an absent key reads ON. Only the Settings shell writes the key
(`src/shells/settings.html` :1839, the Privacy row) and the launch shell for a new account (`src/shells/launch.html` :422).
C# keeps a mirror `SAutoDownload.loadPictures` (`Spixi/Meta/SAutoDownload.cs`, key `photoAutoDlLoadPictures`, absent = true),
written by `ixian:photoAutoDl:<setting>:<0|1>` (`Spixi/Pages/Settings/SettingsPage.xaml.cs` :1132; the Settings shell sends it
when the media switch flips and when the auto-download pick changes, `settings.html` :1688 / :1843) and set false for a new
account (`Spixi/Pages/Launch/LaunchPage.xaml.cs` :815). The chat page sends `setCaps` once per document in `onLoad`
(`SingleChatPage.xaml.cs` :2052), before `loadMessages()` (:2150). Callers of the gate: :1706 offer preview (data:, local) ·
**:2991 the remote GIF / picture tile (REMOTE)** · **:3465 the app-invite icon (REMOTE)** · :6096 the render key · :8209 the
auto-download offer (no fetch) · :8287 `setOfferPreview` (data:, local).

| Option | What | Grade | Why |
|---|---|---|---|
| **A (built)** — the main chat's design, with "the stricter source wins" | two cap words `mediaAutoOn` / `mediaAutoOff` on the existing `setCaps`, only with the switch ON; the shell: before the first `setCaps` closed; a word → the word AND the key not `'off'`; neither word → the key alone | **A** | closes the hole on every platform; no verb, no push name, no key; an in-page Off in an open chat holds at the next render as today for a GIF not loaded yet in that conversation (a GIF that already loaded stays, as before: `loadedMedia`); the key cannot re-open what C# says is Off |
| B — the word replaces the key | as A, but a word decides alone | C | an Off flipped in Settings while a chat is open (desktop split view: two WebViews) loads media until that chat reloads — weaker than today |
| C — A + the chat shell seeds the key | as A, and on `mediaAutoOff` with an ABSENT key the chat shell writes `'off'` into the page store, so the Settings row shows Off too | B | also closes the Settings-row side (below), but adds a new writer of a `spixi.*` key in the chat document and changes what another shell shows — outside this item's file areas; a question for Damir |

**What A does not close (a question for Damir, not built):** on an empty store the Settings › Privacy row reads the absent key as
ON, and its next `ixian:photoAutoDl:` send carries `:1` — it can flip the C# mirror to ON for an account that set Off, and from then
the chat word says "loads" too.

## 1 · Base
- Tree: `work/mediagate` @ "Merge pull request #36 from Rexoflex/work/s1proof" (`135f2127`; the build copy started on `97fd1459`, pull request 35 — 7809 observed there; pull request 36 adds only `scripts/quality/**` and one smoke line) · baseline: `smoke test CLEAN — 8031 pass` (the addendum's row)
  (0 failures) · CSH 1059 · tools: jsdom 29.1.1 · eslint 10.14.0 · globals 17.14.0 · tree-sitter 0.25.1 · tree-sitter-c-sharp 0.23.5
  (from `npm ci`; never `npm audit fix`) · .NET SDK 10.0.115 · `../Ixian-Core` @ `097341a`.
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts · the frozen bridge (#1312, #1478:
  own switch, old path = the fallback; NO new verb, NO new push name, NO new `spixi.*` key) · the security handover gate
  triggers · edit `src/`, never `Spixi/Resources/Raw/html` by hand (the generators write it) · no commit, no push, no full
  smoke, nothing in Ixian-Core · a comment says what or why, never history (R2: no batch or session name, no "round",
  no "#46 rN", at most ONE decision number per comment line) · no probe outside the dev fence (R5) · no app C# file grows
  past 1,500 lines, and a file already over it must not grow (R6: `SingleChatPage.xaml.cs` is 10,685 lines — a changed
  line is allowed, an added line is not) (#1963 (8)).
- Budget (R1): app C# code lines **+35**, `src/**` **+40**.

## 2 · Items and ownership
| Item | Agent | Model (effort high) | Owns (files / folders) | Reads only | Owes (pins + one deliberate break each) | Scratch folder |
|---|---|---|---|---|---|---|
| 1 the gate | builder | **fable** (Claude Fable 5.2, ruling #2168 / #2169 (1)) | `src/shells/chat.html` (the gate `mediaAutoloadOn()` and the `setCaps` handler ONLY) · `Spixi/Utils/SpixiFlags.cs` (ONE new block at the end) · `Spixi/Pages/Chat/SingleChatPage.xaml.cs` (ONE changed line: the `caps += mediaOriginCaps();` line; no added line) — or a NEW partial `Spixi/Pages/Chat/SingleChatPage.MediaAuto.cs` if a line edit cannot carry it · `scripts/csh/**` (one test class + `csh.csproj` lines) · NEW `scripts/pins-mediagate/**` · the hashed / source pins that hold the edited lines (name each, re-base with a one-line note, rule unchanged) · ONE registration line in `scripts/smoke-test.mjs` · the built outputs by the generators | everything else | see § 4 | `/home/claude/scratch/builder/` |
| — | lead | opus | the export docs, P134, the gate rows, the walk sheet | | | |

## 3 · Interfaces (the only contract between C# and the shell)
| Name | Shape | Provider | Consumer |
|---|---|---|---|
| cap word `mediaAutoOn` | a fixed word in the comma list of the EXISTING `setCaps` push (#242 grammar) | C#: `MediaAutoFlags.capWord(switchOn, SAutoDownload.loadPictures)` → `",mediaAutoOn"` when the switch is ON and the mirror is true | chat shell `setCaps` |
| cap word `mediaAutoOff` | the same; `",mediaAutoOff"` when the switch is ON and the mirror is false | C# | chat shell |
| neither word | `""` when the switch is OFF (the old path) | C# | chat shell: the page-store key alone decides, exactly as today |

The shell's rule (one state, `mediaWord` = `wait` · `none` · `on` · `off`, starts `wait`, reset never inside a document):
- `wait` (no `setCaps` yet in this document) → `mediaAutoloadOn()` = **false** (fail closed; never freed by a timer, L157).
- a `setCaps` list holding `mediaAutoOff` → `off` (Off wins if a list holds both); else holding `mediaAutoOn` → `on`; else
  (a list with neither) → `none` only while the state is `wait` (a later list without a word does not undo a word).
- `none` → the old expression: `localStorage.getItem('spixi.media.autoload') !== 'off'` (a storage throw → true, as today).
- `on` → true unless the key reads `'off'` (the stricter source wins: an in-page Off in an open chat holds at the next render,
  as today, for a GIF not loaded yet in this conversation — a URL that already loaded stays open, `loadedMedia`, inherited);
  a storage throw → the word decides.
- `off` → false (the key cannot re-open it inside this document; the next opened conversation gets the fresh word). An On set in
  Settings while this document is open does not reach it (C# sends the word once per document): the chat stays tap-to-load and an
  offer preview C# sends meanwhile is dropped, until the conversation is opened again. A later list with `mediaAutoOn` does turn
  `off` into `on` (only C# sends `setCaps`, once per document; a re-send on a mirror change would use it).
- When the value of `mediaAutoloadOn()` changes because of a `setCaps`, and the first render is done, the log re-renders ONCE
  (`renderLog()`, as the `reply` cap does).
- The words are read ONLY from the `setCaps` argument — never from `SPIXI_ENV.capabilities` or another push.

## 4 · What the builder owes and returns
Pins on the BUILT shell (jsdom, behaviour, #771 / #798), each with a deliberate break in a full copy of the tree that turns it
red for exactly its reason (#802):
1. empty store + `mediaAutoOff` → a received tenor / giphy GIF row is a tap-to-load tile, 0 remote requests; an app invite
   with a remote icon has no icon src (the rocket).
2. `mediaAutoOn` + empty store → the GIF loads (1 request), the app icon src is set.
3. a `setCaps` with neither word → the key decides: absent → loads; `'off'` → the tap tile (both key states).
4. history BEFORE any `setCaps` → 0 requests; then `setCaps` with `mediaAutoOn` → one re-render → the GIF loads.
5. a tap on one tile (two GIFs, word Off) loads that one item only (1 request).
6. stricter source: `mediaAutoOn` + key `'off'` → no load.
7. Harness tests (csh) for the C# rule: which word for which mirror value and switch state; the switch reader (absent = ON;
   a stored 0 acts only in dev mode; a store that throws = ON) and its `[FLAGS]` line (fixed words, 0|1).
"A request" in jsdom = a write of a remote http(s) URL to an `<img>` src (state the limit in the pin's head).
Returns: the files CHANGED · per pin the command, the green line, the break, the red line · ⚠ C# UNCOMPILED (the MAUI
build; csh compiles only the flags block) · the list of the gate's callers with file:line and which reach a REMOTE host ·
the hashed pins re-based (name, old/new hash, note) · anything seen outside the scope (a note, not a fix).

## 5 · Integration order and checks (the lead)
1. Copy back the changed files → the pipeline (shell-only: `build-shells`; bundle BEFORE shells if a bundle input changed) →
   the two `--check` gates → `node scripts/size-check.mjs --base origin/redesign/frontend --head HEAD` (R2 / R5 / R6) and
   `size-count` (R1).
2. Grep the smoke for the tokens of every edited line (L84). 3. The full smoke (one at a time, L153) + CSH → #46 → export →
   commit → push → read back → compare link.

## 6 · Stage 2 (R4)
| Switch | Old path (what stage 2 deletes) | Plumbing | Pins |
|---|---|---|---|
| `MediaAutoFlags.AutoWord` (`flagMediaAutoWord`) | the `""` branch of `capWord` and the shell's `none` state (the key alone) once every exe sends a word | the flags block, the `[FLAGS]` line, the csh switch rows (`switch_off_gives_no_word`, the switch=false half of `word_in_a_caps_list`, every `flags_*` test) | `pins-mediagate` a3 (neither word, `emptyList.`), a7 `envOffListNone.`, a9 `neither.`; b1 `CAPS_LINE`, b2 key, b3 `reads` / `capWord` / `line`; breaks s5, p2, p4, c2–c5; the re-based copies of the caps line (s6b, s7, s9, imgurl b-page, histcs a7); the `FLAGS_FROZEN` hash of g-sparekeep; the smoke inline `'none'` supply of gate 4 (~:30196). ⚠ Trap: once `none` is gone, `pins-s4/fixr4`'s `setCaps('')` leaves the document in `wait`, so m5 must then send a real word |

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|

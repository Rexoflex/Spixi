/* ==== fixb1 item 7 — SpareKeepShortSleep ON by default; the two fixb1 switches and their ONE [FLAGS] line (P50 / P51).
 *
 * Mechanism: docs/fixb1-mechanisms.md § Notes, item 7 (the switch read its preference with absent = 0 and the opt-in rule
 * "a stored 1 AND dev mode"). Now it takes the rule of the other three: S16PassRules.effectiveFlag (absent = ON, a stored 0
 * turns it off only in dev mode). The REAL SpixiFlags.init runs in csh (FixB1Tests.spare_keep_matrix, spare_keep_fresh_start_line,
 * new_flags_defaults_and_dev_mode; PerfB1FlagsTests). This SOURCE pin (stripCode; brace-matched bodies) holds:
 *   SPAREKEEP — the local `pk = 1` before init's try, the read `Get(SpareKeepShortSleepKey, 1)` inside it, the compute
 *               `S16PassRules.effectiveFlag(dev, pk)` after the catch; no `effectiveOptIn` anywhere (Spixi/**, scripts/csh/**);
 *               the property start value stays `= false` (before init = the old path); leaveDevMode is unchanged
 *               (`SpareKeepShortSleep = false;`, its only statement); the perfb1 [FLAGS] line and its words unchanged (the adb
 *               walk parses it);
 *   NEW FLAGS — the two keys `flagConfirmSafeDefault` / `flagDividerHoverLine`, the two properties `= true`, the two reads
 *               with absent 1 inside the try, both through S16PassRules.effectiveFlag after the catch; ONE
 *               `Logging.info(FixB1Rules.flagsLine(ConfirmSafeDefault, DividerHoverLine))` right after the perfb1 line, the
 *               last statement of init; flagsLine = fixed words and 0|1 only.
 *   FLAGSFILE — ★ #46 r4 (R4-3): SpixiFlags.cs WHOLE by SHA-256 of the exact bytes (a `#if WINDOWS` / `System.OperatingSystem.IsWindows()` arm that sets fc / xc / dev → red).
 * re-based by fixb2 item 4 (SpixiFlags.cs: + the two item-4 keys, properties, reads and computes and ONE `Logging.info(FixB2Rules.flagsLine(…))` after the fixb1 line) — FLAGSFILE hash;
 *               `oneLineAfterPerfb1`: the fixb1 line is followed by nothing but that ONE exact item-4 group (optional here; held in full by pins-fixb2/d-pay-confirm FLAGS);
 *               `compute`: `ConfirmSafeDefault = ` counted as a whole word (the new names end with it).
 * re-based by fixb2 #46 r1 (comment text): the doc comments of PayConfirmSafeDefault / MiniAppConfirmSafeDefault in SpixiFlags.cs now say that the safe path also needs NativeConfirm
 *               (FixB2Rules.useSafeDialog) and that the [FLAGS] line is written on every platform while the switches act only on Windows; no code token changed — FLAGSFILE hash only.
 * re-based by the photo1b merge with photo1a (2026-11-18): SpixiFlags.cs hash f9e1abe4… (photo1a's) → a580a17e… (photo1a + photo1b: 80 pure insertions, `readPhoto1b();` the last statement of init after photo1a's group); break M1: `readPhoto1b();` moved before the photo1a group → this pin's NEW FLAGS row + FLAGSFILE, pins-fixb2/d-pay-confirm FLAGS and pins-perfb1/f-flags `compute` and pins-v1am/c-csharp `lines` red (measured: 5 pin rows red), csh 6 red (769 pass)
 * Deliberate breaks (#802): fixb1 builder-a report — the read's absent value 1 → 0 → red `readAbsentOn` (+ CSH); the compute
 * back to an opt-in shape (`dev && pk == 1`) → red `computeRule`; the start value `= true` → red `startValueOld`; the fixb1
 * line moved before the perfb1 line → red `oneLineAfterPerfb1`; `dividerline=` → `divider=` → red `lineWords`. Restored. */
import { createHash } from 'node:crypto';
import { readFileSync as readBytes } from 'node:fs';
// ★ photo1a #46 r8 (2026-11-18, NIT-1): the tail is now FOUR computes + flagsLine(PhotoMediaAfterPaint, PhotoFewerFileChecks, PhotoThumbStore, VoicePeaksStore); the text below is the 2026-11-17 state.
// ★ photo1a re-base (2026-11-17): fixb1 NEW FLAGS (the fixb1 line is no longer init's last statement: an optional EXACT photo1a tail may follow: 2 computes + the one `Logging.info(PhotoOpenRules.flagsLine(PhotoMediaAfterPaint, PhotoFewerFileChecks));`) · fixb1 item 7 FLAGSFILE (new SHA-256 b89f31b4… after a look at `git diff -- Spixi/Utils/SpixiFlags.cs`: pure insertion, 0 deleted lines, no #if — 2 key consts, 2 `{ get; private set; } = false` props, `int qa = 1, qf = 1;`, 2 `Preferences.Default.Get(…, 1)` reads inside the try, 2 `effectiveFlag` computes, ONE flagsLine log line) — same claims, new shape.
export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, existsSync, join } = h;
  const raw = (f) => readFileSync(join(root, f), 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const rd = (f) => stripCode(raw(f));
  const span = (t, sig, from = 0) => {
    const at = t.indexOf(sig, from); if (at < 0) return { at: -1, end: -1, text: '' };
    const o = t.indexOf('{', at + sig.length); if (o < 0) return { at, end: -1, text: '' };
    let d = 0;
    for (let k = o; k < t.length; k++) { if (t[k] === '{') d++; else if (t[k] === '}' && --d === 0) return { at, end: k + 1, text: t.slice(o, k + 1) }; }
    return { at, end: -1, text: '' };
  };
  const count = (t, s) => t.split(s).length - 1;
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);

  const SF = rd('Spixi/Utils/SpixiFlags.cs');
  const init = span(SF, 'public static void init()').text;
  const at = (s) => init.indexOf(s);
  const iTry = init.search(/\btry\s*\{/), iCatch = at('catch (Exception ex)');
  const iCatchEnd = iCatch < 0 ? -1 : iCatch + span(init, 'catch (Exception ex)', iCatch).text.length;
  const inTry = (s) => count(init, s) === 1 && at(s) > iTry && at(s) < iCatch;
  const afterCatch = (s) => count(init, s) === 1 && at(s) > iCatchEnd && iCatchEnd > 0;
  const walk = (d) => readdirSync(join(root, d), { withFileTypes: true }).flatMap((e) =>
    e.name === 'obj' || e.name === 'bin' ? [] : e.isDirectory() ? walk(d + '/' + e.name) : (e.name.endsWith('.cs') ? [d + '/' + e.name] : []));
  const optInLeft = [...walk('Spixi'), ...walk('scripts/csh')].filter((f) => /\beffectiveOptIn\b/.test(rd(f)));
  const PERF_LINE = 'Logging.info(PerfB1Rules.flagsLine(WarmOnIdle, SpareRearm, SpareKeepShortSleep, PhoneNoEmptyDetail));';
  const FIX_LINE = 'Logging.info(FixB1Rules.flagsLine(ConfirmSafeDefault, DividerHoverLine));';
  /* ★ photo1a re-base (2026-11-17): fixb1 NEW FLAGS — the fixb1 line is no longer the LAST statement of init: the lead's photo1a block
   * follows it (two computes + the photo1a [FLAGS] line; pins-photo1a/a-open holds that block). The re-based claim: the fixb1 line is
   * still ONE and still comes right after the perfb1 line, and what may follow it is nothing (the pre-batch shape) or EXACTLY the
   * photo1a block — any other trailing statement is red. */
  const PHOTO_TAIL = ['PhotoMediaAfterPaint = S16PassRules.effectiveFlag(dev, qa);', 'PhotoFewerFileChecks = S16PassRules.effectiveFlag(dev, qf);',
    'PhotoThumbStore = S16PassRules.effectiveFlag(dev, qt) && ChatMediaStore.platformOn;', 'VoicePeaksStore = S16PassRules.effectiveFlag(dev, qv) && ChatMediaStore.platformOn;',   // ★ photo1a re-base (2026-11-18): PO-3 / PO-6 are back — 4 computes, the line takes 4 properties
    'Logging.info(PhotoOpenRules.flagsLine(PhotoMediaAfterPaint, PhotoFewerFileChecks, PhotoThumbStore, VoicePeaksStore));'];
  /* ★ defaultsb re-base (2026-11-18, after a look at `git diff -- Spixi/Utils/SpixiFlags.cs`: a pure insertion, 24 lines added, 0 deleted, no #if — 3 key consts, 3 `{ get; private set; } = false` props, `int da = 1, dp = 1, dl = 1;`, 3 `Preferences.Default.Get(…, 1)` reads inside the try, 3 `effectiveFlag` computes and ONE `Logging.info(DefaultsRules.flagsLine(…))` after the photo1a line): after the photo1a tail ONLY the exact defaultsb tail may follow (pins-defaultsb/a-defaults d11 holds it in full) */
  const DEFAULTS_TAIL = ['DefaultAppLockOn = S16PassRules.effectiveFlag(dev, da);', 'DefaultPayConfirmOn = S16PassRules.effectiveFlag(dev, dp);', 'LockDelayOneMinute = S16PassRules.effectiveFlag(dev, dl);',
    'Logging.info(DefaultsRules.flagsLine(DefaultAppLockOn, DefaultPayConfirmOn, LockDelayOneMinute));'];
  const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const RU = rd('Spixi/Utils/PerfB1Rules.cs');
  const FX = rd('Spixi/Utils/FixB1Rules.cs');

  /* ── SPAREKEEP ── */
  const sk = {
    found: init.length > 0 && iTry > 0 && iCatch > iTry,
    localOn: /int pw = 1, pr = 1, pk = 1, pn = 1;/.test(init) && at('int pw = 1, pr = 1, pk = 1, pn = 1;') < iTry,
    readAbsentOn: inTry('pk = Preferences.Default.Get(SpareKeepShortSleepKey, 1);') && count(SF, 'Get(SpareKeepShortSleepKey') === 1,
    computeRule: afterCatch('SpareKeepShortSleep = S16PassRules.effectiveFlag(dev, pk);') && count(SF, 'SpareKeepShortSleep = ') === 2,
    noOptInLeft: optInLeft.length === 0,
    startValueOld: /public static bool SpareKeepShortSleep \{ get; private set; \} = false;/.test(SF),
    leaveDevModeKept: /public static void leaveDevMode\(\)\s*\{\s*SpareKeepShortSleep = false;\s*\}/.test(SF),
    perfLineKept: count(SF, PERF_LINE) === 1 && afterCatch(PERF_LINE)
      && /public static string flagsLine\(bool warmIdle, bool spareRearm, bool spareKeep, bool noEmptyDetail\)\s*\{\s*return "\[FLAGS\] warmidle=" \+ b\(warmIdle\) \+ " sparerearm=" \+ b\(spareRearm\) \+ " sparekeep=" \+ b\(spareKeep\)\s*\+ " noemptydetail=" \+ b\(noEmptyDetail\);\s*\}/.test(RU),
  };
  ok(F(sk).length === 0,
    '★ fixb1 item 7 SPAREKEEP: SpixiFlags.init reads flagSpareKeepShortSleep with absent = 1 inside its try and computes SpareKeepShortSleep = S16PassRules.effectiveFlag(dev, pk) after the catch (ON by default; a stored 0 acts only in dev mode); PerfB1Rules.effectiveOptIn is gone (Spixi + the harness); the start value stays false (before init = the old path); leaveDevMode still sets it false (the old path in this process); the perfb1 [FLAGS] line and its words are unchanged — failing: ' + JSON.stringify(F(sk)) + (optInLeft.length ? ' optIn in: ' + optInLeft.join(',') : ''));

  /* ── NEW FLAGS ── */
  const nf = {
    keys: /public const string ConfirmSafeDefaultKey = "flagConfirmSafeDefault";/.test(SF) && /public const string DividerHoverLineKey = "flagDividerHoverLine";/.test(SF)
      && count(SF, '"flagConfirmSafeDefault"') === 1 && count(SF, '"flagDividerHoverLine"') === 1,
    props: /public static bool ConfirmSafeDefault \{ get; private set; \} = true;/.test(SF) && /public static bool DividerHoverLine \{ get; private set; \} = true;/.test(SF),
    locals: /int fc = 1, fd = 1;/.test(init) && at('int fc = 1, fd = 1;') < iTry,
    reads: inTry('fc = Preferences.Default.Get(ConfirmSafeDefaultKey, 1);') && inTry('fd = Preferences.Default.Get(DividerHoverLineKey, 1);'),
    compute: afterCatch('ConfirmSafeDefault = S16PassRules.effectiveFlag(dev, fc);') && afterCatch('DividerHoverLine = S16PassRules.effectiveFlag(dev, fd);')
      && (SF.match(/\bConfirmSafeDefault = /g) || []).length === 1 && count(SF, 'DividerHoverLine = ') === 1,   // ★ re-based by fixb2 item 4: a whole word (PayConfirmSafeDefault / MiniAppConfirmSafeDefault end with it)
    oneLineAfterPerfb1: count(SF, 'FixB1Rules.flagsLine(') === 1
      && new RegExp(PERF_LINE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*ConfirmSafeDefault = S16PassRules\\.effectiveFlag\\(dev, fc\\);\\s*DividerHoverLine = S16PassRules\\.effectiveFlag\\(dev, fd\\);\\s*'
        + FIX_LINE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        /* ★ re-based by fixb2 item 4: after the fixb1 line ONLY the item-4 group may follow (pins-fixb2/d-pay-confirm FLAGS holds it in full) · ★ merge with photo1a (2026-11-18): then the optional exact photo1a tail */
        + '(?:\\s*PayConfirmSafeDefault = S16PassRules\\.effectiveFlag\\(dev, fp\\);\\s*MiniAppConfirmSafeDefault = S16PassRules\\.effectiveFlag\\(dev, fm\\);\\s*Logging\\.info\\(FixB2Rules\\.flagsLine\\(PayConfirmSafeDefault, MiniAppConfirmSafeDefault\\)\\);)?'
        /* ★ photo1a merge: the optional exact photo1a tail; ★ defaultsb re-base: + the optional exact defaultsb tail, only after the photo1a tail */
        + '(?:\\s*' + PHOTO_TAIL.map(reEsc).join('\\s*') + '(?:\\s*' + DEFAULTS_TAIL.map(reEsc).join('\\s*') + ')?)?'
        /* ★ re-based by photo1b (flags): after the photo1a group (which follows the fixb2 group) ONLY the one statement `readPhoto1b();` (SpixiFlags' own block: its five reads, [FLAGS] photo1b line) may follow — exact text, exact place, at the very end of init
         * ★ merge defaultsb x photo1b (2026-11-22): the order is photo1a tail, the optional exact defaultsb tail, then `readPhoto1b();` — nothing else between or after */
        /* ★ fixb4 re-base (2026-11-22, after a look at `git diff -- Spixi/Utils/SpixiFlags.cs`: a pure insertion, 36 lines added, 0 deleted, no #if — 2 key consts, 2 `{ get; private set; } = false` props, the private readFixb4() and ONE call `readFixb4();` directly after `readPhoto1b();`): then ONLY the optional `readFixb4();` (pins-fixb4/b-defaults d1 holds it) */
        + '(?:\\s*readPhoto1b\\(\\);(?:\\s*readFixb4\\(\\);)?)?'
        + '\\s*\\}$').test(init),
    lineWords: /public static string flagsLine\(bool confirmDefault, bool dividerLine\)\s*\{\s*return "\[FLAGS\] confirmdefault=" \+ b\(confirmDefault\) \+ " dividerline=" \+ b\(dividerLine\);\s*\}/.test(FX)
      && /private static string b\(bool v\) => v \? "1" : "0";/.test(FX),
    noDevControl: !/ConfirmSafeDefault|DividerHoverLine|confirmdefault|dividerline/.test(rd('Spixi/Pages/Dev/DevPage.xaml.cs')),
  };
  ok(F(nf).length === 0,
    '★ fixb1 NEW FLAGS (P50 / P51): SpixiFlags — flagConfirmSafeDefault + flagDividerHoverLine (int prefs, absent = 1) read in init\'s try, ConfirmSafeDefault / DividerHoverLine default ON through S16PassRules.effectiveFlag after the catch; ONE Logging.info(FixB1Rules.flagsLine(…)) right after the perfb1 line, the last statement of init ("[FLAGS] confirmdefault=<0|1> dividerline=<0|1>"); no Developer-screen control in this batch — failing: ' + JSON.stringify(F(nf)));

  /* ── HARNESS ── */
  const T = existsSync(join(root, 'scripts/csh/FixB1Tests.cs')) ? raw('scripts/csh/FixB1Tests.cs') : '';
  const hz = {
    tests: ['flags_line_text', 'new_flags_defaults_and_dev_mode', 'spare_keep_matrix', 'spare_keep_fresh_start_line']
      .every((m) => new RegExp('\\[TestMethod\\]\\s*public void ' + m + '\\(\\)').test(T)),
    compiled: count(raw('scripts/csh/csh.csproj'), '<Compile Include="../../Spixi/Utils/FixB1Rules.cs" />') === 1,
  };
  ok(F(hz).length === 0,
    '★ fixb1 item 7 HARNESS: FixB1Tests holds the flag-line, new-flag, sparekeep-matrix and fresh-start tests and csh.csproj compiles FixB1Rules.cs — failing: ' + JSON.stringify(F(hz)));

  /* ── FLAGSFILE (★ #46 r4, R4-3): SpixiFlags.cs WHOLE — the design answer is to freeze, not to add patterns ── */
  const FLAGS_FROZEN = '0ae9c602f5e32b7f36f75108af29075786ec48a35455eef68a1e938f69a461b2';   // ★ re-based for the media word in the Settings page (2026-12-03, base a522c5c6): after a look at `git diff a522c5c6 -- Spixi/Utils/SpixiFlags.cs` — the file = the base d266cadd… + EXACTLY 36 added lines (0 deleted): a blank line and ONE block, the `MediaWordFlags` class (2 key consts, 2 properties, bits / read / of / resendWord / flagsLine; its one `Logging.info(flagsLine(state))`), appended after `MediaAutoFlags` as the last type of the namespace; init() and every earlier byte untouched, no `#if`, no call from init (csh MediaWordTests runs the block; pins-mediagate2/a-cs k5 holds its text); the rule (SHA-256 of the exact bytes) is unchanged. Superseded d266cadd… (train 4), whose note follows, word for word:
  // (train 4) ★ train4 re-base (2026-12-02, merge train 4 on redesign/frontend @ 135f2127): re-based ONCE on the merged tree after a look at `git diff 135f2127 -- Spixi/Utils/SpixiFlags.cs` — the file = the base 38df62a2… + EXACTLY 115 added lines (0 deleted), three blocks at the end after ImgurlFlags, each whole and byte-identical to its branch, in the train's merge order: the 54 lines of memlean (a blank line and `MemoryFlags`), the 26 lines of winstore (a blank line and `WinStoreFlags`), the 35 lines of mediagate (a blank line and `MediaAutoFlags`); no other line of the file changed; the rule (SHA-256 of the exact bytes) is unchanged. Superseded: d5bd9cdc… (memlean), 2310e6c6… (winstore), eaef5cc3… (mediagate), each the hash of its branch's file; the mediagate side's "whose note follows, word for word" is the "(the base)" line below the memlean side
  // (memlean side) ★ memlean re-base (2026-12-02, base redesign/frontend @ 97fd1459): re-based after a look at `git diff 97fd1459 -- Spixi/Utils/SpixiFlags.cs` — the file = the base 38df62a2… + EXACTLY 54 added lines (0 deleted): a blank line and ONE block, the `MemoryFlags` class (3 key consts, 3 properties, bits / read / flagsBody; its one state line `MemoryFlagsLine.state(b)` inside ONE `#if SPIXI_DEV_COEXIST` … `#endif`), appended after ImgurlFlags as the last type of the namespace; init() and every earlier byte untouched (pins-memlean/d-flags holds the block; csh MemoryFlagsTests runs it). Superseded 38df62a2… (the base). The note before it follows, word for word:
  // (the base) ★ imgurlfix merge (2026-11-28, redesign/frontend @ e3d69266 into work/imgurl): re-based after a look at both diffs — the merged file = the base 689e3eee… + EXACTLY 153 added lines (0 deleted): the 45 lines of `MacfixaFlags` (macfixa, via train1), then the 58 lines of quotebox2 (`QuoteBox2Flags` and the dev-only `ReplyMatchLog` inside ONE `#if SPIXI_DEV_COEXIST` … `#endif`), then the 50 lines of imgurl (a blank line and `ImgurlFlags`), each block byte for byte as on its own branch, base side first, as the last types of the namespace; init() and every earlier byte untouched. Superseded 9a210a2d… (train2) and f83a82f8… (imgurl after train1). The side notes follow, word for word:
  // (winstore side) ★ winstore re-base (2026-12-02): re-based after a look at `git diff origin/redesign/frontend -- Spixi/Utils/SpixiFlags.cs` — the file = the base 38df62a2… + EXACTLY 26 added lines (0 deleted): ONE block at the end, after ImgurlFlags, the `WinStoreFlags` class (key flagWinStoreFolder, absent = 1, S16PassRules.effectiveFlag, ONE [FLAGS] winstore line); no #if, init() untouched; pins-winstore/a-store w9 holds the block; the rule of this pin is unchanged. Previous: ★ imgurlfix merge (2026-11-28, redesign/frontend @ e3d69266 into work/imgurl): re-based after a look at both diffs — the merged file = the base 689e3eee… + EXACTLY 153 added lines (0 deleted): the 45 lines of `MacfixaFlags` (macfixa, via train1), then the 58 lines of quotebox2 (`QuoteBox2Flags` and the dev-only `ReplyMatchLog` inside ONE `#if SPIXI_DEV_COEXIST` … `#endif`), then the 50 lines of imgurl (a blank line and `ImgurlFlags`), each block byte for byte as on its own branch, base side first, as the last types of the namespace; init() and every earlier byte untouched. Superseded 9a210a2d… (train2) and f83a82f8… (imgurl after train1). The side notes follow, word for word:
  // (mediagate side) ★ mediagate re-base (2026-12-02): re-based after a look at `git diff 97fd1459 -- Spixi/Utils/SpixiFlags.cs` — the file = the base 38df62a2… + EXACTLY 35 added lines (0 deleted): a blank line and ONE block, the `MediaAutoFlags` class (1 key const, 1 property, bits / read / capWord / flagsLine), appended after `ImgurlFlags` as the last type of the namespace; init() and every earlier byte untouched, no `#if`, no call from init (csh MediaAutoTests runs the block; pins-mediagate/b-page b3 holds its text). Superseded 38df62a2… (the imgurlfix merge), whose note follows, word for word:
  // (before imgurlfix, the train2 side) ★ train2 re-base (2026-11-27): re-based ONCE on the merged tree after a look at `git diff ae7b8303 -- Spixi/Utils/SpixiFlags.cs` — the file = the base 689e3eee… + EXACTLY 103 added lines (0 deleted): the 45 lines of the `MacfixaFlags` block (macfixa, via train1), then the 58 lines of quotebox2 (the `QuoteBox2Flags` class and the dev-only `ReplyMatchLog` class inside ONE `#if SPIXI_DEV_COEXIST` … `#endif`), each block byte for byte as on its own branch, in merge order, as the last types of the namespace; init() and every earlier byte untouched. Superseded 2200a95a… (macfixa / train1) and 9164f903… (quotebox2).
  // (before imgurlfix, the imgurl side) ★ merge imgurl x redesign/frontend @ b3e20d04 (2026-11-27): re-based after a look at both diffs — the merged file = the base 689e3eee… + EXACTLY the 45 macfixa lines (the MacfixaFlags class, first, as on the base side) + EXACTLY the 50 imgurl lines (a blank line and the ImgurlFlags class, after it); 0 deleted, no #if, init() untouched. Superseded 2200a95a… (macfixa) and c662f79e… (imgurl). The two side notes follow, word for word:
  // (imgurl) re-based by imgurl (2026-11-27, after #1972): + the ImgurlFlags block after SmallFixFlags (3 switches: MediaOrigin, MediaKeep, TrimHook; pure insertions, 0 deleted lines, no #if; `git diff ae7b8303` read; csh ImgurlFlagsTests.cs) — was 689e3eee8e19… (base);
  // (before train2, the macfixa side) ★ macfixa re-base (2026-11-27): re-based after a look at `git diff ae7b8303 -- Spixi/Utils/SpixiFlags.cs` — the file = the base 689e3eee… + EXACTLY 45 added lines (0 deleted): ONE block, the `MacfixaFlags` class (3 key consts, 3 properties, bits / read / on / flagsLine), appended after the fixb5 block as the last type of the namespace; init() and every earlier byte untouched, no `#if`, no call from init (csh MacfixaFlagsTests runs the block). Superseded 689e3eee… (base ae7b8303). // ★ fixb5 re-base (2026-11-25): re-based after a look at `git diff 0eda93f5 -- Spixi/Utils/SpixiFlags.cs` — the file = the base 5834ccd9… + EXACTLY 45 added lines (0 deleted): ONE block, the `SmallFixFlags` class (2 key consts, 2 properties, bits / read / flagsLine), appended after the lockb block as the last type of the namespace; init() and every earlier byte untouched, no `#if`, no call from init. Superseded 5834ccd9… (base 0eda93f5). // ★ lockb re-base (2026-11-23): re-based after a look at `git diff 462ba3e4 -- Spixi/Utils/SpixiFlags.cs` — the file = the base 1d1ba11e… + EXACTLY the 85 lockb lines (85 added, 0 deleted): ONE block, the `LockbFlags` class (3 key consts, 3 properties, ensureRead / read / flagsLine), appended after the histcs block as the last type of the namespace; init() and every earlier byte untouched, no `#if`, no call from init (pins-lockb/b-csharp b7 holds the base remainder and the block's code; its b8 holds that the block only reads, logs once and is not called from init). Superseded 1d1ba11e… (base 462ba3e4). Break: one `0` → `1` in the block's default (`int h = 1, n = 1, c = 1;` → `c = 0`) or any added byte → this key red (run 2026-11-23). // ★ histcs merge re-base (2026-11-23, the merge of work/fixb4 @ 8ce1215d, ruling 1834): re-based after a look at `git diff HEAD -- Spixi/Utils/SpixiFlags.cs` — the merged file = the histcs file (735bcedd…) + EXACTLY the 36 fixb4 lines (36 added, 0 deleted: the fixb4 block before the perfb1 #46 r1 comment and the one `readFixb4();` call after `readPhoto1b();`); the histcs block after the class unchanged. Superseded 735bcedd… (histcs) and e57fc2f9… (fixb4). ★ fixb4 side: ★ fixb4 re-base (2026-11-22): f6bbbddb… → e57fc2f9… after a look at `git diff -- Spixi/Utils/SpixiFlags.cs` (36 lines added, 0 deleted: the fixb4 block — 2 keys, 2 props, readFixb4 — and the one call after readPhoto1b(); no #if, no other line touched) ★ histcs side: ★ histcs #46 r1 (2026-11-22): re-based after a look at the diff of the round-1 fix — inside the histcs block only: OlderBusy is OWNER-aware (an object token, tryEnter(owner) / leave(owner) by Interlocked.CompareExchange) and HistoryOlderRules.schedule takes the owner and leaves with it (two `busy.leave(owner)`), + their comments; init() and every line outside the block unchanged (pins-histcs/a-path a8 = the base). Superseded 58465410cb5b…. ★ histcs (2026-11-22): re-based after a look at `git diff 338d30f4 -- Spixi/Utils/SpixiFlags.cs` — the file = the base + ONE appended block after the closing brace of class SpixiFlags (HistcsFlags, OlderDrop, HistoryOlderRules, OlderBusy, OlderPushGate; 0 lines deleted, init() untouched — pins-histcs/a-path a8 holds the rest = the base); superseded f6bbbddb5a0c… (the defaultsb x photo1b merge). ★ merge defaultsb x photo1b (2026-11-22): re-based after a look at `git diff origin/redesign/frontend -- Spixi/Utils/SpixiFlags.cs` — the merged file = the photo1b base + EXACTLY the 24 defaultsb lines (24 added, 0 deleted: 3 key consts, 3 props, `int da = 1, dp = 1, dl = 1;`, 3 Get reads inside the try, 3 effectiveFlag computes, ONE Logging.info(DefaultsRules.flagsLine(…)) between the photo1a line and `readPhoto1b();`); nothing else. Superseded: a580a17e0f29… (photo1b + photo1a) and ★ defaultsb re-base (2026-11-18): e56a1754a833… (after a look at the same 24-line insertion: pure insertion, no #if). Was (the merge of fixb2 + photo1a, 14ae57f2): f9e1abe4… · was (photo1a): 71d575ab… · was (fixb2): 8550c50f…
  // (before train2, the quotebox2 side) ★ quotebox2 re-base (2026-11-27): re-based after a look at `git diff ae7b8303 -- Spixi/Utils/SpixiFlags.cs` — the file = the base 689e3eee… + EXACTLY 58 added lines (0 deleted), appended after SmallFixFlags at the end of the namespace: the `QuoteBox2Flags` class (1 key const, 1 property, bits / read / flagsLine; csh QuoteBox2Tests flags_*) and the dev-only `ReplyMatchLog` class wholly inside ONE `#if SPIXI_DEV_COEXIST` … `#endif` (pins-quotebox2/b-matchlog b5); init() untouched. ★ size re-base (2026-11-27): only the two class comments reworded (no batch name; `matchReply logs it` → `tryReplyMatch logs it`), still 58 added / 0 deleted; superseded 3a2343ce…
  // (before fixb4) ★ merge defaultsb x photo1b (2026-11-22): re-based after a look at `git diff origin/redesign/frontend -- Spixi/Utils/SpixiFlags.cs` — the merged file = the photo1b base + EXACTLY the 24 defaultsb lines (24 added, 0 deleted: 3 key consts, 3 props, `int da = 1, dp = 1, dl = 1;`, 3 Get reads inside the try, 3 effectiveFlag computes, ONE Logging.info(DefaultsRules.flagsLine(…)) between the photo1a line and `readPhoto1b();`); nothing else. Superseded: a580a17e0f29… (photo1b + photo1a) and ★ defaultsb re-base (2026-11-18): e56a1754a833… (after a look at the same 24-line insertion: pure insertion, no #if). Was (the merge of fixb2 + photo1a, 14ae57f2): f9e1abe4… · was (photo1a): 71d575ab… · was (fixb2): 8550c50f…
  const flagsGot = createHash('sha256').update(readBytes(join(root, 'Spixi/Utils/SpixiFlags.cs'))).digest('hex');
  ok(flagsGot === FLAGS_FROZEN,
    '★ fixb1 item 7 FLAGSFILE (#46 r4 R4-3): Spixi/Utils/SpixiFlags.cs is held WHOLE by SHA-256 of its EXACT bytes — init() reads every switch there, and a statement the keys above do not name (`#if WINDOWS / dev = true; fc = 0; xc = 0; / #endif` before `SecureWalletPass = …`, `if (System.OperatingSystem.IsWindows()) { fc = 0; }`, a comment line-ended by a lone CR / U+0085 / U+2028 / U+2029) would switch the safety flags per platform where the csh harness never looks. A line-end or BOM change also turns this red. Re-base ONLY after a look at the diff (#1596; pins-perfb1toggle/a-extra counts mentions in this file and does not conflict). want ' + FLAGS_FROZEN.slice(0, 12) + '… got ' + flagsGot);
}

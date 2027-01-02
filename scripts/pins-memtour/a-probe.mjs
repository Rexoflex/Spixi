/* ==== memtour · A — the developer-build line `[P1] mem …` and its intent door (docs/contract-memtour.md I1 / I2).
 * Spixi/Utils/MemProbe.cs (dev-only) logs ONE line per accepted `memtag` (s0 … s5) and per 60 s tick; MainActivity.OnNewIntent
 * hands the intent over with ONE added line inside its existing `#if SPIXI_DEV_COEXIST` group. The activity is exported, so
 * any app on the phone can send the intent to a dev build: the handler takes only a tag from the fixed list and does nothing
 * but the line, a forced collection at most once per 5 s, and one tick timer.
 * The pure half (the tag list, the 5 s gate, the I1 body, emit: one line, no second collection inside 5 s) RUNS in the C#
 * harness (scripts/csh/MemProbeTests.cs); this module holds the SOURCE of the rest.
 * SOURCE PIN (#1735) — LIMITS: the Android half (onIntent, post, the WebView walk, up, jheapkb, the timer) is UNCOMPILED in the
 * cloud, so the keys hold comment-stripped TEXT (stripCode; brace-matched bodies; directive lines kept), not bindings: a shadow
 * type named MemProbe / P1Perf / GC / Task in another namespace, a `using` alias, a call reached by reflection, a csproj that
 * defines SPIXI_DEV_COEXIST in a store build (the store-release gate of Spixi.csproj, O-35, holds that) or a #define in a file
 * this pin does not read is not seen. The deny-list of a3 is a word list, not a data-flow proof. a2 holds MainActivity.cs by
 * SHA-256 of the whole file with the one call line removed (BOM dropped, CRLF read as LF), so ANY other edit of that file turns
 * a2 red and needs a re-base after a look at the diff (the base is `e3d69266`; CI history is shallow, so no git call is made).
 *   a1 fence   — MemProbe.cs: before the first directive only comments and white space; the directive lines are EXACTLY, in
 *                this order, `#if SPIXI_DEV_COEXIST` · `#if ANDROID` · `#endif` · `#endif` (no #else / #elif / #define / #undef /
 *                #pragma / #line / #region), the last code line is the outer `#endif`; the Android half (onIntent, post,
 *                quiet, read, webViews, count, upSec, javaHeapKb, the timer fields) lies inside `#if ANDROID`; outside it no
 *                Android / Java / Maui / MainActivity / Task / Timer word; the raw file holds no line end other than LF / CRLF.
 *   a2 call    — MainActivity.cs equals the base with exactly ONE added line, CALL_LINE, right after OnNewIntent's
 *                `readPerfB1Extra(intent);` line and right before that group's `#endif`, inside OnNewIntent's body, in the region
 *                stack exactly `SPIXI_DEV_COEXIST`.
 *   a3 handler — onIntent's body is ONE `try { … } catch (Exception) { }`; LaunchedFromHistory is tested once, before any read;
 *                the file reads exactly two extras, `GetStringExtra("memtag")` (through tagOf) and then — after `if (tag ==
 *                null) return;` — `GetStringExtra("gc") == "1"`; no other extra / Data / Extras / ToUri read; the timer is made
 *                once, in the statement of `Interlocked.Exchange(ref ticking, 1) == 0`, and its callback posts `"tick", false`;
 *                `Task.Run` once, in post, around emit; the whole lines of `quiet` (it runs its action inside read's catch) and of
 *                `read` (one try / catch that returns -1) are held, as POST_LINE is (#46 r1 O-1: `quiet => a();` with no catch
 *                would let a throw of the tick callback end the process); emit is called only there and its body is held whole (the tag mapped to
 *                the list's literal, the gate, the three-call collection, one P1Perf.line); `GC.Collect(` only twice and
 *                `GC.WaitForPendingFinalizers(` only once, all inside emit; no Logging word, `P1Perf.` only that one line call;
 *                no file / stream / network / Preferences / navigation / activity / clipboard / console / reflection word; no
 *                string format or interpolation; every catch is `catch (Exception) { }` or read's `{ return -1; }`.
 *   a4 store   — Spixi/** (comment-stripped .cs) names `MemProbe` only in MemProbe.cs and once in MainActivity.cs, that once
 *                being CALL_LINE's call inside the dev group (a store build compiles neither the class nor the call).
 *   a5 harness — csh.csproj (XML comments stripped) compiles MemProbe.cs once, with SPIXI_DEV_COEXIST and without ANDROID, and
 *                MemProbeTests holds its 13 tests (names, not assertions: the CSH count is the gate).
 * DELIBERATE BREAKS (#802; one token each in a full copy, `node scripts/run-pins.mjs --root <copy> pins-memtour/a-probe`; the
 * red keys are the ones observed at the first version):
 *   fence    MemProbe.cs `#if SPIXI_DEV_COEXIST` → `#if SPIXI_DEV_COEXISTS` → a1 (directives);
 *   android  MemProbe.cs `#if ANDROID` → `#if WINDOWS` → a1 (directives, androidMembers, pureHalf);
 *   call     MainActivity.cs CALL_LINE `onIntent(intent);` → `onIntent(Intent);` → a2 (oneLine, base, after, inOnNewIntent, region),
 *            a4 (callDevOnly);
 *   history  MemProbe.cs `LaunchedFromHistory) != 0 ? null` → `LaunchedFromHistory) == 0 ? null` → a3 (shape);
 *   tag      MemProbe.cs `GetStringExtra("memtag")` → `GetStringExtra("memtag2")` → a3 (shape, twoExtras);
 *   extra    MemProbe.cs `GetStringExtra("gc") == "1"` → `GetStringExtra("gc") != "1"` → a3 (gcRead);
 *   order    MemProbe.cs `if (tag == null) return;` → `if (tag == null) { }` → a3 (gcRead);
 *   tick     MemProbe.cs `post("tick", false, …)` → `post("tick", true, …)` → a3 (tick);
 *   gate     MemProbe.cs `t != "tick" && gc &&` → `t != "tick" || gc &&` → a3 (emitBody);
 *   sink     MemProbe.cs read's catch `{ return -1; }` → `{ System.IO.File.Delete("x"); return -1; }` → a3 (noSink, catches, quietRead);
 *   quiet    MemProbe.cs `quiet(Action a) => read(() => { a(); return 0; });` → `quiet(Action a) => a();` → a3 (quietRead);
 *   store    MemProbe.cs `internal static class MemProbe` → `internal static class MemProbeX` → a4 (names, declared);
 *   harness  csh.csproj `Utils/MemProbe.cs" />` → `Utils/MemProbe2.cs" />` → a5 (compiles). */
import { createHash } from 'node:crypto';
import { stripXmlComments } from '../lib/strip-xml-comments.mjs';

export const MP_F = 'Spixi/Utils/MemProbe.cs', MA_F = 'Spixi/Platforms/Android/MainActivity.cs', CSH_F = 'scripts/csh/csh.csproj',
  TEST_F = 'scripts/csh/MemProbeTests.cs';
/** the ONE added line of MainActivity.cs (its own text, with the line end) */
export const CALL_LINE = '        SPIXI.MemProbe.onIntent(intent);   // the [P1] mem line of the adb script (the memtag extra); log only, no navigation\n';
export const PREV_LINE = '        readPerfB1Extra(intent);   // stores only, as in OnCreate\n';
/** SHA-256 of MainActivity.cs at the base e3d69266 (git show e3d69266:<file>; BOM dropped, CRLF → LF) = the file without CALL_LINE */
export const BASE = '72f1d7a42b4d1b1312ba8a8fd0493105125b6544c2f100e8f04a8789d78e2d62';   /* re-based after its diff: the label of the activity is AppEdition.Name */   /* re-based by clean11: comments only (token-equal says RESULT EQUAL, no code line moved); was c6ee22eb1e35… */   /* re-based (small2, P180) after its diff: the head of OnCreate, the end of a photo Save; was 9d996c1b2c08… */   // re-based by small1 (P177) after its diff: the head of OnCreate (pins-small1 t1), nothing else; re-based (revfix10, P170) after a look at the diff: the end of Save for a backup in OnActivityResult + endBackupSave + documentSize; was 05c5074b518c…   /* re-based by revfix12 (P172) after `git diff 03c70198`: tryNavigateToChat asks for the app lock */
export const SIG_ON = 'internal static void onIntent(global::Android.Content.Intent? intent)';
export const SIG_EMIT = 'internal static bool emit(string tag, bool gc, long wv, long up, long jheapkb)';
export const EMIT_BODY = '{ string? t = tag == "tick" ? "tick" : tagOf(tag); bool collect = t != null && t != "tick" && gc && gcGate(ref lastGcMs, Environment.TickCount64); if (collect) { GC.Collect(); GC.WaitForPendingFinalizers(); GC.Collect(); } if (t != null) P1Perf.line(body(t, up, wv, jheapkb, GC.GetGCMemoryInfo())); return collect; }';
export const QUIET_LINE = 'private static void quiet(Action a) => read(() => { a(); return 0; });';
export const READ_LINE = 'private static long read(Func<long> f) { try { return f(); } catch (Exception) { return -1; } }';
export const POST_LINE = 'private static void post(string tag, bool gc, long wv) => quiet(() => System.Threading.Tasks.Task.Run(() => quiet(() => emit(tag, gc, wv, read(upSec), read(javaHeapKb)))));';
export const TAGOF_LINE = 'internal static string? tagOf(string? s) => Array.Find(Tags, t => string.Equals(t, s, StringComparison.Ordinal));';
export const TAGS_LINE = 'private static readonly string[] Tags = { "s0", "s1", "s2", "s3", "s4", "s5" };';
export const TESTS = ['accepts_the_six_tags_as_the_list_literal', 'refuses_every_other_text', 'gate_first_passes_then_five_seconds',
  'gate_first_call_passes_at_any_clock_value', 'gate_refuses_a_clock_that_goes_back', 'gate_lets_one_of_many_threads_pass',
  'body_has_the_eleven_tokens_in_order', 'body_writes_minus_one_for_a_value_not_read', 'body_uses_invariant_digits_under_another_culture',
  'emit_logs_exactly_one_line', 'emit_of_a_refused_tag_logs_nothing', 'emit_tick_never_collects', 'emit_forced_collection_runs_once_per_five_seconds'];

export const norm = (t) => t.replace(/\s+/g, ' ').trim();
export const sha = (t) => createHash('sha256').update(t, 'utf8').digest('hex');
/** the brace-matched block from the first `{` at or after `from` (strings and char literals skipped): { o, end, text } */
export const blockAt = (t, from) => {
  const o = t.indexOf('{', from);
  if (o < 0) return { o: -1, end: -1, text: '' };
  let d = 0;
  for (let k = o; k < t.length; k++) {
    const c = t[k];
    if (c === '"') { const verb = t[k - 1] === '@'; k++; while (k < t.length && !(t[k] === '"' && !(verb && t[k + 1] === '"'))) { if (!verb && t[k] === '\\') k++; else if (verb && t[k] === '"') k++; k++; } continue; }
    if (c === '\'') { const m = /^'(?:\\.[^']*|[^'\\\n])'/.exec(t.slice(k, k + 12)); if (m) { k += m[0].length - 1; continue; } }
    if (c === '{') d++; else if (c === '}' && --d === 0) return { o, end: k + 1, text: t.slice(o, k + 1) };
  }
  return { o, end: -1, text: '' };
};
const DIRECTIVE = /^[^\S\n]*#[^\S\n]*([a-z]+)\b(.*)$/gm;
/** the open #if conditions at `pos` (an #else / #elif replaces the top) */
export const regionsAt = (src, pos) => {
  const st = [];
  for (const m of src.slice(0, pos).matchAll(DIRECTIVE)) {
    if (m[1] === 'if') st.push(m[2].trim());
    else if (m[1] === 'endif') st.pop();
    else if (m[1] === 'else' || m[1] === 'elif') { st.pop(); st.push('#' + m[1] + ' ' + m[2].trim()); }
  }
  return st;
};

export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, existsSync, join } = h;
  const raw = (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n') : '');
  const count = (t, s) => (typeof s === 'string' ? t.split(s).length - 1 : (t.match(s) || []).length);
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const MPraw = raw(MP_F), MP = stripCode(MPraw);

  /* ── a1 · the fence ── */
  {
    const dirs = [...MP.matchAll(DIRECTIVE)].map((m) => ({ at: m.index, text: m[0].trim() }));
    const andIf = dirs.find((d) => d.text === '#if ANDROID');
    const andEnd = andIf ? dirs[dirs.indexOf(andIf) + 1] : null;
    const pure = andIf && andEnd ? MP.slice(0, andIf.at) + MP.slice(andEnd.at) : MP;
    const andHalf = andIf && andEnd ? MP.slice(andIf.at, andEnd.at) : '';
    const lines = MP.split('\n');
    const lastCode = [...lines].reverse().find((l) => l.trim().length > 0) || '';
    const ANDROID_MEMBERS = [SIG_ON, 'private static void post(', 'private static void quiet(', 'private static long read(', 'private static long webViews(',
      'private static long count(', 'private static long upSec(', 'private static long javaHeapKb(', 'private static int ticking', 'private static System.Threading.Timer? tickTimer'];
    const oddEnds = [...(existsSync(join(root, MP_F)) ? readFileSync(join(root, MP_F), 'utf8') : '').matchAll(/[\u0085\u2028\u2029\u000B\u000C]|\r(?!\n)/g)].length;
    const a1 = {
      exists: MP.length > 500,
      leadingComments: dirs.length > 0 && MP.slice(0, dirs[0].at).trim() === '',
      directives: JSON.stringify(dirs.map((d) => d.text)) === JSON.stringify(['#if SPIXI_DEV_COEXIST', '#if ANDROID', '#endif', '#endif']),
      closesLast: dirs.length === 4 && lastCode.trim() === '#endif' && MP.slice(dirs[3].at).trim() === '#endif',
      androidMembers: ANDROID_MEMBERS.every((s) => count(MP, s) === 1 && count(andHalf, s) === 1),
      pureHalf: pure.length > 0 && !/\bAndroid\b|\bJava\b|\bMaui\b|MainThread|MainActivity|\bTask\b|\bTimer\b|\bSpixi\./.test(pure),
      plainLineEnds: oddEnds === 0,
    };
    ok(F(a1).length === 0,
      '★ memtour a1 fence (R5): MemProbe.cs is ONE `#if SPIXI_DEV_COEXIST` … `#endif` around everything but its leading comment, with ONE nested `#if ANDROID` … `#endif` holding the whole Android half and no other directive (no #else / #elif / #define) — failing: ' + JSON.stringify(F(a1)) + ' ' + JSON.stringify(dirs.map((d) => d.text)));
  }

  /* ── a2 · the one call line in MainActivity ── */
  {
    const MAraw = raw(MA_F);
    const MA = stripCode(MAraw);
    const at = MAraw.indexOf(CALL_LINE);
    const ni = MA.indexOf('protected override void OnNewIntent(Intent? intent)');
    const nb = ni >= 0 ? blockAt(MA, ni) : { o: -1, end: -1, text: '' };
    const callStripped = MA.indexOf('SPIXI.MemProbe.onIntent(intent);');
    const a2 = {
      oneLine: count(MAraw, CALL_LINE) === 1 && count(MAraw, 'MemProbe') === 1,
      base: at >= 0 && sha(MAraw.slice(0, at) + MAraw.slice(at + CALL_LINE.length)) === BASE,
      after: at >= PREV_LINE.length && MAraw.slice(at - PREV_LINE.length, at) === PREV_LINE && MAraw.startsWith('#endif\n', at + CALL_LINE.length),
      inOnNewIntent: callStripped > nb.o && callStripped < nb.end && count(nb.text, 'SPIXI.MemProbe.onIntent(intent);') === 1,
      region: callStripped >= 0 && JSON.stringify(regionsAt(MA, callStripped)) === '["SPIXI_DEV_COEXIST"]',
    };
    ok(F(a2).length === 0,
      '★ memtour a2 call: MainActivity.cs is the base e3d69266 (SHA-256 ' + BASE.slice(0, 12) + '… of the file with the line removed) plus EXACTLY one line, `SPIXI.MemProbe.onIntent(intent);` + its comment, right after OnNewIntent\'s `readPerfB1Extra(intent);` and before that group\'s `#endif` (region stack exactly SPIXI_DEV_COEXIST); OnCreate and every other line unchanged — failing: ' + JSON.stringify(F(a2)));
  }

  /* ── a3 · the handler ── */
  {
    const on = MP.indexOf(SIG_ON);
    const ob = on >= 0 ? blockAt(MP, on + SIG_ON.length) : { text: '' };
    const B = ob.text, nB = norm(B);
    const tb = /^\{\s*try\s*\{/.exec(B) ? blockAt(B, B.indexOf('try') + 3) : { end: -1, text: '' };
    const em = MP.indexOf(SIG_EMIT);
    const eb = em >= 0 ? blockAt(MP, em + SIG_EMIT.length) : { o: -1, end: -1, text: '' };
    const inEmit = (s) => { const all = [...MP.matchAll(new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'))]; return all.length > 0 && all.every((m) => m.index > eb.o && m.index < eb.end); };
    const iHist = B.indexOf('LaunchedFromHistory'), iTag = B.indexOf('tagOf(intent.GetStringExtra("memtag"))'), iNull = B.indexOf('if (tag == null) return;'), iGc = B.indexOf('GetStringExtra("gc")');
    const DENY = /\bFile\b|\bDirectory\b|System\.IO|Stream|\bPath\.|Http|Socket|WebClient|\bUri\b|ToUri|Preferences|SecureStorage|Clipboard|Navigation|PushAsync|PopAsync|StartActivity|\bFinish\(|Recreate|new\s+(global::)?(Android\.Content\.)?Intent\b|PutExtra|SetIntent|SendBroadcast|\bConsole\b|\bDebug\.|\bTrace\.|Android\.Util|\bLog\.|KillProcess|\bExit\(|startingScreen|sendUiCommand|Evaluate|Reflection|GetType\(|Activator|\bunsafe\b|DllImport|Marshal\./;
    const a3 = {
      found: B.length > 100 && count(MP, SIG_ON) === 1,
      shape: tb.end > 0 && norm(B.slice(tb.end)) === 'catch (Exception) { } }' && count(B, /\btry\b/g) === 1 && count(B, /\bcatch\b/g) === 1
        && count(MP, 'LaunchedFromHistory') === 1 && iHist >= 0 && iHist < iTag
        && /string\? tag = intent == null \|\| \(intent\.Flags & global::Android\.Content\.ActivityFlags\.LaunchedFromHistory\) != 0 \? null : tagOf\(intent\.GetStringExtra\("memtag"\)\);/.test(nB),
      twoExtras: count(MP, 'GetStringExtra(') === 2 && count(B, 'GetStringExtra("memtag")') === 1 && count(B, 'GetStringExtra("gc")') === 1
        && !/\bExtras\b|Get\w*Extra\b|GetBundleExtra|GetParcelable|GetSerializable|GetCharSequence|GetStringArray|GetIntExtra|GetBooleanExtra|\.Data\b|DataString|\.Clip|HasExtra/.test(MP.replace(/GetStringExtra\(/g, '')),
      gcRead: iNull > iTag && iGc > iNull && count(nB, 'post(tag, intent!.GetStringExtra("gc") == "1", read(webViews));') === 1,
      tick: count(MP, 'new System.Threading.Timer(') === 1 && count(MP, /\bTimer\b/g) === 2
        && /if \(System\.Threading\.Interlocked\.Exchange\(ref ticking, 1\) == 0\) tickTimer = new System\.Threading\.Timer\(_ => quiet\(\(\) => Microsoft\.Maui\.ApplicationModel\.MainThread\.BeginInvokeOnMainThread\(\(\) => post\("tick", false, read\(webViews\)\)\)\), null, 60000, 60000\);/.test(nB)
        && count(MP, 'ticking') === 2 && count(MP, /\bpost\(/g) === 3,
      taskRun: count(MP, /\bTask\.Run\(/g) === 1 && count(norm(MP), POST_LINE) === 1 && count(MP, /\bemit\(/g) === 2,
      quietRead: count(norm(MP), QUIET_LINE) === 1 && count(norm(MP), READ_LINE) === 1 && count(MP, /\bvoid quiet\(/g) === 1 && count(MP, /\blong read\(/g) === 1,
      emitBody: norm(eb.text) === EMIT_BODY && count(norm(MP), TAGOF_LINE) === 1 && count(norm(MP), TAGS_LINE) === 1,
      gcOnlyInEmit: count(MP, 'GC.Collect(') === 2 && count(MP, 'GC.WaitForPendingFinalizers(') === 1 && inEmit('GC.Collect(') && inEmit('GC.WaitForPendingFinalizers(')
        && !/GC\.(AddMemoryPressure|TryStartNoGCRegion|Collect\s*\()/.test(MP.replace(/GC\.Collect\(\);/g, '')),
      oneLogCall: !/\bLogging\b/.test(MP) && count(MP, /\bP1Perf\./g) === 1 && inEmit('P1Perf.line('),
      noSink: !DENY.test(MP),
      noFormat: !/\$"|\$@"|@\$"|string\.Format|String\.Format|\.Concat\(|StringBuilder|string\.Join/.test(MP),
      catches: count(MP, /\bcatch\b/g) === 2 && count(nB, 'catch (Exception) { }') === 1 && count(norm(MP), 'catch (Exception) { return -1; }') === 1,
    };
    ok(F(a3).length === 0,
      '★ memtour a3 handler (the exported activity): onIntent is ONE try / empty catch; an intent from Recents is ignored before any read; only `memtag` (through tagOf, the fixed list) and, after an accepted tag, `gc` == "1" are read; the tick timer is made once (Interlocked) and posts `tick` with no collection; Task.Run once, around emit; quiet and read held whole (every callback inside the catch of read); emit (held whole) maps the tag to the list literal, gates the three-call collection and makes the one P1Perf.line call; no Logging, file, network, Preferences, navigation or format word — failing: ' + JSON.stringify(F(a3)));
  }

  /* ── a4 · a store build: MemProbe named only in its own file and in the one dev line ── */
  {
    const csFiles = [];
    const walk = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'bin' && e.name !== 'obj') walk(p); } else if (e.name.endsWith('.cs')) csFiles.push(p); } };
    walk('Spixi');
    const names = {};
    for (const f of csFiles) { const c = count(stripCode(raw(f)), /\bMemProbe\b/g); if (c) names[f] = c; }
    const MA = stripCode(raw(MA_F));
    const call = MA.indexOf('SPIXI.MemProbe.onIntent(intent);');
    const a4 = {
      names: JSON.stringify(Object.keys(names).sort()) === JSON.stringify([MA_F, MP_F].sort()) && names[MA_F] === 1,
      declared: count(MP, 'internal static class MemProbe') === 1 && count(MP, /\bclass\b/g) === 1 && names[MP_F] === 1,
      callDevOnly: call >= 0 && JSON.stringify(regionsAt(MA, call)) === '["SPIXI_DEV_COEXIST"]',
    };
    ok(F(a4).length === 0,
      '★ memtour a4 store build (R5): Spixi/** names MemProbe only in MemProbe.cs (its one declaration) and once in MainActivity.cs, inside OnNewIntent\'s dev group — a build without SPIXI_DEV_COEXIST compiles neither — failing: ' + JSON.stringify(F(a4)) + ' ' + JSON.stringify(names));
  }

  /* ── a5 · the harness ── */
  {
    const CSH = stripXmlComments(raw(CSH_F));
    const T = stripCode(raw(TEST_F));
    const missing = TESTS.filter((m) => !new RegExp('\\[TestMethod\\]\\s*public void ' + m + '\\(\\)').test(T));
    const a5 = {
      compiles: count(CSH, '<Compile Include="../../Spixi/Utils/MemProbe.cs" />') === 1 && count(CSH, 'MemProbe') === 1
        && /<DefineConstants>\$\(DefineConstants\);SPIXI_DEV_COEXIST<\/DefineConstants>/.test(CSH) && !/\bANDROID\b/.test(CSH),
      testClass: /\[TestClass\]\s*public class MemProbeTests\b/.test(T),
      tests: missing.length === 0 && count(T, /\[TestMethod\]/g) === TESTS.length,
    };
    ok(F(a5).length === 0,
      '★ memtour a5 harness: csh.csproj compiles MemProbe.cs with SPIXI_DEV_COEXIST and without ANDROID, and MemProbeTests holds its ' + TESTS.length + ' tests (the tag list and refusals, the 5 s gate, the I1 body, emit) — failing: ' + JSON.stringify(F(a5)) + (missing.length ? ' missing: ' + missing.join(',') : ''));
  }
}

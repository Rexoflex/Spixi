/* ==== memlean L1 · A — MemCollect (MemoryFlags.MemCollect, P129): one full collection off the UI thread on the way to the
 * background (about 3 s after OnPause, or in the trim hook after its drops; once per entry). The gate and the trim levels run in
 * the C# harness (scripts/csh/MemCollectTests.cs over the REAL Spixi/Utils/MemCollectRules.cs); this module holds the MAUI-bound
 * files: Spixi/Utils/BackgroundMemory.cs, Spixi/MauiProgram.cs, Spixi/Platforms/Android/MainApplication.cs.
 * SOURCE PIN (#1735) — LIMITS: the three files are UNCOMPILED here (Android by nobody before Damir's build; BackgroundMemory.cs is
 * `#if ANDROID` whole, so CI's Windows compile does not see it either). The keys hold the comment-stripped TEXT with whitespace
 * collapsed, not bindings: a shadow type named BackgroundMemory / MemoryFlags / MemCollectRules, a `using` alias, a `#define`, a csproj
 * `Compile Remove` or reflection is not seen (the diff review and the build hold those). A call written another way (a method
 * group, a delegate, a helper) is not counted as a call. Whether Android delivers OnPause / OnResume / OnTrimMemory in the order
 * read here, whether a collection on the thread pool really lowers the heap, and how long it takes are the phone's: the walk proves
 * them (the dev line `[P1] memgc why=<timer|trim> ms=<n> entry=<n>`).
 *   a1 calls       — MauiProgram: the android.OnPause lambda is its old statements and then `SPIXI.BackgroundMemory.onPause();` as the
 *                    LAST; the android.OnResume lambda is `SPIXI.BackgroundMemory.onResume();` as the FIRST and then its old statements
 *                    (the freezer can run a timer's continuation before the rest of OnResume); each call is the only one in Spixi/**.cs; BackgroundMemory.cs is wholly inside one `#if ANDROID … #endif`.
 *   a2 trim call   — MainApplication.OnTrimMemory is exactly the TrimHook body (the pins-imgurl d-life shape: base first, the switch,
 *                    `if (!on) return;`, the one lifeTrim call) and then `SPIXI.BackgroundMemory.afterTrim((int)level);`; the only afterTrim
 *                    call in Spixi/**.cs; `lifeTrim(` twice in the tree (the call and the declaration).
 *   a3 OFF = old   — BackgroundMemory.onPause STARTS with `if (!MemoryFlags.MemCollect) return;` (no gate call, no Task before it);
 *                    afterTrim's first statement is the CacheTrim step (`SpixiContentPage.cacheTrim(level)`, its own switch) and its
 *                    collection sits inside `if (MemCollectRules.trimMayCollect(MemoryFlags.MemCollect, level))`; onResume starts
 *                    no Task, no collection, no timer (it resets the gate and cancels a wait that, OFF, never started).
 *   a4 off the UI  — the collection (`collect(`) is called only inside the thread-pool continuation of the wait
 *                    (`ContinueWith(…, OnlyOnRanToCompletion, TaskScheduler.Default)`) and inside `Task.Run(…)`; BackgroundMemory.cs names
 *                    no MainThread, Dispatcher, RunOnUiThread, SynchronizationContext or `.Post(`; `GC.Collect(` twice and
 *                    `GC.WaitForPendingFinalizers(` once, all inside collect, after the gate's `take`.
 *   a5 no store log — outside `#if SPIXI_DEV_COEXIST … #endif`, BackgroundMemory.cs has no `Logging.`, `P1Perf.`, `Console.`, `Debug.` or
 *                    `Trace.`; inside, the one log call is exactly
 *                    `P1Perf.line("memgc why=" + (timer ? "timer" : "trim") + " ms=" + P1Perf.msSince(t0) + " entry=" + entry);`
 *                    (fixed words and two integers; `timer` is a bool).
 *   a6 apart       — BackgroundMemory.cs and MemCollectRules.cs do not name the developer door's class (`MemProbe`, raw text, comments
 *                    included); MemProbe.cs names neither `BackgroundMemory` nor `MemCollect`.
 *   a7 harness     — csh.csproj compiles the REAL MemCollectRules.cs; the file has no `using`, no `#if` and names no MAUI,
 *                    Android or Core type; MemCollectTests.cs holds ≥ 6 tests.
 *   a8 no call     — collect's FIRST statement is `if (VoIP.VoIPManager.isInitiated()) return;`, right before the gate's `take`: during
 *                    a call nothing is collected and the entry is not taken (a later trim of it may still collect); a throw of the
 *                    check lands in collect's catch (no collection). LIMIT: the call state is read once, a call that starts during the
 *                    collection is not waited for.
 * DELIBERATE BREAKS (#802; each ONE mutation in a full copy, `node scripts/run-pins.mjs --root <copy> pins-memlean/a-collect`;
 * each gives `RESULT pass=7 fail=1` with only its own row red):
 *   a1 MauiProgram: `SPIXI.BackgroundMemory.onPause();` moved above `Node.pause();` (and a second: the onResume line moved to
 *      the end of the OnResume lambda)
 *   a2 MainApplication: `SPIXI.BackgroundMemory.afterTrim((int)level);` moved above the `try { … lifeTrim … }` line (still after the switch)
 *   a3 BackgroundMemory.onPause: `if (!MemoryFlags.MemCollect) return;` → `if (!MemoryFlags.MemCollect) ;`
 *      (and a second: afterTrim `trimMayCollect(MemoryFlags.MemCollect, level)` → `trimMayCollect(true, level)`)
 *   a4 BackgroundMemory.onPause: `TaskScheduler.Default` → `TaskScheduler.FromCurrentSynchronizationContext()`
 *   a5 BackgroundMemory.collect: the `#if SPIXI_DEV_COEXIST` / `#endif` around the P1Perf.line call deleted
 *   a6 BackgroundMemory.cs head comment: `The developer build's memory door` → `MemProbe`
 *   a7 csh.csproj: the MemCollectRules.cs `Compile Include` line deleted
 *   a8 BackgroundMemory.collect: the `isInitiated()` line moved below the `gate.take` line (and a second: the line deleted) */

const MAUI_F = 'Spixi/MauiProgram.cs';
const MAIN_F = 'Spixi/Platforms/Android/MainApplication.cs';
const LEAN_F = 'Spixi/Utils/BackgroundMemory.cs';
const RULES_F = 'Spixi/Utils/MemCollectRules.cs';
const PROBE_F = 'Spixi/Utils/MemProbe.cs';

const norm = (t) => t.replace(/\s+/g, ' ').trim();
const blockAt = (t, from) => {
  const o = t.indexOf('{', from);
  if (o < 0) return '';
  let d = 0;
  for (let k = o; k < t.length; k++) {
    const c = t[k];
    if (c === '"') { k++; while (k < t.length && t[k] !== '"') { if (t[k] === '\\') k++; k++; } continue; }
    if (c === '{') d++; else if (c === '}' && --d === 0) return t.slice(o, k + 1);
  }
  return '';
};
const bodyOf = (t, sig) => (t.split(sig).length - 1 !== 1 ? '' : blockAt(t, t.indexOf(sig) + sig.length));

export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, existsSync, join } = h;
  const raw = (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8').replace(/^﻿/, '') : '');
  const rd = (f) => stripCode(raw(f));
  const count = (t, s) => t.split(s).length - 1;
  const csFiles = [];
  const walk = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'bin' && e.name !== 'obj') walk(p); } else if (e.name.endsWith('.cs')) csFiles.push(p); } };
  walk('Spixi');
  const all = csFiles.map((f) => [f, rd(f)]);
  const across = (s) => all.reduce((n, [, t]) => n + count(t, s), 0);

  const lean = rd(LEAN_F);
  const L = norm(lean);
  const devOf = (t) => [...t.matchAll(/#if SPIXI_DEV_COEXIST([\s\S]*?)#endif/g)].map((m) => m[1]).join('\n');
  const outOf = (t) => t.replace(/#if SPIXI_DEV_COEXIST[\s\S]*?#endif/g, '');

  /* a1 — the two lifecycle calls (onPause the last statement of its lambda, onResume the first), and nowhere else */
  const maui = rd(MAUI_F);
  /* re-based: the network pause switch's guarded lines (one in OnResume right after onResume(), one in OnPause right before onPause()) (the OnPause one also guarded by `&& !SPIXI.NetPauseAndroid.visible(activity)`) are taken out before the
     comparison; the rule is unchanged (the old statements in order, the memory call first / last) and the place of those lines is held by the source pin of the network pause hooks */
  /* CodeQL js/incomplete-multi-character-sanitization (pull request 42): the strip repeats until nothing changes (the shape of
     scripts/lib/strip-xml-comments.mjs, DECISIONS 2307). On the repo's files one pass already removes both lines, so the text and the
     rule are the same. */
  const ours = (t) => {
    let s = t;
    let prev;
    do {
      prev = s;
      s = s.replace(/if \(SPIXI\.NetPauseFlags\.Pause(?: && !SPIXI\.NetPauseAndroid\.visible\(activity\))?\) SPIXI\.NetPauseAndroid\.Driver\.(?:onResume\(\)|onBackground\("screen"\));/g, '');
    } while (s !== prev);
    return norm(s);
  };
  const pause = ours(blockAt(maui, maui.indexOf('android.OnPause((activity) =>')));
  const resume = ours(blockAt(maui, maui.indexOf('android.OnResume((activity) =>')));
  const PAUSE = '{ Logging.info("Android OnPause - app going to background"); App.isInForeground = false; SPIXI.CoreMessageWriter.writeArrivalsNow(); IxianHandler.localStorage?.flush(); Node.pause(); SPIXI.BackgroundMemory.onPause(); }';
  const RESUME = '{ SPIXI.BackgroundMemory.onResume(); Logging.info("Android OnResume - ensuring Node is running"); App.isInForeground = true; Node.resume(); _shutdownCts?.Cancel(); App.EnsureNodeRunning(); NetworkClientManager.wakeReconnectLoop(); StreamClientManager.wakeReconnectLoop(); PresenceList.forceSendKeepAlive = true; }';
  const androidOnly = L.startsWith('#if ANDROID ') && L.endsWith(' #endif') && count(L, '#if ANDROID') === 1 && count(maui, 'android.OnPause(') === 1 && count(maui, 'android.OnResume(') === 1;
  ok(pause === PAUSE && resume === RESUME && across('BackgroundMemory.onPause(') === 1 && across('BackgroundMemory.onResume(') === 1 && androidOnly,
    'memlean a1: MauiProgram calls BackgroundMemory.onPause() as the LAST statement of the android.OnPause lambda and onResume() as the FIRST of android.OnResume (the old statements unchanged, in order), once each in Spixi/**.cs; BackgroundMemory.cs is Android only'
    + (pause !== PAUSE ? ' — OnPause: ' + pause : '') + (resume !== RESUME ? ' — OnResume: ' + resume : ''));

  /* a2 — the trim call after the TrimHook drop, inside the TrimHook-ON path */
  const trim = norm(bodyOf(rd(MAIN_F), 'public override void OnTrimMemory([GeneratedEnum] Android.Content.TrimMemory level)'));
  const TRIM = '{ base.OnTrimMemory(level); bool on = SPIXI.ImgurlFlags.TrimHook; if (!on) return; try { SPIXI.SpixiContentPage.lifeTrim((int)level, on); } catch (Exception) { } SPIXI.BackgroundMemory.afterTrim((int)level); }';
  ok(trim === TRIM && across('BackgroundMemory.afterTrim(') === 1 && across('lifeTrim(') === 2,
    'memlean a2: OnTrimMemory = base, the TrimHook switch, `if (!on) return;`, the lifeTrim drop, THEN BackgroundMemory.afterTrim((int)level) — the one afterTrim call; the d-life shape holds' + (trim !== TRIM ? ' — ' + trim : ''));

  /* a3 — OFF = the old path */
  const onPause = norm(bodyOf(lean, 'internal static void onPause()'));
  const onResume = norm(bodyOf(lean, 'internal static void onResume()'));
  const afterTrim = norm(bodyOf(lean, 'internal static void afterTrim(int level)'));
  const GUARDED = 'if (MemCollectRules.trimMayCollect(MemoryFlags.MemCollect, level)) Task.Run(() => collect(gate.current, false));';
  ok(onPause.startsWith('{ if (!MemoryFlags.MemCollect) return; ')
    && afterTrim === '{ try { SpixiContentPage.cacheTrim(level); } catch (Exception) { } try { ' + GUARDED + ' } catch (Exception) { } }'
    && onResume !== '' && !/Task|collect\(|GC\.|Delay|Timer|new /.test(onResume),
    'memlean a3: switch OFF = the old path — onPause returns on its FIRST statement (no gate call, no timer), afterTrim collects only behind trimMayCollect(MemoryFlags.MemCollect, level) (CacheTrim first, its own switch), onResume starts nothing');

  /* a4 — the collection runs off the UI thread */
  const collectBody = norm(bodyOf(lean, 'private static void collect(long entry, bool timer)'));
  const calls = [...L.matchAll(/\bcollect\(/g)].length;   // the declaration + the call sites
  const takeAt = collectBody.indexOf('if (!gate.take(entry)) return;');
  ok(collectBody !== '' && calls === 3
    && /Task\.Delay\(MemCollectRules\.WaitMs, cts\.Token\)\.ContinueWith\(_ => collect\(e, true\), CancellationToken\.None, TaskContinuationOptions\.OnlyOnRanToCompletion, TaskScheduler\.Default\);/.test(onPause)
    && /Task\.Run\(\(\) => collect\(gate\.current, false\)\);/.test(afterTrim)
    && !/MainThread|Dispatcher|RunOnUiThread|SynchronizationContext|\.Post\(/.test(L)
    && count(L, 'GC.Collect(') === 2 && count(L, 'GC.WaitForPendingFinalizers(') === 1
    && count(collectBody, 'GC.Collect(') === 2 && count(collectBody, 'GC.WaitForPendingFinalizers(') === 1
    && takeAt >= 0 && takeAt < collectBody.indexOf('GC.Collect('),
    'memlean a4: the collection runs only on the thread pool (the wait\'s continuation on TaskScheduler.Default, or Task.Run), after the gate\'s take; BackgroundMemory.cs never touches the UI thread');

  /* a5 — no store log line */
  const LINE = 'P1Perf.line("memgc why=" + (timer ? "timer" : "trim") + " ms=" + P1Perf.msSince(t0) + " entry=" + entry);';
  const dev = norm(devOf(lean)), out = outOf(lean);
  ok(!/Logging\.|P1Perf\.|Console\.|Debug\.|Trace\./.test(out) && count(dev, 'P1Perf.line(') === 1 && dev.includes(LINE) && !/Logging\./.test(dev),
    'memlean a5: every log call of BackgroundMemory.cs is inside #if SPIXI_DEV_COEXIST — the one `[P1] memgc why= ms= entry=` line, fixed words and integers; nothing in a store build');

  /* a6 — the developer door stays apart */
  ok(raw(LEAN_F) !== '' && !raw(LEAN_F).includes('MemProbe') && !raw(RULES_F).includes('MemProbe')
    && raw(PROBE_F) !== '' && !/BackgroundMemory|MemCollect/.test(raw(PROBE_F)),
    'memlean a6: BackgroundMemory.cs / MemCollectRules.cs do not name the developer door (MemProbe), and MemProbe.cs names neither BackgroundMemory nor MemCollect');

  /* a7 — the harness runs the real rule */
  const rules = raw(RULES_F);
  const tests = count(raw('scripts/csh/MemCollectTests.cs'), '[TestMethod]');
  ok(raw('scripts/csh/csh.csproj').includes('<Compile Include="../../Spixi/Utils/MemCollectRules.cs" />') && tests >= 6
    && rules !== '' && !/\busing\b|#if|Microsoft\.|Android|IXICore|Maui/.test(stripCode(rules)),
    'memlean a7: csh compiles the REAL MemCollectRules.cs (pure: no using, no #if, no MAUI / Android / Core name); MemCollectTests.cs holds ' + tests + ' tests (≥ 6)');

  /* a8 — no forced collection during a call: the check stands before the gate's take, so the entry stays untaken */
  ok(collectBody.startsWith('{ try { if (VoIP.VoIPManager.isInitiated()) return; if (!gate.take(entry)) return; ') && count(L, 'isInitiated(') === 1,
    'memlean a8: collect returns during a VoIP call BEFORE the gate\'s take (no collection, the entry not taken; a throw of the check = no collection)');
}

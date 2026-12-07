/* ==== The unobserved task exception handler — the C# text (SOURCE TEXT; comment-stripped C#, brace-matched bodies).
 * The rule runs in the C# harness (scripts/csh/UnobservedLogTests.cs: OFF = error then flush per call; ON = no flush, one full
 * entry per 10 s window, one count line after it; the switch UnobservedFlags). This module pins what the harness cannot reach:
 *   c1 the handler — the body of App.TaskSchedulerOnUnobservedTaskException is exactly
 *                    `{ try { UnobservedLogRules.Shared.handle(UnobservedFlags.RateLimit, Environment.TickCount64,
 *                    () => unobservedTaskExceptionEventArgs.Exception.ToString(), s => Logging.error(s), Logging.flush); }
 *                    catch { } }` (white space collapsed); it holds no `Logging.flush(` CALL (the method group is passed,
 *                    and only the OFF branch of the rule calls it); ONE subscription, after `SpixiFlags.init();`.
 *   c2 the crash   — App.CurrentDomainOnUnhandledException still logs the exception and then calls `Logging.flush();`.
 *   c3 the size    — Spixi/App.xaml.cs has at most 1,878 lines (the size rule R6: a file over 1,500 lines must not grow).
 *   c4 the rule    — Spixi/Utils/UnobservedLogRules.cs names no MAUI and no Core type (no `Microsoft.Maui`, `IXICore`,
 *                    `Logging.`, `Preferences.`) and starts nothing: no `Timer`, `Thread`, `ThreadPool`, `Task.Run`,
 *                    `Task.Delay`, `async`, `await`; the harness compiles it (csh.csproj) and UnobservedLogTests exists.
 *   c5 the read    — SpixiFlags.cs: `UnobservedFlags.read();` stands ONCE in the file, inside `init()`, outside every `#if`;
 *                    `public static class UnobservedFlags` stands once.
 *   c6 the key     — over every C# file of Spixi/: the literal "flagUnobservedRateLimit" stands once (the const in
 *                    SpixiFlags.cs); `RateLimitKey` is named only in SpixiFlags.cs (the const and ONE read
 *                    `Preferences.Default.Get(RateLimitKey, 1)`, inside the UnobservedFlags block) and in SwitchRowRules.cs (ONE pair,
 *                    `("unobservedlimit", UnobservedFlags.RateLimitKey)`); no C# file writes it by name (no `Set(` / `Remove(` with
 *                    it). The Developer row writes it through DevPage's generic `Preferences.Default.Set(rowKey, value)`
 *                    (pins-mediagate2/b-cs c3 holds that branch).
 * LIMITS: source text. It reads the exact text of the two handlers and the place of one call, not what the compiled app does:
 *   App.xaml.cs is compiled only by the real build (⚠ UNCOMPILED here); that `Environment.TickCount64` is monotonic and that
 *   `Logging.flush` waits for the disk are facts of .NET and Ixian-Core, not checked here; a write of the key through a
 *   string built at run time (not the literal, not the const's name) is not seen by c6; a timer or thread reached through
 *   another type's member called from the rule file is not seen by c4 (the file calls only its three delegates).
 * Deliberate breaks (#802): scripts/pins-idlefix/breaks-b.mjs. */
export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, existsSync, join } = h;
  const raw = (f) => readFileSync(join(root, f), 'utf8');
  const rd = (f) => stripCode(raw(f));
  const body = (t, sig, from = 0) => {
    const i = t.indexOf(sig, from); if (i < 0) return '';
    const o = t.indexOf('{', i + sig.length - 1); if (o < 0) return '';
    let d = 0;
    for (let k = o; k < t.length; k++) {
      const c = t[k];
      if (c === '"' || c === "'") { k++; while (k < t.length && t[k] !== c) { if (t[k] === '\\') k++; k++; } continue; }
      if (c === '{') d++; else if (c === '}' && --d === 0) return t.slice(o, k + 1);
    }
    return '';
  };
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const count = (t, s) => (typeof s === 'string' ? t.split(s).length - 1 : (t.match(s) || []).length);
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const T = '★ idlefix-b';

  /* c1 the handler */
  const APP = 'Spixi/App.xaml.cs';
  const A = rd(APP);
  const H_SIG = 'private static void TaskSchedulerOnUnobservedTaskException(object sender, UnobservedTaskExceptionEventArgs unobservedTaskExceptionEventArgs)';
  const hb = body(A, H_SIG);
  const WANT = '{ try { UnobservedLogRules.Shared.handle(UnobservedFlags.RateLimit, Environment.TickCount64, () => unobservedTaskExceptionEventArgs.Exception.ToString(), s => Logging.error(s), Logging.flush); } catch { } }';
  const SUB = 'TaskScheduler.UnobservedTaskException += TaskSchedulerOnUnobservedTaskException;';
  const c1 = {
    one: count(A, H_SIG) === 1 && hb.length > 0,
    exact: norm(hb) === WANT,
    noFlushCall: !/Logging\s*\.\s*flush\s*\(/.test(hb),
    subscribedAfterInit: count(A, SUB) === 1 && count(A, 'SpixiFlags.init();') === 1 && A.indexOf('SpixiFlags.init();') < A.indexOf(SUB),
  };
  ok(F(c1).length === 0, T + ' c1 the unobserved task exception handler is ONE call of UnobservedLogRules.Shared.handle(UnobservedFlags.RateLimit, Environment.TickCount64, …, Logging.flush) inside the old try / catch, with no Logging.flush( call; subscribed once, after SpixiFlags.init() — failing: ' + JSON.stringify(F(c1)) + ' got ' + JSON.stringify(norm(hb)).slice(0, 300));

  /* c2 the crash handler keeps its flush */
  const cb = norm(body(A, 'private static void CurrentDomainOnUnhandledException(object sender, UnhandledExceptionEventArgs unhandledExceptionEventArgs)'));
  const c2 = {
    flush: count(cb, 'Logging.flush();') === 1,
    order: cb.indexOf('Logging.error(e.ToString());') > 0 && cb.indexOf('Logging.error(e.ToString());') < cb.indexOf('Logging.flush();'),
  };
  ok(F(c2).length === 0, T + ' c2 CurrentDomainOnUnhandledException still logs the exception and then calls Logging.flush() — failing: ' + JSON.stringify(F(c2)));

  /* c3 the size */
  const at = raw(APP);
  const lines = at.endsWith('\n') ? at.split('\n').length - 1 : at.split('\n').length;
  const c3 = { size: lines > 1000 && lines <= 1878 };
  ok(F(c3).length === 0, T + ' c3 Spixi/App.xaml.cs has at most 1,878 lines (R6: over 1,500 it must not grow; ' + lines + ') — failing: ' + JSON.stringify(F(c3)));

  /* c4 the rule file */
  const RF = 'Spixi/Utils/UnobservedLogRules.cs';
  const R = existsSync(join(root, RF)) ? rd(RF) : '';
  const c4 = {
    found: /public sealed class UnobservedLogRules\b/.test(R) && /public void handle\(bool on, long nowMs, System\.Func<string> text, System\.Action<string> error, System\.Action flush\)/.test(R),
    pure: R.length > 0 && !/Microsoft\.Maui|IXICore|\bLogging\s*\.|\bPreferences\s*\./.test(R),
    noTimerNoThread: R.length > 0 && !/\bTimer\b|\bThread\b|\bThreadPool\b|\bTask\s*\.\s*(?:Run|Delay)\b|\basync\b|\bawait\b/.test(R),
    csh: count(raw('scripts/csh/csh.csproj'), '<Compile Include="../../Spixi/Utils/UnobservedLogRules.cs" />') === 1,
    tests: existsSync(join(root, 'scripts/csh/UnobservedLogTests.cs')) && /\[TestClass\]\s*public class UnobservedLogTests/.test(raw('scripts/csh/UnobservedLogTests.cs')),
  };
  ok(F(c4).length === 0, T + ' c4 UnobservedLogRules.cs is pure (no MAUI, no Core, no Logging, no Preferences) and starts no timer, thread or task; the harness compiles it with UnobservedLogTests — failing: ' + JSON.stringify(F(c4)));

  /* c5 the read in init */
  const SFF = 'Spixi/Utils/SpixiFlags.cs';
  const SF = rd(SFF);
  const CALL = 'UnobservedFlags.read();';
  const iInit = SF.indexOf('public static void init()');
  const init = body(SF, 'public static void init()');
  const iCall = SF.indexOf(CALL);
  const ifDepth = (() => { let d = 0; for (const l of SF.slice(0, Math.max(iCall, 0)).split('\n')) { const s = l.trim(); if (/^#if\b/.test(s)) d++; else if (/^#endif\b/.test(s)) d--; } return d; })();
  const c5 = {
    once: count(SF, CALL) === 1 && count(init, CALL) === 1,
    inInit: iInit > 0 && init.length > 0 && iCall > SF.indexOf(init, iInit) && iCall < SF.indexOf(init, iInit) + init.length,
    outsideIf: iCall > 0 && ifDepth === 0 && !/#if|#else|#elif/.test(init.slice(0, init.indexOf(CALL))),
    oneClass: count(SF, 'public static class UnobservedFlags') === 1,
  };
  ok(F(c5).length === 0, T + ' c5 SpixiFlags.init() calls UnobservedFlags.read() ONCE, outside every #if (read once per start, before App subscribes the handler) — failing: ' + JSON.stringify(F(c5)));

  /* c6 the key */
  const cs = [];
  const walk = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'bin' && e.name !== 'obj') walk(p); } else if (e.name.endsWith('.cs')) cs.push(p); } };
  walk('Spixi');
  const code = Object.fromEntries(cs.map((f) => [f, rd(f)]));
  const withLit = cs.filter((f) => code[f].includes('"flagUnobservedRateLimit"')).sort();
  const withName = cs.filter((f) => /\bRateLimitKey\b/.test(code[f])).sort();
  const writers = cs.filter((f) => /\b(?:Set|Remove)\s*\([^;]*(?:\bRateLimitKey\b|"flagUnobservedRateLimit")/.test(code[f])).sort();
  const ublock = body(SF, 'public static class UnobservedFlags');
  const RU = code['Spixi/Utils/SwitchRowRules.cs'] || '';
  const c6 = {
    literalOnce: JSON.stringify(withLit) === JSON.stringify([SFF]) && count(SF, '"flagUnobservedRateLimit"') === 1
      && count(ublock, 'public const string RateLimitKey = "flagUnobservedRateLimit";') === 1,
    namedTwoFiles: JSON.stringify(withName) === JSON.stringify(['Spixi/Utils/SpixiFlags.cs', 'Spixi/Utils/SwitchRowRules.cs']),
    readInBlock: count(SF, /\bRateLimitKey\b/g) === 2 && count(ublock, 'Preferences.Default.Get(RateLimitKey, 1)') === 1,
    onePair: count(RU, /\bRateLimitKey\b/g) === 1 && count(RU, '("unobservedlimit", UnobservedFlags.RateLimitKey)') === 1,
    noWriter: writers.length === 0,
  };
  ok(F(c6).length === 0, T + ' c6 the key flagUnobservedRateLimit: the literal once (the const), read only in UnobservedFlags, named in SwitchRowRules by its one pair, written by name by no C# file of Spixi/ (' + cs.length + ' files) — failing: ' + JSON.stringify(F(c6)) + ' ' + JSON.stringify({ withLit, withName, writers }));
}

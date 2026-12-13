/* ==== The dev seed runs one request at a time (docs/contract-fixb6.md row 3, § 3c) ====
 * SOURCE PIN (#1735) for c1–c3 — LIMITS: SettingsPage.xaml.cs is MAUI- and Core-bound and UNCOMPILED here, so c1 and c2 hold the
 * comment-stripped TEXT (stripCode; the handler found by brace matching, the tryStart call by paren matching), not bindings: a shadow
 * type named SDevSeedGuard or SDevSeed, an alias, a `#define`, a csproj `Compile Remove`, an extension method of the same name or a call
 * reached by reflection is not seen (the diff review and the Windows compile hold those). What the gate DOES (one body of many
 * simultaneous requests, the refused answer, the in-progress text then the result, the finally) is EXECUTED in
 * scripts/csh/DevSeedGuardTests.cs over the real Spixi/Utils/SDevSeedGuard.cs; c3 holds only the facts CSH cannot run.
 * c4 is BEHAVIOUR: the BUILT Account shell (Spixi/Resources/Raw/html/settings.html) in jsdom, driven by the setDevSeed push C# sends.
 * It does not run C# and it is not the WebView2 / Android WebView event path.
 *   c1 handler  — SettingsPage.handleDevSeedVerb holds exactly ONE `SDevSeedGuard.Shared.tryStart(unseed, s => Utils.sendUiCommand(this,
 *                 "setDevSeed", s), () =>` call; the seed and the remove (`unseed ? SDevSeed.unseed() : SDevSeed.seed(heavy ? "heavy" :
 *                 "light")`) sit INSIDE that call's argument list; the work returns `status`; the body holds no Task.Run, Task.Factory,
 *                 new Thread, ThreadPool or Parallel, and exactly one sendUiCommand (the push handed to the guard).
 *   c2 callers  — over every Spixi/**.cs (Resources/ excluded): `SDevSeed.seed(` and `SDevSeed.unseed(` are named once each, both in that
 *                 handler; `SDevSeedGuard` is named outside its own file only there (once) and in the onLoad push `SDevSeedGuard.Shared.watch(s => Utils.sendUiCommand(this, "setDevSeed", s)) ?? SDevSeed.status()` (once); `.tryStart(` appears only in the guard file and
 *                 that once — every seed and remove request of the app meets the ONE gate.
 *   c3 guard    — Spixi/Utils/SDevSeedGuard.cs is wholly inside `#if SPIXI_DEV_COEXIST … #endif` (dev builds only, R5); it names no
 *                 timer or clock (Timer, Task.Delay, Thread.Sleep, CancellationTokenSource, Stopwatch, DateTime, TickCount: the gate never
 *                 frees on a timer, L157); the gate's state changes only under its ONE lock `lock (state)` (5 sites; no Interlocked,
 *                 no Volatile), the gate is taken in tryStart's lock before any work and freed (and the result pushed to the newest
 *                 asker) in the run's finally under the lock; Task.Run is named once (the public tryStart); the texts are
 *                 "Seeding…" and "Removing…"; scripts/csh/csh.csproj compiles the file.
 *   c4 card     — the built shell after `setDevSeed(<count>)`: About shows the count; ONE click on "Seed 50 · heavy" sends ONE command
 *                 (one navigation: the shell adds no second send); `setDevSeed("Seeding…")` puts "Seeding…" on the card in place; a press
 *                 during the run (the shell still sends it; C# refuses it and pushes the running text again) leaves "Seeding…"; the
 *                 result push replaces it in place (one status line).
 * DELIBERATE BREAKS (#802; one each in a full copy, `node scripts/run-pins.mjs --root <copy> pins-fixb6/c-seed-guard`; observed in the
 * report of this item):
 *   c1  SettingsPage `SDevSeedGuard.Shared.tryStart(unseed,` → `Task.Run(unseed,` → c1 (oneCall, workInside, noThread) and c2 (guardNamed, tryStart);
 *   c2  SettingsPage onLoad `"setDevSeed", SDevSeed.status());` → `"setDevSeed", SDevSeed.seed());` → c2 (seedOnce);
 *   c3  SDevSeedGuard.cs `#if SPIXI_DEV_COEXIST` → `#if DEBUG` → c3 (fenced);
 *   c2b SettingsPage onLoad `SDevSeedGuard.Shared.watch(…) ?? SDevSeed.status()` → `SDevSeed.status()` → c2 (guardNamed);
 *   c4  built settings.html `if (ds && ds.textContent !== state.devSeed.status)` → `if (!ds && …` → c4 (seeding, kept, result). */

const SP = 'Spixi/Pages/Settings/SettingsPage.xaml.cs', GUARD = 'Spixi/Utils/SDevSeedGuard.cs', CSPROJ = 'scripts/csh/csh.csproj';
const SHELL = 'Spixi/Resources/Raw/html/settings.html';

export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, existsSync, join, JSDOM, VirtualConsole, sleep } = h;
  const rd = (f) => readFileSync(join(root, f), 'utf8').replace(/\r/g, '');
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const count = (t, s) => t.split(s).length - 1;
  const block = (t, re, open, close) => {
    const m = re.exec(t); if (!m) return '';
    const k = t.indexOf(open, m.index); if (k < 0) return '';
    let depth = 0;
    for (let x = k; x < t.length; x++) { if (t[x] === open) depth++; else if (t[x] === close) { depth--; if (depth === 0) return t.slice(m.index, x + 1); } }
    return '';
  };

  const sp = stripCode(rd(SP));
  const hv = norm(block(sp, /private bool handleDevSeedVerb\(string current_url\)/, '{', '}'));

  /* ── c1 handler ── */
  {
    const CALL = 'SDevSeedGuard.Shared.tryStart(unseed, s => Utils.sendUiCommand(this, "setDevSeed", s), () =>';
    const WORK = 'try { status = unseed ? SDevSeed.unseed() : SDevSeed.seed(heavy ? "heavy" : "light"); }';
    const call = block(hv, /SDevSeedGuard\.Shared\.tryStart\(/, '(', ')');
    const r = {
      found: hv.length > 200,
      oneCall: count(hv, CALL) === 1 && count(hv, '.tryStart(') === 1,
      workInside: call.includes(WORK) && /return status; \}\)$/.test(call),
      noThread: !/\bTask\.Run\b|\bTask\.Factory\b|\bnew Thread\b|\bThreadPool\b|\bParallel\./.test(hv),
      onePush: count(hv, 'sendUiCommand(') === 1,
    };
    ok(Object.values(r).every(Boolean), 'FIXB6 3 c1: SettingsPage.handleDevSeedVerb sends seed light, seed heavy and remove through ONE SDevSeedGuard.Shared.tryStart call (the push handed to the guard, the work inside its argument list returning the status) and starts no thread of its own (no Task.Run / Task.Factory / Thread / ThreadPool / Parallel) — ' + JSON.stringify(r));
  }

  /* ── c2 callers ── */
  {
    const cs = [];
    const walk = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'Resources' && e.name !== 'bin' && e.name !== 'obj') walk(p); } else if (e.name.endsWith('.cs')) cs.push(p); } };
    walk('Spixi');
    const texts = Object.fromEntries(cs.map((f) => [f, norm(stripCode(rd(f)))]));
    const total = (s, skip) => Object.entries(texts).reduce((n, [f, t]) => n + (f === skip ? 0 : count(t, s)), 0);
    const r = {
      seedOnce: total('SDevSeed.seed(') === 1 && count(hv, 'SDevSeed.seed(') === 1,
      unseedOnce: total('SDevSeed.unseed(') === 1 && count(hv, 'SDevSeed.unseed(') === 1,
      guardNamed: total('SDevSeedGuard', GUARD) === 2 && count(hv, 'SDevSeedGuard') === 1
        && count(texts[SP], 'Utils.sendUiCommand(this, "setDevSeed", SDevSeedGuard.Shared.watch(s => Utils.sendUiCommand(this, "setDevSeed", s)) ?? SDevSeed.status());') === 1,
      /* renewkeys re-base: the add-again gate is another class with its own tryStart (SAddAgain.tryStart / AddAgainRules.tryStart, called from the contact pages); the
         rule is unchanged: every OTHER `.tryStart(` outside the guard file is still counted, and the seed guard's is still the handler's ONE */
      tryStart: total('.tryStart(', GUARD) - total('SAddAgain.tryStart(', GUARD) - total('AddAgainRules.tryStart(', GUARD) === 1 && count(hv, '.tryStart(') === 1,
      files: cs.length > 100,
    };
    ok(Object.values(r).every(Boolean), 'FIXB6 3 c2: over every Spixi/**.cs, SDevSeed.seed( and SDevSeed.unseed( are called once each, both inside the handler\'s tryStart call, and SDevSeedGuard / .tryStart( are named outside the guard file only there — every seed and remove request meets the ONE gate — ' + JSON.stringify(r));
  }

  /* ── c3 guard ── */
  {
    const raw = rd(GUARD);
    const code = stripCode(raw);
    const lines = code.split('\n').map((l) => l.trim()).filter(Boolean);
    const runBody = norm(block(code, /private void run\(string text, Action<string> push, Func<string> work\)/, '{', '}'));
    const r = {
      fenced: lines[0] === '#if SPIXI_DEV_COEXIST' && lines[lines.length - 1] === '#endif' && count(code, '#if') === 1 && count(code, '#endif') === 1,
      noTimer: !/\b(Timer|Task\.Delay|Thread\.Sleep|CancellationTokenSource|Stopwatch|DateTime|TickCount64|TickCount)\b/.test(code),
      oneLock: count(code, 'lock (state)') === 5 && count(code, 'private readonly object state = new object();') === 1 && !/Interlocked|Volatile/.test(code) && /lock \(state\) \{ held = current; if \(held == null\) current = text; target = push; \}/.test(norm(code)),
      freedInFinally: /^private void run\(string text, Action<string> push, Func<string> work\) \{ string\? result = null; try \{ push\(text\); result = work\(\); \} finally \{ lock \(state\) \{ Action<string>\? to = target; target = null; current = null; if \(result != null\) \(to \?\? push\)\(result\); \} \} \}$/.test(runBody),
      oneTaskRun: count(code, 'Task.Run(') === 1 && /public bool tryStart\(bool remove, Action<string> push, Func<string> work\) => tryStart\(remove, push, work, body => Task\.Run\(body\)\);/.test(norm(code)),
      texts: /public const string SeedingText = "Seeding…";/.test(code) && /public const string RemovingText = "Removing…";/.test(code),
      csh: rd(CSPROJ).includes('<Compile Include="../../Spixi/Utils/SDevSeedGuard.cs" />'),
    };
    ok(Object.values(r).every(Boolean), 'FIXB6 3 c3: SDevSeedGuard.cs is wholly inside #if SPIXI_DEV_COEXIST, names no timer or clock (the gate never frees on a timer), changes the gate\'s state only under ONE lock (taken before any work starts) and frees it in the run\'s finally, starts the run with its one Task.Run, holds the texts "Seeding…" / "Removing…" and is compiled by the C# harness — ' + JSON.stringify(r));
  }

  /* ── c4 card (behaviour, the built shell) ── */
  {
    const path = join(root, SHELL);
    const r = { shell: existsSync(path) };
    if (r.shell) {
      let navs = 0;
      const other = [];
      const vc = new VirtualConsole();
      vc.on('jsdomError', (e) => { if (/navigation to another Document/.test(e.message)) navs++; else if (!/getContext/.test(e.message)) other.push(e.message.slice(0, 160)); });
      const dom = new JSDOM(readFileSync(path, 'utf8'), {
        runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + path, virtualConsole: vc,
        beforeParse(w) {
          w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
          try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) { /* jsdom without canvas */ }
        },
      });
      await sleep(2000);
      const W = dom.window, d = W.document;
      const b64 = (v) => Buffer.from(String(v), 'utf8').toString('base64');
      const push = async (s) => { W.executeUiCommand(W.setDevSeed, b64(s)); await sleep(150); };
      const status = () => [...d.querySelectorAll('.c-settings-about__devseed-status')].map((n) => n.textContent);
      const heavy = () => [...d.querySelectorAll('.c-settings-about__devseed button')].find((b) => /^Seed 50 · heavy/.test(b.textContent.trim()));
      await push('3 of 50 seeded contacts present.');
      const about = [...d.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('About'));
      if (about) about.click();
      await sleep(300);
      r.count = status().join('|') === '3 of 50 seeded contacts present.';
      navs = 0;
      if (heavy()) heavy().click();
      await sleep(100);
      r.oneSend = !!heavy() && navs === 1;
      await push('Seeding…');
      r.seeding = status().join('|') === 'Seeding…';
      navs = 0;
      if (heavy()) heavy().click();
      await sleep(100);
      await push('Seeding…');
      r.kept = navs === 1 && status().join('|') === 'Seeding…';
      await push('Seeded heavy: 0 contacts added, 50 topped up.');
      r.result = status().join('|') === 'Seeded heavy: 0 contacts added, 50 topped up.';
      r.noErrors = other.length === 0;
      if (!r.noErrors) r.errors = other.slice(0, 3);
      dom.window.close();
    }
    ok(r.shell && r.count && r.oneSend && r.seeding && r.kept && r.result && r.noErrors, 'FIXB6 3 c4: the built Account shell shows the pushed seed status on the About card; one click on "Seed 50 · heavy" sends ONE command; the "Seeding…" push shows in place, a press during the run leaves "Seeding…", and the result push replaces it in place (one status line) — ' + JSON.stringify(r));
  }
}

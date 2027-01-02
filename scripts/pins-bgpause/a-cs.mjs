/* ==== bgpause a-cs — the network pause in the background (Android; switch NetPauseFlags.Pause): what the C# harness cannot reach.
 * The RULES run in the C# harness (scripts/csh/NetPauseTests.cs: the step table, the thaw, the switch rule, the transfer rule,
 * the driver over a fake). This module pins, in source text, the parts that are compiled by the real Android build only: the
 * four hooks in MauiProgram.cs, the switch-OFF path (the old handlers word for word), the calls the batch must not make, the
 * compile guards, the absence of a log line, the transfer read and its one stamp, the switch block.
 *   a1 hooks      — in Spixi/MauiProgram.cs each of the four guarded lines `if (SPIXI.NetPauseFlags.Pause)
 *                   SPIXI.NetPauseAndroid.Driver.<m>(<arg>);` stands exactly once (the OnPause one guarded
 *                   `if (SPIXI.NetPauseFlags.Pause && !SPIXI.NetPauseAndroid.visible(activity))`: no pause while Spixi stays on
 *                   screen) and is the ONLY use of NetPauseFlags / NetPauseAndroid there; all four sit in the `events.AddAndroid(android => …)` body inside the `#if ANDROID`
 *                   block of ConfigureLifecycleEvents; onActivityCreate directly after `_shutdownCts?.Cancel();` in OnCreate;
 *                   onResume directly after `SPIXI.BackgroundMemory.onResume();` (the first statement of OnResume) and before
 *                   Node.resume(), App.EnsureNodeRunning(), both wakeReconnectLoop() and forceSendKeepAlive; onBackground("screen")
 *                   between `Node.pause();` and `SPIXI.BackgroundMemory.onPause();`, which stays the LAST statement of OnPause;
 *                   onBackground("start") in the ONE `android.OnApplicationCreate(app => { … });`, outside the four handlers.
 *   a2 OFF path   — the handler bodies OnCreate / OnResume / OnPause with our guarded lines taken out hash (SHA-256 of the
 *                   comment-stripped, whitespace-collapsed body) to the bodies of the base tree; and the WHOLE file minus the
 *                   three guarded lines, the registration line and the blank line the registration brought equals the base
 *                   file BYTE FOR BYTE (SHA-256 of the exact text, BOM kept): no other line of MauiProgram.cs moved.
 *   a3 not called — comment-stripped code of NetPauseRules.cs, NetPauseAndroid.cs, the lines of MauiProgram.cs that name
 *                   NetPause, the lines and the lastTransferActivity body of TransferManager.cs that name the transfer read and
 *                   the NetPauseFlags block of SpixiFlags.cs: no `isolate(`, no `resumeNetworkOperations`, no `NetworkServer`, no
 *                   pending-message processor, no `.stop(` / `.start(`, no `Node.` call; and the bodies of Node.pause(),
 *                   Node.resume(), Node.stop() hash to the base. (No other pin holds these three bodies: the pins that name
 *                   Spixi/Meta/Node.cs read other members.)
 *   a4 compile    — the class NetPauseAndroid is declared once, in Spixi/Platforms/Android/NetPauseAndroid.cs (the MAUI SDK
 *                   compiles Platforms/Android (all files) for the Android target only), and so is its `visible(Activity)`
 *                   (MainActivity.OnPause's rule: SDK >= N and multi-window or picture in picture; a throw = false); every other use in every .cs file of Spixi/ stands inside
 *                   an `#if ANDROID` region (the `#else` part of one is not inside); NetPauseRules.cs is pure (its usings
 *                   are System only, no MAUI, Android, IXICore, Preferences or Logging); csh.csproj compiles NetPauseRules.cs
 *                   and not the Android file; NetPauseTests.cs exists.
 *   a5 no log line — no `[BGPAUSE]` in Spixi/, no Logging call in NetPauseRules.cs and NetPauseAndroid.cs.
 *   a6 transfer   — TransferManager.cs: ONE new field `lastSentPacketAt`, ONE write of it (the Volatile.Write in sendFileData
 *                   directly after the `transfer == null` return), and lastTransferActivity() that reads it and the incoming
 *                   list under `lock (incomingTransfers)`, its WHOLE body word for word (comment-stripped, whitespace-collapsed:
 *                   Math.Max of the sent stamp and the newest stamp of an open incoming transfer, DefaultIfEmpty(0));
 *                   the outgoing and incoming lists keep their declarations. NOT proven by a6: that an incoming transfer writes
 *                   `lastTimeStamp` and when `completed` / `fileStream` change (base code, TransferManager.cs, not read by the
 *                   row), and that the read compiles — the walk (a transfer during the background) is the proof.
 *   a7 switch     — SpixiFlags.cs: the block NetPauseFlags once, PauseKey "flagNetPause" (used nowhere else), the read through
 *                   Get(PauseKey, -1) and NetPauseRules.effective, once per process, the one [FLAGS] line; NetPauseRules.DefaultOn
 *                   is false (THE default: the walk turns it on).
 *   a9 effects    — NetPauseAndroid.cs (never compiled by the harness) member by member, comment-stripped and whitespace-collapsed,
 *                   word for word: nowMs = SystemClock.ElapsedRealtime(); arm = the ONE Timer, Timeout.Infinite for ms < 0, the
 *                   callback Driver.onTimer(); callActive = the two VoIP reads; transferActive = transferRuns(lastTransferActivity(),
 *                   Clock.getTimestamp()); connected = the sum of both managers' getConnectedClients().Length (a throw = 0); each
 *                   pause / resume to its own manager; gate / setGate: true → requestPresenceForcedTimeout, false →
 *                   requestPresenceTimeout (both directions); visible(Activity); no
 *                   explicit interface member (an `INetPauseEffects.` qualifier outside the class declaration line), so the
 *                   members held here are the ones the driver calls.
 * LIMITS: a1 … a9 read the comment-stripped TEXT (stripCode; string literals kept), not the compiled code: the files
 *   MauiProgram.cs, NetPauseAndroid.cs, TransferManager.cs and SpixiFlags.cs are compiled by the real build
 *   only (⚠ UNCOMPILED here; csh compiles NetPauseRules.cs and SpixiFlags.cs). A call built at run time
 *   (reflection, a delegate, a string-built name), a call reached through another member, a `#define` / `#undef`, a csproj
 *   `Compile Remove`, a shadow type of the same name or an overload the compiler picks is not seen; a1 holds the PLACE of the
 *   lines in the handlers, not that the lambda runs (the MAUI order of the lifecycle events is the contract's, read in the MAUI
 *   source, and the walk's). a2 holds the old text, not the old behaviour (a changed callee elsewhere is a2-blind; the base
 *   hashes below must be re-made when a LATER change of MauiProgram.cs or Node.cs is intended — re-base them from the new
 *   tree after reading its diff); a fault inside a body that a hash does not cover: the rules and the driver (NetPauseRules.cs)
 *   are csh's; NetPauseAndroid.cs is held as TEXT by a9 (each member word for word) and its behaviour (the real Core calls, the
 *   clock, the timer, the VoIP and transfer reads, visible on a device) is proved only by the walk.
 *   a3 sees spelled calls only; its added-lines regions are the ones named above (a call added elsewhere in those files is
 *   a2's / the review's). The `#if` tracker of a4 follows `#if` / `#elif` / `#else` / `#endif` with `&&` conjunctions of
 *   plain symbols; an `||`, a `#define` or a symbol set by the csproj is not read.
 * Base hashes (a2, a3): made ONCE from the base tree 5b12266b — `git show 5b12266:Spixi/MauiProgram.cs` and
 *   `git show 5b12266:Spixi/Meta/Node.cs`, read as UTF-8, CRLF → LF; a body = the brace-matched text after its signature of the
 *   stripCode text, whitespace runs collapsed to one space, trimmed, SHA-256 hex; the whole file = SHA-256 of the exact text.
 * Deliberate breaks (#802): scripts/pins-bgpause/breaks-a.mjs. */
import { createHash } from 'node:crypto';
import { readdirSync as readDir } from 'node:fs';

const BASE = {
  onCreate: '98b45c0d82a34862b0ed7c77474e5fb478d03f73adaefd14936bbaf5a4e04906',
  onResume: '8c20e427c1d07ea28c808ee427abc72630d661959da6891dfd7bd63fdd1e9b6b',
  onPause: 'bedb6c9d196bef7b6bdd47367387bcdc46382e8de6634211212e23c076803915',
  mauiFile: 'a51067c4eaa81c4f4ab1df3fd978ddf3c12ac39626a68105964308d3941745c2',   /* re-based by train13: one comment (when Windows raises OnSleep); token-equal says EQUAL (was aec7a9aaef37…) */
  nodePause: '173b12c2e9594ad0a4ba29e8f294697220805e797dd5ee831c39a702b5537337',   /* re-based (small2, P180) after its diff: the pause waits for nothing; was 9664099a74cd… */
  nodeResume: 'cf62f36a01461f125b201241c83c8f16b79a4f013350ae8d9f658cec2d27f0c6',   /* re-based (small2, P180) after its diff: a new loop begins after the end of the one before it; was 8c6e754b151d… */
  nodeStop: 'b007db5f60898206266a26e021877199a96e2889d3ecaf0d80aa576d0d6931e3',   /* re-based (small2, P180) after its diff: the stop counts itself, and waits 1 s at most for the loops after its own order; was c9cd5aff43ac… */   // re-based by syncfix (P175): the order of the close (packets, headers, wallet list), held word for word by pins-syncfix o1; before it 2f1c830bb0d0…
};

export default async function (h) {
  const { ok, root, stripCode, readFileSync, existsSync, join } = h;
  const T = '★ bgpause';
  const raw = (f) => readFileSync(join(root, f), 'utf8');
  const rd = (f) => stripCode(raw(f));
  const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
  const nz = (s) => s.replace(/\s+/g, ' ').trim();
  const count = (t, s) => t.split(s).length - 1;
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const row = (id, text, keys) => ok(F(keys).length === 0, T + ' ' + id + ' ' + text + ' — failing: ' + JSON.stringify(F(keys)));

  /* the brace-matched span [open, close+1) after `sig` (string and char literals skipped); null when absent */
  const span = (t, sig, from = 0) => {
    const i = t.indexOf(sig, from); if (i < 0) return null;
    const o = t.indexOf('{', i + sig.length - 1); if (o < 0) return null;
    let d = 0;
    for (let k = o; k < t.length; k++) {
      const c = t[k];
      if (c === '"' || c === "'") { k++; while (k < t.length && t[k] !== c) { if (t[k] === '\\') k++; k++; } continue; }
      if (c === '{') d++; else if (c === '}' && --d === 0) return [o, k + 1];
    }
    return null;
  };
  const body = (t, sig, from = 0) => { const s = span(t, sig, from); return s ? t.slice(s[0], s[1]) : ''; };

  /* the symbols a `#if` / `#elif` condition requires (a `||` requires none) */
  const holds = (cond) => (/\|\|/.test(cond) ? [] : cond.replace(/[()]/g, '').split('&&').map((s) => s.trim()).filter((s) => /^[A-Za-z_]\w*$/.test(s)));
  /* every line of `text` with the set of symbols whose `#if` branch it stands in (the `#else` of `#if SYM` holds none) */
  const regions = (text) => {
    const stack = [], out = [];
    for (const line of text.split('\n')) {
      const m = /^\s*#\s*(if|elif|else|endif)\b(.*)$/.exec(line);
      if (m) {
        const cond = m[2].trim();
        if (m[1] === 'if') stack.push({ first: cond, now: holds(cond) });
        else if (m[1] === 'elif' && stack.length) stack[stack.length - 1].now = holds(cond);
        else if (m[1] === 'else' && stack.length) { const f = stack[stack.length - 1], neg = /^!\s*([A-Za-z_]\w*)$/.exec(f.first); f.now = neg ? [neg[1]] : []; }
        else if (m[1] === 'endif') stack.pop();
      }
      out.push({ line, directive: !!m, syms: new Set(stack.flatMap((f) => f.now)) });
    }
    return out;
  };
  /* every .cs file of Spixi/ (relative paths), obj / bin left out */
  const csFiles = (dir = 'Spixi') => readDir(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === 'obj' || e.name === 'bin' || e.name === 'node_modules' ? [] : csFiles(dir + '/' + e.name)) : (e.name.endsWith('.cs') ? [dir + '/' + e.name] : []));
  const ALL = csFiles();

  const MP = rd('Spixi/MauiProgram.cs');
  const RULES = rd('Spixi/Utils/NetPauseRules.cs'), ANDR = rd('Spixi/Platforms/Android/NetPauseAndroid.cs');
  const TM = rd('Spixi/Data/TransferManager.cs'), FL = rd('Spixi/Utils/SpixiFlags.cs');
  const G = (m, a = '') => 'if (SPIXI.NetPauseFlags.Pause) SPIXI.NetPauseAndroid.Driver.' + m + '(' + a + ');';
  const VIS = ' && !SPIXI.NetPauseAndroid.visible(activity)';
  const gCreate = G('onActivityCreate'), gResume = G('onResume'), gStart = G('onBackground', '"start"');
  const gScreen = G('onBackground', '"screen"').replace('Pause)', 'Pause' + VIS + ')');
  const REG = 'android.OnApplicationCreate(app => { ' + gStart + ' });';
  const SIG = { create: 'android.OnCreate((activity, bundle) =>', destroy: 'android.OnDestroy((activity) =>', resume: 'android.OnResume((activity) =>', pause: 'android.OnPause((activity) =>' };

  /* a1 the hooks */
  {
    const hCreate = body(MP, SIG.create), hResume = nz(body(MP, SIG.resume)), hPause = nz(body(MP, SIG.pause));
    const add = span(MP, 'events.AddAndroid(android =>');
    const lifecycle = MP.indexOf('.ConfigureLifecycleEvents(events =>');
    const reg = MP.indexOf(REG);
    const at = [gCreate, gResume, gScreen, gStart].map((g) => MP.indexOf(g));
    const lineSet = regions(MP).filter((r) => r.line.includes('NetPause'));
    const inRes = (needle) => hResume.indexOf(needle);
    const after = inRes(gResume);
    const spans = Object.values(SIG).map((s) => span(MP, s));
    const a1 = {
      createOnce: count(MP, gCreate) === 1,
      resumeOnce: count(MP, gResume) === 1,
      screenOnce: count(MP, gScreen) === 1,
      startOnce: count(MP, gStart) === 1 && count(MP, REG) === 1,
      onlyOurs: count(MP, 'NetPauseAndroid') === 5 && count(MP, 'NetPauseFlags') === 4 && count(MP, 'Driver.') === 4 && count(MP, 'visible(') === 1,
      androidBlock: !!add && lifecycle >= 0 && at.every((i) => i > add[0] && i < add[1] && i > lifecycle) && lineSet.length === 4 && lineSet.every((r) => r.syms.has('ANDROID')),
      createAfterCancel: nz(hCreate).includes('_shutdownCts?.Cancel(); ' + gCreate + ' }'),
      resumeSecond: hResume.startsWith('{ SPIXI.BackgroundMemory.onResume(); ' + gResume + ' '),
      resumeBeforeNetwork: after > 0 && ['Node.resume();', 'App.EnsureNodeRunning();', 'NetworkClientManager.wakeReconnectLoop();', 'StreamClientManager.wakeReconnectLoop();', 'PresenceList.forceSendKeepAlive = true;']
        .every((n) => inRes(n) > after),
      pauseBetweenAndLast: hPause.endsWith('Node.pause(); ' + gScreen + ' SPIXI.BackgroundMemory.onPause(); }'),
      registrationApart: reg > 0 && !!add && reg > add[0] && reg < add[1] && spans.every((s) => s && !(reg > s[0] && reg < s[1])),
    };
    row('a1', 'MauiProgram.cs: the four guarded hook lines — each once and the only use, in the #if ANDROID lifecycle block, OnCreate after `_shutdownCts?.Cancel();`, OnResume right after BackgroundMemory.onResume() and before Node.resume() and every wake, OnPause (guarded by !visible(activity)) between Node.pause() and BackgroundMemory.onPause() (still last), onBackground("start") in the one OnApplicationCreate outside the four handlers', a1);
  }

  /* a2 the switch-OFF path */
  {
    const guard = /if \(SPIXI\.NetPauseFlags\.Pause(?: && !SPIXI\.NetPauseAndroid\.visible\(activity\))?\) SPIXI\.NetPauseAndroid\.Driver\.(?:onActivityCreate\(\)|onResume\(\)|onBackground\("(?:screen|start)"\));/g;
    /* CodeQL js/incomplete-multi-character-sanitization (pull request 42): the strip repeats until nothing changes (the shape of
       scripts/lib/strip-xml-comments.mjs, DECISIONS 2307). On the repo's files one pass already removes every guarded line, so the
       text and the rule are the same; a cut that joins its two sides into a new guarded line is removed too. */
    const off = (sig) => {
      let s = body(MP, sig);
      let prev;
      do {
        prev = s;
        s = s.replace(guard, '');
      } while (s !== prev);
      return nz(s);
    };
    const lines = raw('Spixi/MauiProgram.cs').split('\n');
    const guardLine = /^\s*if \(SPIXI\.NetPauseFlags\.Pause(?: && !SPIXI\.NetPauseAndroid\.visible\(activity\))?\) SPIXI\.NetPauseAndroid\.Driver\.(?:onActivityCreate\(\)|onResume\(\)|onBackground\("screen"\));\s*(?:\/\/.*)?$/;
    const regLine = /^\s*android\.OnApplicationCreate\(app => \{ if \(SPIXI\.NetPauseFlags\.Pause\) SPIXI\.NetPauseAndroid\.Driver\.onBackground\("start"\); \}\);\s*(?:\/\/.*)?$/;
    const gi = lines.map((l, i) => (guardLine.test(l) ? i : -1)).filter((i) => i >= 0);
    const ri = lines.map((l, i) => (regLine.test(l) ? i : -1)).filter((i) => i >= 0);
    const drop = new Set([...gi, ...ri]);
    const blankPair = ri.length === 1 && lines[ri[0] - 1] === '' && lines[ri[0] + 1] === '';
    if (blankPair) drop.add(ri[0] - 1);
    const reduced = lines.filter((_, i) => !drop.has(i)).join('\n');
    const a2 = {
      guardLines: gi.length === 3,
      registrationLine: ri.length === 1,
      blankPair,
      onCreate: sha(off(SIG.create)) === BASE.onCreate,
      onResume: sha(off(SIG.resume)) === BASE.onResume,
      onPause: sha(off(SIG.pause)) === BASE.onPause,
      wholeFile: sha(reduced) === BASE.mauiFile,
    };
    row('a2', 'MauiProgram.cs with the guarded lines out: OnCreate / OnResume / OnPause bodies are the base bodies (SHA-256) and the whole file minus our five lines is the base file byte for byte — the switch-OFF path is the old path, word for word', a2);
  }

  /* a3 the forbidden calls */
  {
    const FORBID = [['isolate(', /\bisolate\s*\(/], ['resumeNetworkOperations', /resumeNetworkOperations/], ['NetworkServer', /NetworkServer/],
      ['pendingMessageProcessor', /pendingMessageProcessor/i], ['.stop( / .start(', /\.\s*(?:stop|start)\s*\(/i], ['Node.', /\bNode\s*\./]];
    const lineOf = (t, needle) => t.split('\n').filter((l) => l.includes(needle)).join('\n');
    const regions3 = [
      ['NetPauseRules.cs', RULES], ['NetPauseAndroid.cs', ANDR],
      ['MauiProgram.cs added', lineOf(MP, 'NetPause')],
      ['TransferManager.cs added', lineOf(TM, 'lastSentPacketAt') + '\n' + body(TM, 'public static long lastTransferActivity()')],
      ['SpixiFlags.cs NetPauseFlags', body(FL, 'public static class NetPauseFlags')],
    ];
    const a3 = {};
    for (const [name, text] of regions3) {
      a3[name + ' read'] = text.trim().length > 0;
      for (const [label, re] of FORBID) a3[name + ': ' + label] = !re.test(text);
    }
    const NODE = rd('Spixi/Meta/Node.cs');
    a3.nodePause = sha(nz(body(NODE, 'public static void pause()'))) === BASE.nodePause;
    a3.nodeResume = sha(nz(body(NODE, 'public static void resume()'))) === BASE.nodeResume;
    a3.nodeStop = sha(nz(body(NODE, 'static private void stop()'))) === BASE.nodeStop;
    row('a3', 'no isolate(, resumeNetworkOperations, NetworkServer, pending-message processor, .stop( / .start( and no Node. call in the two new files and the added lines of MauiProgram / TransferManager / SpixiFlags; Node.pause() / resume() / stop() are the base bodies (SHA-256)', a3);
  }

  /* a4 the compile guard */
  {
    const decl = ALL.filter((f) => /\bclass\s+NetPauseAndroid\b/.test(rd(f)));
    const outside = ALL.filter((f) => !f.startsWith('Spixi/Platforms/Android/') && rd(f).includes('NetPauseAndroid'));
    const unguarded = [];
    let uses = 0;
    for (const f of outside) for (const r of regions(rd(f))) if (r.line.includes('NetPauseAndroid')) { uses++; if (!r.syms.has('ANDROID')) unguarded.push(f.replace('Spixi/', '')); }
    const usings = [...RULES.matchAll(/^\s*using\s+([\w.]+)\s*;/gm)].map((m) => m[1]);
    const csh = raw('scripts/csh/csh.csproj');
    const VSIG = 'internal static bool visible(global::Android.App.Activity a)';
    const visDecl = ALL.filter((f) => /\bbool\s+visible\s*\(/.test(rd(f)));
    const a4 = {
      oneClassInAndroidFolder: decl.length === 1 && decl[0] === 'Spixi/Platforms/Android/NetPauseAndroid.cs',
      visibleInAndroidFile: visDecl.length === 1 && visDecl[0] === 'Spixi/Platforms/Android/NetPauseAndroid.cs' && count(ANDR, VSIG) === 1,
      usesSeen: uses >= 4,
      usesInsideAndroid: unguarded.length === 0,
      rulesUsingsSystemOnly: usings.length >= 1 && usings.every((u) => u === 'System'),
      rulesPure: RULES.length > 0 && !/Microsoft\.Maui|\bAndroid\b|IXICore|Preferences|Logging/.test(RULES),
      cshCompilesRules: /<Compile Include="\.\.\/\.\.\/Spixi\/Utils\/NetPauseRules\.cs" \/>/.test(csh),
      cshNotAndroid: !/NetPauseAndroid/.test(csh) && !/Platforms\/Android/.test(csh),
      testsExist: existsSync(join(root, 'scripts/csh/NetPauseTests.cs')) && /\[TestClass\]\s*public class NetPauseTests/.test(raw('scripts/csh/NetPauseTests.cs')),
    };
    row('a4', 'NetPauseAndroid is declared once, under Platforms/Android/, with its visible(Activity); every use outside it stands inside #if ANDROID (' + uses + ' uses read); NetPauseRules.cs is pure (System only); csh compiles the rules and tests, not the Android file' + (unguarded.length ? ' — unguarded in ' + unguarded.join(',') : ''), a4);
  }

  /* a5 no log line of the pause itself */
  {
    const a5 = { noWord: ALL.every((f) => !rd(f).includes('[BGPAUSE]')), noLogging: !/Logging/.test(ANDR) && !/Logging/.test(RULES) };
    row('a5', 'no [BGPAUSE] line in Spixi/; NetPauseRules.cs and NetPauseAndroid.cs write no log line', a5);
  }

  /* a6 the transfer read */
  {
    const send = nz(body(TM, 'public static bool sendFileData(Friend friend, string uid, ulong packet_number)'));
    const last = nz(body(TM, 'public static long lastTransferActivity()'));
    const a6 = {
      oneField: count(TM, 'private static long lastSentPacketAt = 0;') === 1 && count(TM, 'long lastSentPacketAt') === 1 && count(TM, 'lastSentPacketAt =') === 1,
      oneWrite: count(TM, 'Volatile.Write(ref lastSentPacketAt, Clock.getTimestamp());') === 1 && count(TM, 'ref lastSentPacketAt') === 2 && !/Interlocked\.\w+\(ref lastSentPacketAt/.test(TM),
      writeInSend: send.includes('if (transfer == null) return false; Volatile.Write(ref lastSentPacketAt, Clock.getTimestamp());'),
      readOnce: count(TM, 'public static long lastTransferActivity()') === 1 && count(last, 'Volatile.Read(ref lastSentPacketAt)') === 1,
      underLock: last.startsWith('{ lock (incomingTransfers) return ') && last.indexOf('Volatile.Read(ref lastSentPacketAt)') > last.indexOf('lock (incomingTransfers)')
        && last.includes('incomingTransfers.Where(f => !f.completed && f.fileStream != null)') && !last.includes('outgoingTransfers'),
      /* the whole body word for word: the newer of the two stamps (Math.Max), the open incoming transfers' stamps, 0 when none */
      wholeBody: last === '{ lock (incomingTransfers) return Math.Max(Volatile.Read(ref lastSentPacketAt), incomingTransfers.Where(f => !f.completed && f.fileStream != null).Select(f => Interlocked.Read(ref f.lastTimeStamp)).DefaultIfEmpty(0).Max()); }',
      outgoingDecl: count(TM, 'static List<FileTransfer> outgoingTransfers = new List<FileTransfer>();') === 1,
      incomingDecl: count(TM, 'static List<FileTransfer> incomingTransfers = new List<FileTransfer>();') === 1,
    };
    row('a6', 'TransferManager.cs: ONE field lastSentPacketAt, ONE write (Volatile.Write in sendFileData right after the `transfer == null` return), lastTransferActivity() reads it and the incoming list under lock (incomingTransfers), its whole body word for word; the two lists keep their declarations', a6);
  }

  /* a7 the switch block */
  {
    const NF = body(FL, 'public static class NetPauseFlags');
    const read = nz(body(NF, 'internal static int read()'));
    const a7 = {
      blockOnce: count(FL, 'class NetPauseFlags') === 1 && NF.length > 0,
      keyConst: count(NF, 'public const string PauseKey = "flagNetPause";') === 1,
      keyOnlyHere: ALL.filter((f) => rd(f).includes('"flagNetPause"')).join(',') === 'Spixi/Utils/SpixiFlags.cs',
      readsAbsentAsMinusOne: read.includes('Preferences.Default.Get(PauseKey, -1)') && count(read, 'Preferences.Default.Get(') === 2,
      readsThroughRule: read.includes('NetPauseRules.effective(Preferences.Default.Get("devMode", false), Preferences.Default.Get(PauseKey, -1))'),
      throwGivesDefault: read.includes('catch (Exception) { return NetPauseRules.DefaultOn ? 1 : 0; }'),
      onceAtFirstUse: NF.includes('Interlocked.CompareExchange(ref state, read(), -1) == -1') && NF.includes('private static int state = -1;'),
      flagLine: count(NF, '"[FLAGS] netpause pause=" + b') === 1 && count(NF, 'Logging.info(flagsLine(state))') === 1,
      defaultOff: count(RULES, 'public const bool DefaultOn = false;') === 1 && count(RULES, 'DefaultOn') === 2,
    };
    row('a7', 'SpixiFlags.cs: NetPauseFlags once, PauseKey "flagNetPause", read once per process through Get(PauseKey, -1) and NetPauseRules.effective, the one [FLAGS] netpause line; NetPauseRules.DefaultOn = false', a7);
  }

  /* a9 the Android effects, member by member (the harness never compiles this file) */
  {
    const A9 = nz(ANDR);
    const has = (t) => count(A9, t) === 1;
    const a9 = {
      driver: has('internal static readonly NetPauseDriver Driver = new NetPauseDriver(new NetPauseAndroid());'),
      nowMs: has('public long nowMs() => global::Android.OS.SystemClock.ElapsedRealtime();'),
      arm: has('public void arm(int ms) { if (ms >= 0 || timer != null) (timer ??= new Timer(_ => Driver.onTimer())).Change(ms < 0 ? Timeout.Infinite : ms, Timeout.Infinite); }'),
      callActive: has('public bool callActive() => VoIP.VoIPManager.currentCallInitiated != 0 || VoIP.VoIPManager.currentCallStartedTime > 0;'),
      transferActive: has('public bool transferActive() => NetPauseRules.transferRuns(TransferManager.lastTransferActivity(), Clock.getTimestamp());'),
      connected: has('public int connected() => count(() => NetworkClientManager.getConnectedClients().Length) + count(() => StreamClientManager.getConnectedClients().Length);'),
      countHelper: has('private static int count(Func<int> read) { try { return read(); } catch (Exception) { return 0; } }'),
      pauseClients: has('public void pauseClients() => NetworkClientManager.pause();'),
      pauseStream: has('public void pauseStream() => StreamClientManager.pause();'),
      resumeClients: has('public void resumeClients() => NetworkClientManager.resume();'),
      resumeStream: has('public void resumeStream() => StreamClientManager.resume();'),
      gate: has('public int gate(bool forced) => forced ? CoreConfig.requestPresenceForcedTimeout : CoreConfig.requestPresenceTimeout;'),
      setGate: has('public void setGate(bool forced, int value) { if (forced) CoreConfig.requestPresenceForcedTimeout = value; else CoreConfig.requestPresenceTimeout = value; }'),
      visible: has('internal static bool visible(global::Android.App.Activity a) { try { return global::Android.OS.Build.VERSION.SdkInt >= global::Android.OS.BuildVersionCodes.N && (a.IsInMultiWindowMode || a.IsInPictureInPictureMode); } catch (Exception) { return false; } }'),
      noExplicit: count(ANDR, 'internal sealed class NetPauseAndroid : INetPauseEffects\n') === 1
        && !ANDR.split('\n').filter((l) => l.trim() !== 'internal sealed class NetPauseAndroid : INetPauseEffects').some((l) => /\bINetPauseEffects\s*\./.test(l)),
    };
    row('a9', 'NetPauseAndroid.cs member by member, word for word: the clock SystemClock.ElapsedRealtime, the ONE timer (Timeout.Infinite for ms < 0, the callback Driver.onTimer), the two VoIP reads, the transfer read, the socket sum of both managers (a throw = 0), each pause / resume to its own manager, gate / setGate true → requestPresenceForcedTimeout and false → requestPresenceTimeout, visible = SDK >= N and multi-window or picture in picture (a throw = false), log = Logging.info only inside the dev fence; no explicit INetPauseEffects. member', a9);
  }
}

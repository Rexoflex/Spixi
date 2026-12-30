/* ==== s1devscreen: a store build reaches no switch and no developer verb from the Developer screen; "Send log" stays.
 *   a fence    Spixi/Pages/Dev/DevPage.Dev.cs: the first code line is `#if SPIXI_DEV_COEXIST`, the last is `#endif` and closes it; no
 *              #else / #elif at that level; size-lib counts no store line but directives.
 *   b page     Spixi/Pages/Dev/DevPage.xaml.cs (the store path) names no developer verb, push, key or store write; it keeps
 *              `ixian:sendlog`, the dev-mode test before LogParts.zip in onSendLog (whole body by hash) and the try / catch round the log copy.
 *   c hooks    the two partial methods stand in the page with no body, each called once: onNavigatingDev after onNavigatingGlobal and before
 *              the chain of the page's own tests (onload, sendlog, back, `file:`), onLoadDev between setCaps "sendlog" and the log; the bodies of
 *              onNavigating and onLoad are held whole.
 *              No other file has a body of the two, or holds the name of a switch push as a string.
 *   d table    FlagSwitches = the eight names with the key that each one's own branch stored before (BASE below), its branch and its
 *              lookup whole; the verb branches of onNavigatingDev in their order, the bare `ixian:devflash:` last.
 *   e shell    the BUILT dev.html, real pushes: after setCaps "sendlog" + setLog only, no card, no switch, and nothing focusable but
 *              Back, the log, Copy log and Send log; after the developer pushes the three cards, their 25 rows and the reset row.
 * LIMITS (source text, a to d): the compiler is not run. That a call of a partial method without a body is removed is the C# language
 *   rule; a call to a new unfenced file from another member of the page than onNavigating, onLoad and onSendLog (all three held whole) is not seen; a build that defines SPIXI_DEV_COEXIST by another road is the store gate of Spixi.csproj (pins-s15/d-build); a member or a verb
 *   text built at run time, or a store write under another name than Preferences.Default.Set, is not seen by b. The pure rule files
 *   (PerfB1Rules, SwitchRowRules, SafetyRules, S11ChatRules, S17MomentRules) still compile in a store build, so their texts
 *   `ixian:devflash:` and `ixian:devmoments:reset` stay in Spixi.dll with no caller on this page. The verbs are EXECUTED in
 *   scripts/csh/DevPageTests.cs. e is jsdom: no layout, no focus order of a real WebView.
 * Deliberate breaks (#802): scripts/pins-s1devscreen/breaks-a.mjs. */
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { PAGE_F, DEV_F, CATCHALL, block, tableOf, flagSwitch } from './kit.mjs';

const BASE = [['s20size', 'S20FileSizeKey'], ['s20g', 'S20GKey'], ['v1ixihelp', 'V1IxiHelpKey'], ['v1hints', 'V1HintsKey'],
  ['s17m', 'S17MomentsKey'], ['s17', 'S17BridgeKey'], ['securepass', 'SecureWalletPassKey'], ['mediagate', 'MediaInputGateKey']];
const SENDLOG_SHA = 'b0dde5f2e017959e6c562ef85950b4e50812263c5b15a88a8fe2dcb25d05d643';   // onSendLog, comments stripped, white space folded; re-based (pushfreeze, P171): the zip of LogParts instead of the copy; macfix2 re-base: + the Mac leg after it (pins-macshare/a-share a2, a4)   /* re-based by revfix12 (P172) after `git diff 03c70198`: one log line of onSendLog holds a type */
const FLAG_ROWS = 'securepass,mediagate,s17,s17m,s20size,s20g,v1ixihelp,v1hints,safeappid,safestorage,safepick,nativeconfirm,historylock,winappmarker,'
  + 'mediaautoword,mediasettings,mediaresend,memcollect,cachetrim,invskipblock,unobservedlimit,netpause,addagain,openfail,pushrow,agentlook,agentformat,agentfield,everythread,agentthreads,phonefont,seennow,agentwork,albumgeo,avatarheal';

export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, join } = h;
  const rd = (f) => stripCode(readFileSync(join(root, f), 'utf8'));
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const count = (t, s) => t.split(s).length - 1;
  const row = (id, text, o) => { const bad = Object.keys(o).filter((k) => o[k] !== true); ok(bad.length === 0, '★ devfence ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const P = rd(PAGE_F), D = rd(DEV_F);

  /* a */
  const lines = D.replace(/^﻿/, '').split('\n').map((l) => l.trim()).filter(Boolean);
  const top = [];
  let depth = 0;
  for (const l of lines) {
    if (/^#\s*if\b/.test(l)) { if (depth++ === 0) top.push('if'); } else if (/^#\s*endif\b/.test(l)) { if (--depth === 0) top.push('endif'); }
    else if (depth <= 1 && /^#\s*(else|elif)\b/.test(l)) top.push('else'); else if (depth < 1) top.push('code');
  }
  const lib = await import(pathToFileURL(join(root, 'scripts', 'size-lib.mjs')).href);
  const cls = lib.classifyCs(lib.normalizeText(readFileSync(join(root, DEV_F), 'utf8')));
  row('a', DEV_F + ': the whole file inside one #if SPIXI_DEV_COEXIST … #endif, no #else', {
    first: lines[0] === '#if SPIXI_DEV_COEXIST',
    last: lines[lines.length - 1] === '#endif',
    oneFence: top.join() === 'if,endif',
    noStoreLine: cls.parseErrors === 0 && cls.suspect.length === 0 && cls.kinds.every((k, i) => k !== 'code' || !cls.store[i] || /^\s*#/.test(cls.codeText[i])),
  });

  /* b */
  const send = block(P, 'private async void onSendLog()');
  const load = block(P, 'private void onLoad()');
  row('b', PAGE_F + ' (the store path): no developer verb, push, flag key or store write; Send log whole, the log copy in its try / catch', {
    noDevText: ['devflash', 'devmoments', 'DevResetVerb', 'setFlagsDev', 'setFlashDev', 'setContainerDev', 'Preferences.Default.Set', 'SpixiFlags.', 'SMoments', 'devSwitchVerb'].every((s) => !P.includes(s)),
    sendlogVerb: count(P, 'current_url.Equals("ixian:sendlog", StringComparison.Ordinal)') === 1 && count(P, 'Utils.sendUiCommand(this, "setCaps", "sendlog");') === 1,
    devModeFirst: send.indexOf('if (!S15SecRules.devLogExportAllowed(Preferences.Default.Get("devMode", false)))') > 0 && send.indexOf('devLogExportAllowed') < send.indexOf('LogParts.zip(') && !send.includes('File.Copy('),
    sendLogIsBase: createHash('sha256').update(norm(send)).digest('hex') === SENDLOG_SHA,
    logCopyCaught: /try \{ if \(File\.Exists\(destLogPath\)\) \{ File\.Delete\(destLogPath\); \} File\.Copy\(srcLogPath, destLogPath\); logContents = File\.ReadAllText\(destLogPath\); File\.Delete\(destLogPath\); \} catch \(Exception ex\) \{ Logging\.warn\("DevPage: log read failed: " \+ ex\.GetType\(\)\.Name\); \}/.test(norm(load)),
    oneCopyEach: count(P, 'File.Copy(') === 1 && count(P, 'LogParts.zip(') === 1,
  });

  /* c */
  const nav = norm(block(P, 'private void onNavigating(object sender, WebNavigatingEventArgs e)'));
  const walk = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (/^(bin|obj)$/i.test(e.name) ? [] : walk(dir + '/' + e.name)) : /\.cs$/i.test(e.name) ? [dir + '/' + e.name] : []));
  const files = walk('Spixi').map((f) => [f, rd(f)]);
  const bodies = files.filter(([, t]) => /partial\s+void\s+on(?:Navigating|Load)Dev\s*\([^)]*\)\s*(?:\{|=>)/.test(t)).map(([f]) => f);
  row('c', 'the two partial methods: no body in the page, one call each at its place, the bodies only in ' + DEV_F, {
    declared: count(P, 'partial void onNavigatingDev(string current_url);') === 1 && count(P, 'partial void onLoadDev();') === 1,
    calledOnce: count(P, 'onNavigatingDev(') === 2 && count(P, 'onLoadDev(') === 2,
    navWhole: nav === '{ string current_url = HttpUtility.UrlDecode(e.Url); e.Cancel = true; if (onNavigatingGlobal(current_url)) { return; } onNavigatingDev(current_url); '
      + 'if (current_url.StartsWith("ixian:onload", StringComparison.Ordinal)) { onLoad(); } else if (current_url.Equals("ixian:sendlog", StringComparison.Ordinal)) { onSendLog(); } '
      + 'else if (current_url.Equals("ixian:back", StringComparison.Ordinal)) { onBack(); } '
      + 'else if (current_url.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase)) { e.Cancel = false; return; } e.Cancel = true; }',
    loadWhole: norm(load) === '{ Utils.sendUiCommand(this, "setCaps", "sendlog"); onLoadDev(); string srcLogPath = Path.Combine(Config.spixiUserFolder, "ixian.log"); '
      + 'string destLogPath = Path.Combine(Config.spixiUserFolder, "ixian.log.tmp"); string logContents = ""; try { if (File.Exists(destLogPath)) { File.Delete(destLogPath); } '
      + 'File.Copy(srcLogPath, destLogPath); logContents = File.ReadAllText(destLogPath); File.Delete(destLogPath); } catch (Exception ex) '
      + '{ Logging.warn("DevPage: log read failed: " + ex.GetType().Name); } Utils.sendUiCommand(this, "setLog", logContents); updateScreen(); }',
    bodiesFenced: bodies.join() === DEV_F,
    pushesFenced: files.filter(([, t]) => /"(?:window\.)?set(?:FlagsDev|FlashDev|ContainerDev)/.test(t)).map(([f]) => f).join() === DEV_F,
  });

  /* d */
  const dev = block(D, 'partial void onNavigatingDev(string current_url)');
  const ORDER = ['if (current_url.Equals(S17MomentRules.DevResetVerb, StringComparison.Ordinal))', 'else if (flagSwitchKey(', 'else if (safetySwitchKey(', 'else if (PerfB1Rules.devSwitchVerb(',
    'else if (current_url.StartsWith("ixian:devflash:container:", StringComparison.Ordinal))', 'else if (SwitchRowRules.devSwitchVerb(', CATCHALL];
  const at = ORDER.map((s) => dev.indexOf(s));
  const rules = Object.fromEntries(BASE.map(([n, k]) => [n, Object.keys(flagSwitch(D, n, k))]).filter(([, v]) => v.length));
  row('d', 'the table: the eight names with the key of the base, one branch, the flash verb last' + (Object.keys(rules).length ? ' ' + JSON.stringify(rules) : ''), {
    pairs: JSON.stringify(tableOf(D)) === JSON.stringify(BASE)
      && norm(block(D, 'private static readonly (string Name, string Key)[] FlagSwitches =')) === '{ ' + BASE.map(([n, k]) => '("' + n + '", SpixiFlags.' + k + ')').join(', ') + ' }',
    rule: Object.keys(rules).length === 0,
    order: at.every((i, k) => i > 0 && (k === 0 || i > at[k - 1])) && (dev.match(/\belse if \(/g) || []).length === ORDER.length - 1,
    loadOrder: norm(block(D, 'partial void onLoadDev()')) === '{ pushFlashDev(); pushContainerDev(); pushFlagsDev(); Utils.sendUiCommand(this, "setCaps", "devmoments"); }',
  });

  /* e */
  const { aKit } = await import('../pins-s11/a-kit.mjs');
  const K = aKit(h);
  const e1 = {}, e2 = {};
  let s = null;
  try {
    s = await K.boot('dev.html', { wait: 900 });
    const { W, d, push } = s;
    const until = async (f) => { for (let i = 0; i < 60 && !f(); i++) await K.sleep(50); return f(); };
    const CARDS = ['.c-dev-flash', '.c-dev-container', '.c-dev-flags'];
    const focusable = () => [...d.querySelectorAll('button, a[href], input, select, textarea, [tabindex], [contenteditable], [role="switch"], [role="radio"]')]
      .map((x) => x.getAttribute('aria-label') || x.textContent.trim());
    push('setCaps', 'sendlog');
    push('setLog', 'line one\nline two');
    e1.sendButton = await until(() => !!d.querySelector('button.c-settings-dev__send'));
    e1.logShown = /line two/.test((d.querySelector('.c-settings-dev__log') || {}).textContent || '');
    e1.noCard = CARDS.every((c) => !d.querySelector(c)) && !d.querySelector('[class*="c-dev-"]');
    e1.noSwitch = !d.querySelector('[role="switch"], [data-flag]');
    e1.onlyFour = focusable().join('|') === 'Back|Application log|Copy log|Send log';
    for (const el of d.querySelectorAll('button')) if (!/c-settings-dev__copy/.test(el.className)) el.dispatchEvent(new W.MouseEvent('click', { bubbles: true }));
    await K.sleep(50);
    e1.verbs = [...new Set(s.sent)].sort().join() === 'ixian:back,ixian:onload,ixian:sendlog';
    push('setFlashDev', '1,1,1'); push('setContainerDev', 'clip'); push('setFlagsDev', '1,1,1,1'); push('setFlagsDevS20', '1'); push('setFlagsDevS20G', '1');
    push('setFlagsDevV1', '1,1'); push('setFlagsDevSafety', '1,1,1,1,1,1', '1,1,1,1,1,1,1,0,1,1,0,1,1,1,1,1,1,1,1,1,1'); push('setCaps', 'devmoments');
    e2.cards = await until(() => CARDS.every((c) => !!d.querySelector(c)));
    e2.flagRows = [...d.querySelectorAll('.c-dev-flags [data-flag]')].map((x) => x.dataset.flag).join() === FLAG_ROWS;
    e2.flashRows = d.querySelectorAll('.c-dev-flash [role="switch"]').length === 3;
    e2.containerRows = d.querySelectorAll('.c-dev-container button').length === 3;
    e2.reset = focusable().includes('Reset moment sheets');
    e2.sendStays = !!d.querySelector('button.c-settings-dev__send');
    e2.noErr = K.noErr(s.errs);
  } catch (er) { e1.threw = er.message; } finally { if (s) s.close(); }
  row('e1', 'the BUILT dev.html after the store pushes (setCaps "sendlog", setLog): the log, Copy log and Send log; no card, no switch, no other control', { ran: Object.keys(e1).length === 6, ...e1 });
  row('e2', 'the same page after the developer pushes: the three cards with their rows and Reset moment sheets, as on the base', { ran: Object.keys(e2).length === 7, ...e2 });
}

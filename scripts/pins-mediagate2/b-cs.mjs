/* ==== The Developer rows of the runtime switches — the C# half (SOURCE TEXT; comment-stripped C#, brace-matched bodies).
 * The rule itself runs in the C# harness (scripts/csh/SwitchRowTests.cs: the table, the verb map, the positions argument, the
 * store decision). This module pins what the harness cannot reach, in Spixi/Pages/Dev/DevPage.Dev.cs (the developer half; the page file for c2):
 *   c1 the branch  — ONE `else if (SwitchRowRules.devSwitchVerb(current_url, out string rowKey, out string rowTail))`, BEFORE
 *                    the catch-all `ixian:devflash:` branch (which stays the only one) and AFTER every other devflash branch
 *                    (each `current_url.StartsWith("ixian:devflash:…")`, the safety and the perfb1 table branches).
 *   c2 not taken   — no test that runs before it takes one of the eight verbs: every `StartsWith` / `Equals` literal of
 *                    onNavigating above the branch, every literal of SpixiContentPage.onNavigatingGlobal, and the names of
 *                    SafetyRules.DevSwitchNames / PerfB1Rules.DevSwitchNames (with their ':') is checked against
 *                    `ixian:devflash:<name>:0|1` for the eight names; S17MomentRules.DevResetVerb is checked by its value.
 *   c3 the body    — exactly: try { if (devMode && S16PassRules.parseFlagTail(rowTail, out int value)) { Set(rowKey, value); } }
 *                    catch (Exception ex) { warn of the TYPE only } pushFlagsDev(); — one Set, no other statement.
 *   c4 the push    — pushFlagsDev: ONE `string rows = SwitchRowRules.positionsArg(k => Preferences.Default.Get(k, NetPauseFlags.rowAbsent(k)));`
 *                    (absent = the row's default: 1 for every row but the network pause row, whose default is OFF; positionsArg catches each read: a read that throws = 1, csh) and `rows` as the SECOND argument of the one
 *                    `window.setFlagsDevSafety` send, after the read; the page's push names are the known nine.
 *   c5 the rule    — Spixi/Utils/SwitchRowRules.cs is pure (no MAUI / Core using, no Preferences, no Logging), its ONE table
 *                    Rows pairs the eight names in the table's order with the eight key consts in that order (the idle-fix row seventh, the network pause row last); the harness
 *                    compiles it (csh.csproj) and SwitchRowTests exists.
 * Re-based by idlefix item 2: a seventh pair ("unobservedlimit", UnobservedFlags.RateLimitKey) — the names, the keys and the
 *   pair count take seven; every rule is unchanged.
 * LIMITS: source text. It reads the order of the branches and their exact text, not what the compiled page does: a branch
 *   that is never reached because a NEW base-class test (outside onNavigatingGlobal) takes the verb first is not seen; a
 *   literal built at run time (not a string literal in a StartsWith / Equals call) is not seen by c2; the page file is
 *   compiled only by the real build (⚠ UNCOMPILED here); DevPage.Dev.cs runs in csh (DevPageTests.cs). What the dev shell does with the second argument is b-dev.
 * Re-based: seven rows (the network pause row is the last of the table); c4 reads Get(k, NetPauseFlags.rowAbsent(k)); rules unchanged.
 * Merge train 5: both re-bases together — eight rows (unobservedlimit seventh, netpause eighth): the names, the keys and the
 *   pair count take eight; every rule is unchanged.
 * renewkeys re-base: nine rows ("addagain", AddAgainFlags.OnKey ninth, after netpause): the names, the keys and the pair count take
 *   nine (c2 now also checks the two addagain verbs); every rule is unchanged.
 * honesttick re-base: ten rows ("openfail", OpenFailFlags.OnKey tenth, after addagain): the names, the keys and the pair count take
 *   ten (c2 now also checks the two openfail verbs); every rule is unchanged.
 * train7 re-base: eleven rows ("pushrow", PushRowFlags.OnKey of fixb7 eleventh, after openfail): the names, the keys and the pair
 *   count take eleven; every rule is unchanged.
 * s1devscreen re-base: the branches stand in DevPage.Dev.cs (onNavigatingDev) and eight names in its table FlagSwitches; c2 reads ALL
 *   tests of the page's own chain (they run after the hook; a superset of what runs before), the table and the branches above this one:
 *   at least 13 different prefixes (the 12 of before, one of them stood twice, and `file:`); every rule is unchanged.
 * Deliberate breaks (#802): scripts/pins-mediagate2/breaks-b.mjs. */
import { tableOf } from '../pins-s1devscreen/kit.mjs';   // the switch table of DevPage.Dev.cs
export default async function (h) {
  const { ok, root, stripCode, readFileSync, existsSync, join } = h;
  const raw = (f) => readFileSync(join(root, f), 'utf8');
  const rd = (f) => stripCode(raw(f));
  /* the brace-matched body after `sig` (string and char literals skipped, so a brace inside a literal does not count) */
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
  const count = (t, s) => t.split(s).length - 1;
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const T = '★ devrows';
  const NAMES = ['mediaautoword', 'mediasettings', 'mediaresend', 'memcollect', 'cachetrim', 'invskipblock', 'unobservedlimit', 'netpause',
    'addagain', 'openfail', 'pushrow', 'agentlook', 'agentformat', 'agentfield', 'everythread', 'agentthreads', 'phonefont', 'seennow', 'agentwork', 'albumgeo', 'avatarheal']; // renewkeys re-base: the ninth row ("addagain", AddAgainFlags.OnKey); honesttick re-base: the tenth ("openfail", OpenFailFlags.OnKey) is appended; train7 re-base: the eleventh ("pushrow", PushRowFlags.OnKey) of fixb7 is appended last; rule unchanged
  const KEYS = ['MediaAutoFlags.AutoWordKey', 'MediaWordFlags.SettingsWordKey', 'MediaWordFlags.ResendKey', 'MemoryFlags.MemCollectKey',
    'MemoryFlags.CacheTrimKey', 'MemoryFlags.InvSkipBlockKey', 'UnobservedFlags.RateLimitKey', 'NetPauseFlags.PauseKey',
    'AddAgainFlags.OnKey', 'OpenFailFlags.OnKey', 'PushRowFlags.OnKey', 'AgentLookFlags.OnKey', 'AgentFormatFlags.OnKey', 'AgentFieldFlags.OnKey', 'EveryThreadFlags.OnKey', 'AgentThreadFlags.OnKey', 'PhoneFontFlags.OnKey', 'SeenNowFlags.Key', 'AgentWorkFlags.WorkKey', 'AlbumGeoFlags.Key', 'AvatarHealFlags.OnKey']; // renewkeys re-base: the ninth key; honesttick re-base: the tenth; train7 re-base: the eleventh
  const VERBS = NAMES.flatMap((n) => ['ixian:devflash:' + n + ':0', 'ixian:devflash:' + n + ':1']);

  const DP = rd('Spixi/Pages/Dev/DevPage.Dev.cs');
  const TABLE = tableOf(DP).map(([n]) => 'ixian:devflash:' + n + ':');   // the names of the switch table
  const SIG = 'else if (SwitchRowRules.devSwitchVerb(current_url, out string rowKey, out string rowTail))';
  const CATCHALL = 'else if (current_url.StartsWith("ixian:devflash:", StringComparison.Ordinal))';
  const iB = DP.indexOf(SIG), iG = DP.indexOf(CATCHALL);

  /* c1 the branch */
  const devflashAt = [...DP.matchAll(/current_url\.StartsWith\("ixian:devflash:[a-z0-9]+:"/g)].map((m) => m.index);
  const tableAt = ['else if (flagSwitchKey(current_url, out string flagKey, out string flagTail))', 'else if (safetySwitchKey(current_url, out string safetyKey, out string safetyTail))',
    'else if (PerfB1Rules.devSwitchVerb(current_url, out int perfIndex, out string perfTail))'].map((s) => DP.indexOf(s));
  const c1 = {
    one: count(DP, 'SwitchRowRules.devSwitchVerb(') === 1 && iB > 0,
    beforeCatchAll: iG > 0 && iB < iG && count(DP, CATCHALL) === 1,
    afterEveryDevflash: devflashAt.length + TABLE.length >= 9 && devflashAt.every((i) => i < iB) && tableAt.every((i) => i > 0 && i < iB),
  };
  ok(F(c1).length === 0, T + ' c1 DevPage: ONE SwitchRowRules.devSwitchVerb branch, before the one catch-all devflash branch and after every other devflash branch — failing: ' + JSON.stringify(F(c1)));

  /* c2 not taken by an earlier test */
  const lits = (t) => [...t.matchAll(/\.(?:StartsWith|Equals)\("([^"]*)"/g)].map((m) => m[1]);
  const page = body(rd('Spixi/Pages/Dev/DevPage.xaml.cs'), 'private void onNavigating(object sender, WebNavigatingEventArgs e)');
  const nav = body(DP, 'partial void onNavigatingDev(string current_url)');
  const navAbove = page + nav.slice(0, Math.max(nav.indexOf(SIG), 0));
  const SCP = rd('Spixi/Utils/SpixiContentPage.cs');
  const glob = body(SCP, 'protected bool onNavigatingGlobal(string url)');
  const tableNames = (f) => { const m = /DevSwitchNames = \{ ([^}]*) \};/.exec(rd(f)); return m ? [...m[1].matchAll(/"([a-z0-9]+)"/g)].map((x) => 'ixian:devflash:' + x[1] + ':') : []; };
  const resetVerb = (/DevResetVerb = "([^"]*)"/.exec(rd('Spixi/Utils/S17MomentRules.cs')) || [])[1] || '';
  const earlier = [...lits(navAbove), ...TABLE, ...lits(glob), ...tableNames('Spixi/Utils/SafetyRules.cs'), ...tableNames('Spixi/Utils/PerfB1Rules.cs')];
  const taken = VERBS.filter((v) => earlier.some((p) => p !== '' && v.startsWith(p)) || v === resetVerb);
  const c2 = {
    readAbove: new Set([...lits(navAbove), ...TABLE]).size >= 13 && glob.length > 0 && lits(glob).length > 0,
    tablesRead: tableNames('Spixi/Utils/SafetyRules.cs').length === 6 && tableNames('Spixi/Utils/PerfB1Rules.cs').length === 4 && resetVerb.startsWith('ixian:'),
    noneTaken: taken.length === 0,
    globalNoDevflash: !/devflash/.test(glob),
  };
  ok(F(c2).length === 0, T + ' c2 no earlier test takes one of the eight verbs (' + earlier.length + ' prefixes read) — failing: ' + JSON.stringify(F(c2)) + (taken.length ? ' taken: ' + taken.join(',') : ''));

  /* c3 the body */
  const br = iB < 0 ? '' : body(DP, SIG, iB);
  const c3 = {
    shape: /^\{\s*try\s*\{\s*if \(Preferences\.Default\.Get\("devMode", false\) && S16PassRules\.parseFlagTail\(rowTail, out int value\)\)\s*(?:\{\s*)?Preferences\.Default\.Set\(rowKey, value\);\s*(?:\}\s*)?\}\s*catch \(Exception ex\)\s*\{\s*Logging\.warn\("DevPage: flag switch failed: " \+ ex\.GetType\(\)\.Name\);\s*\}\s*pushFlagsDev\(\);\s*\}$/.test(br),
    oneSet: count(br, 'Preferences.Default.Set(') === 1 && count(br, 'Logging.') === 1,
  };
  ok(F(c3).length === 0, T + ' c3 the branch stores ONLY with dev mode on and parseFlagTail ("0" / "1"), in a try that logs the exception TYPE only, then the existing pushFlagsDev — failing: ' + JSON.stringify(F(c3)));

  /* c4 the push */
  const pf = body(DP, 'private void pushFlagsDev()');
  const READ = 'string rows = SwitchRowRules.positionsArg(k => Preferences.Default.Get(k, NetPauseFlags.rowAbsent(k)));';
  const iDecl = pf.indexOf(READ);
  const SEND = 'Utils.sendUiCommand(this, "window.setFlagsDevSafety", SafetyRules.devFlagsArg(xi, xs, xp, xc, xh, xw), rows);';
  const pushes = [...new Set([...(rd('Spixi/Pages/Dev/DevPage.xaml.cs') + DP).matchAll(/sendUiCommand\(this, "([^"]+)"/g)].map((m) => m[1]))].sort();
  const c4 = {
    read: iDecl > 0 && count(pf, 'string rows =') === 1 && count(DP, 'SwitchRowRules.positionsArg(') === 1,
    secondArg: count(pf, SEND) === 1 && pf.indexOf('string rows =') > 0 && pf.indexOf(SEND) > pf.indexOf('string rows =') && count(DP, '"window.setFlagsDevSafety"') === 1,
    noNewPush: JSON.stringify(pushes) === JSON.stringify(['setCaps', 'setLog', 'window.setContainerDev', 'window.setFlagsDev', 'window.setFlagsDevS20',
      'window.setFlagsDevS20G', 'window.setFlagsDevSafety', 'window.setFlagsDevV1', 'window.setFlashDev']),
  };
  ok(F(c4).length === 0, T + ' c4 pushFlagsDev reads the eight stored values (positionsArg: absent = the default of the row, a read that throws = 1) and passes them as the SECOND argument of the existing window.setFlagsDevSafety; no new push name (' + pushes.join(' ') + ') — failing: ' + JSON.stringify(F(c4)));

  /* c5 the rule file */
  const RU = rd('Spixi/Utils/SwitchRowRules.cs');
  const rowsM = /Rows = \{([^;]*)\};/.exec(RU);
  const pairs = rowsM ? [...rowsM[1].matchAll(/\("([a-z]+)", ([A-Za-z.]+)\)/g)].map((m) => [m[1], m[2]]) : [];
  const CSH = raw('scripts/csh/csh.csproj');
  const c5 = {
    pure: RU.length > 0 && !/using Microsoft\.Maui|using IXICore|Preferences\.|Logging\./.test(RU),
    names: JSON.stringify(pairs.map((p) => p[0])) === JSON.stringify(NAMES),
    keys: JSON.stringify(pairs.map((p) => p[1])) === JSON.stringify(KEYS) && !!rowsM && count(rowsM[1], '("') === 21, // renewkeys re-base: nine pairs; honesttick re-base: ten; train7 re-base: eleven
    csh: /<Compile Include="\.\.\/\.\.\/Spixi\/Utils\/SwitchRowRules\.cs" \/>/.test(CSH),
    tests: existsSync(join(root, 'scripts/csh/SwitchRowTests.cs')) && /\[TestClass\]\s*public class SwitchRowTests/.test(raw('scripts/csh/SwitchRowTests.cs')),
  };
  ok(F(c5).length === 0, T + ' c5 SwitchRowRules.cs is pure, its ONE table Rows pairs the eight names in the table order with the eight key consts in that order; the harness compiles it with SwitchRowTests — failing: ' + JSON.stringify(F(c5)));
}

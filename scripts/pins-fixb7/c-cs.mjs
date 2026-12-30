/* ==== fixb7 c-cs — the OneSignal row out of v1 (ruling 2405): the C# glue and the Developer row, as SOURCE TEXT ====
 * The rules run in the C# harness (scripts/csh/PushRowTests.cs: PushRowRules.cs and the PushRowFlags block, every row of the state
 * table of docs/contract-fixb7.md § 3); the built Settings page is pin c-row (behaviour). This module holds what neither reaches:
 * the glue in files compiled by the real build only (SettingsPage.xaml.cs, SNotificationPrefs.cs, Platforms/Android|iOS/
 * SPushService.cs) and the source of the Developer row. Text form: `stripCode` (comments out, string literals kept), whitespace
 * runs collapsed to one space where a statement is compared whole. A block is found by brace matching from the `{` after its
 * anchor; an anchor missing or doubled gives an empty extract and the row's keys are red (never a pass).
 *   c1 rules      — Spixi/Utils/PushRowRules.cs: `DefaultOn = false`; the five rules and the two texts, each the contract's
 *                   expression word for word (effective, preference `!switchOn || stored`, capGiven `supported && switchOn`,
 *                   verbTaken `switchOn`, optInAtStart `!switchOn && !stored`, RefusedLine, flagsLine); no `using` (no MAUI, no Core).
 *   c2 switch     — Spixi/Utils/SpixiFlags.cs, the class PushRowFlags: OnKey "flagPushRow"; On reads the state or read(); read()
 *                   logs ONE `Logging.info(flagsLine(state == 1))` inside the CompareExchange test; fromStore =
 *                   PushRowRules.effective(Get("devMode", false), Get(OnKey, -1)), a throw → DefaultOn; flagsLine → PushRowRules;
 *                   `PushRowFlags.read();` in init() right after `AddAgainFlags.read();` (the [FLAGS] line of every start);
 *                   NetPauseFlags.rowAbsent gives PushRowRules.DefaultOn for OnKey; the string "flagPushRow" in one file, once.
 *   c3 row        — SwitchRowRules.Rows ends with ("addagain", AddAgainFlags.OnKey), ("pushrow", PushRowFlags.OnKey), pushrow once;
 *                   src/shells/dev.html SWITCH_ROWS ends with the pushrow row after addagain, its label names flagPushRow,
 *                   "default OFF" and "next start"; SWITCH_ROWS and Rows have the same names in the same order;
 *                   scripts/pins-walkauto/a-auto.mjs NOT_AUTO holds pushrow.
 *   c4 getter     — SNotificationPrefs.cs: pushProviderEnabled = `{ get { return PushRowRules.preference(PushRowFlags.On,
 *                   pushProviderStored); } set { setBool(KEY_PUSH_PROVIDER, value); } }`; pushProviderStored = `{ get { return
 *                   getBool(KEY_PUSH_PROVIDER, true); } }` (read-only), the ONE `getBool(KEY_PUSH_PROVIDER` of the file; pushProviderStored
 *                   is named in Spixi/ only there (the declaration and the getter) and by the two start rules (Android 1, iOS 1).
 *   c5 cap + seed — SettingsPage.xaml.cs: `SPushService.pushProviderSupported()` stands twice, each inside
 *                   `if (PushRowRules.capGiven(SPushService.pushProviderSupported(), PushRowFlags.On))`, one guarding
 *                   `{ caps += ",pushProvider"; }`, the other the seed `{ Utils.sendUiCommand(this, "setNotifPushProvider", …); }`;
 *                   ",pushProvider" once in the file.
 *   c6 verb       — the `ixian:notifPushProvider:` branch begins with `if (!PushRowRules.verbTaken(PushRowFlags.On)) {
 *                   Logging.info(PushRowRules.RefusedLine); return; }`, before the store, the apply and the echo, which stand in that
 *                   order as at the base; the verb literal twice in the file (the test and the Substring).
 *   c7 Android    — Platforms/Android/SPushService.cs initialize(): ONE statement `if (SPIXI.PushRowRules.optInAtStart(SPIXI.PushRowFlags.On,
 *                   SPIXI.Meta.SNotificationPrefs.pushProviderStored)) applyPushProviderPreference();` after `isInitializing = true;`
 *                   and the consent line, before askPermission(); optInAtStart once in the file; the On branch of
 *                   applyPushProviderPreference still holds `if (!isInitialized) { initialize(); }` and initialize() still has
 *                   the latch right before that statement (so the nested call returns at once).
 *   c8 iOS        — Platforms/iOS/SPushService.cs initialize(): ONE statement `if (SPIXI.PushRowRules.optInAtStart(…))
 *                   MainThread.BeginInvokeOnMainThread(applyPushProviderPreference);` inside the RequestPermissionAsync
 *                   continuation, right after `isInitialized = true;`; optInAtStart once in the file; the apply's On branch is
 *                   `if (!isInitialized) { initialize(); } else { OneSignal.User.PushSubscription.OptIn(); }` as at the base.
 *   c9 users      — the uses of `PushRowFlags.On` over every .cs file of Spixi/ (comment-stripped; bin / obj skipped), an exact map:
 *                   SNotificationPrefs.cs 1, SettingsPage.xaml.cs 3, Android 1, iOS 1; SpixiFlags.cs 0 (its own class says `On`).
 * LIMITS: a tripwire against MISTAKES, not against an author who hides code. It reads text, not behaviour: the four glue files
 *   are compiled by the real build only (⚠ UNCOMPILED here); what the compiler, the OneSignal SDK or the WebView do with them is
 *   not seen. NOT seen: an alias or `using static` that renames a token; reflection; a `#define`; another caller of the cap or the
 *   seed under another name; a verb handled in another page (only SettingsPage's branch is read); code outside Spixi/. The order
 *   checks hold the named statements, not every path between them. The dev.html label is held by its three words, not whole.
 * Deliberate breaks (#802): scripts/pins-fixb7/breaks-c.mjs. */
import { readdirSync as readDir } from 'node:fs';

export default async function (h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const T = '★ fixb7 c';
  const raw = (f) => readFileSync(join(root, f), 'utf8');
  const rd = (f) => stripCode(raw(f));
  const nz = (s) => s.replace(/\s+/g, ' ').trim();
  const count = (t, s) => t.split(s).length - 1;
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const row = (id, text, keys) => ok(F(keys).length === 0, T + id + ' ' + text + ' — failing: ' + JSON.stringify(F(keys)));
  /* the brace-matched block after `sig` (the anchor must stand once, and only white space between it and the `{`); '' otherwise */
  const body = (t, sig, from = 0) => {
    if (from === 0 && count(t, sig) !== 1) return '';
    const i = t.indexOf(sig, from); if (i < 0) return '';
    const lead = /^\s*\{/.exec(t.slice(i + sig.length)); if (!lead) return '';
    const o = i + sig.length + lead[0].length - 1;
    let d = 0;
    for (let k = o; k < t.length; k++) {
      const c = t[k];
      if (c === '"' || c === "'") { k++; while (k < t.length && t[k] !== c) { if (t[k] === '\\') k++; k++; } continue; }
      if (c === '{') d++; else if (c === '}' && --d === 0) return t.slice(o, k + 1);
    }
    return '';
  };
  const at = (t, s) => t.indexOf(s);
  const csFiles = (dir = 'Spixi') => readDir(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === 'obj' || e.name === 'bin' || e.name === 'node_modules' ? [] : csFiles(dir + '/' + e.name)) : (/\.cs$/i.test(e.name) ? [dir + '/' + e.name] : []));
  const ALL = csFiles();
  const per = (re) => Object.fromEntries(ALL.map((f) => [f, (rd(f).match(re) || []).length]).filter(([, n]) => n > 0));
  const is = (o, want) => JSON.stringify(o) === JSON.stringify(want);

  const P_RU = 'Spixi/Utils/PushRowRules.cs', P_SF = 'Spixi/Utils/SpixiFlags.cs', P_SR = 'Spixi/Utils/SwitchRowRules.cs';
  const P_NP = 'Spixi/Meta/SNotificationPrefs.cs', P_SP = 'Spixi/Pages/Settings/SettingsPage.xaml.cs';
  const P_AND = 'Spixi/Platforms/Android/SPushService.cs', P_IOS = 'Spixi/Platforms/iOS/SPushService.cs';
  const RU = ALL.includes(P_RU) ? rd(P_RU) : '', SF = rd(P_SF), SR = rd(P_SR), NP = rd(P_NP), SP = rd(P_SP), AND = rd(P_AND), IOS = rd(P_IOS);
  const START = 'if (SPIXI.PushRowRules.optInAtStart(SPIXI.PushRowFlags.On, SPIXI.Meta.SNotificationPrefs.pushProviderStored)) ';

  /* c1 the rules */
  {
    const c1 = {
      found: RU.length > 0,
      defaultOff: count(RU, 'public const bool DefaultOn = false;') === 1,
      effective: RU.includes('public static bool effective(bool devMode, int stored) => devMode && (stored == 0 || stored == 1) ? stored == 1 : DefaultOn;'),
      preference: RU.includes('public static bool preference(bool switchOn, bool stored) => !switchOn || stored;'),
      capGiven: RU.includes('public static bool capGiven(bool supported, bool switchOn) => supported && switchOn;'),
      verbTaken: RU.includes('public static bool verbTaken(bool switchOn) => switchOn;'),
      optInAtStart: RU.includes('public static bool optInAtStart(bool switchOn, bool stored) => !switchOn && !stored;'),
      refusedLine: RU.includes('public const string RefusedLine = "SettingsPage: push provider verb refused, the row is out of this build";'),
      flagsLine: RU.includes('public static string flagsLine(bool on) => "[FLAGS] pushrow on=" + (on ? 1 : 0);'),
      pure: RU.length > 0 && !/^\s*using\s/m.test(RU),
    };
    row('1', 'PushRowRules.cs: DefaultOn = false and the contract\'s expressions word for word (effective, preference, capGiven, verbTaken, optInAtStart), the fixed RefusedLine and flagsLine; no using', c1);
  }

  /* c2 the switch block */
  {
    const i = SF.indexOf('public static class PushRowFlags');
    const j = i < 0 ? -1 : SF.indexOf('public static class ', i + 10);
    const cls = i < 0 ? '' : SF.slice(i, j < 0 ? SF.length : j);
    const init = body(SF, 'public static void init()');
    const readB = body(cls, 'internal static int read()');
    const c2 = {
      found: cls.length > 0 && count(SF, 'public static class PushRowFlags') === 1,
      key: cls.includes('public const string OnKey = "flagPushRow";') && ALL.filter((f) => rd(f).includes('"flagPushRow"')).length === 1 && count(SF, '"flagPushRow"') === 1,
      on: cls.includes('public static bool On => (System.Threading.Volatile.Read(ref state) >= 0 ? state : read()) == 1;') && cls.includes('private static int state = -1;'),
      oneLine: count(cls, 'Logging.') === 1 && nz(readB).includes('if (System.Threading.Volatile.Read(ref state) < 0 && System.Threading.Interlocked.CompareExchange(ref state, fromStore(), -1) == -1) { try { Logging.info(flagsLine(state == 1)); } catch (Exception) { } }'),
      fromStore: cls.includes('internal static int fromStore() { try { return PushRowRules.effective(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, -1)) ? 1 : 0; } catch (Exception) { return PushRowRules.DefaultOn ? 1 : 0; } }'),
      line: cls.includes('public static string flagsLine(bool on) => PushRowRules.flagsLine(on);') && ALL.filter((f) => rd(f).includes('"[FLAGS] pushrow')).length === 1 && count(RU, '"[FLAGS] pushrow') === 1,
      initRead: count(init, 'PushRowFlags.read();') === 1 && nz(init).includes('AddAgainFlags.read(); OpenFailFlags.read(); PushRowFlags.read();') && count(SF, 'PushRowFlags.read()') === 1,   // train7 re-base: OpenFailFlags.read(); of honesttick stands between (both init lines, honesttick first); rule unchanged
      rowAbsent: count(SF, 'public static int rowAbsent(string key) => key == PauseKey ? (NetPauseRules.DefaultOn ? 1 : 0) : key == PushRowFlags.OnKey ? (PushRowRules.DefaultOn ? 1 : 0) : 1;') === 1,
    };
    row('2', 'SpixiFlags.cs: the PushRowFlags block (flagPushRow, default OFF by PushRowRules.effective, a throwing store OFF, read once, ONE [FLAGS] pushrow line), read in init() right after AddAgainFlags.read(); rowAbsent gives the default OFF for flagPushRow', c2);
  }

  /* c3 the Developer row */
  {
    const rows = (/Rows = \{([\s\S]*?)\};/.exec(SR) || ['', ''])[1];
    const names = [...rows.matchAll(/\("([a-z0-9]+)", /g)].map((m) => m[1]);
    const dev = raw('src/shells/dev.html');
    const sw = (/const SWITCH_ROWS = \[([\s\S]*?)\n {2}\];/.exec(dev) || ['', ''])[1];
    const swRows = [...sw.matchAll(/\['([a-z0-9]+)', '((?:[^'\\]|\\.)*)'\]/g)].map((m) => [m[1], m[2]]);
    const last = swRows[swRows.length - 11] || ['', ''];
    const notAuto = (/const NOT_AUTO = \[([^\]]*)\]/.exec(raw('scripts/pins-walkauto/a-auto.mjs')) || ['', ''])[1];
    const c3 = {
      rowsEnd: nz(rows).endsWith('("addagain", AddAgainFlags.OnKey), ("openfail", OpenFailFlags.OnKey), ("pushrow", PushRowFlags.OnKey), ("agentlook", AgentLookFlags.OnKey), ("agentformat", AgentFormatFlags.OnKey), ("agentfield", AgentFieldFlags.OnKey), ("everythread", EveryThreadFlags.OnKey), ("agentthreads", AgentThreadFlags.OnKey), ("phonefont", PhoneFontFlags.OnKey), ("seennow", SeenNowFlags.Key), ("agentwork", AgentWorkFlags.WorkKey), ("albumgeo", AlbumGeoFlags.Key), ("avatarheal", AvatarHealFlags.OnKey)') && count(rows, '"pushrow"') === 1 && names.length === 21,   // train7 re-base: openfail (honesttick) tenth, pushrow eleventh; rule unchanged
      devLast: last[0] === 'pushrow' && (swRows[swRows.length - 12] || [''])[0] === 'openfail' && (swRows[swRows.length - 10] || [''])[0] === 'agentlook' && (swRows[swRows.length - 9] || [''])[0] === 'agentformat' && (swRows[swRows.length - 8] || [''])[0] === 'agentfield' && (swRows[swRows.length - 5] || [''])[0] === 'phonefont' && (swRows[swRows.length - 13] || [''])[0] === 'addagain' &&   /* train7 re-base: openfail (honesttick) between */ swRows.filter(([n]) => n === 'pushrow').length === 1,
      devLabel: last[1].includes('flagPushRow') && last[1].includes('default OFF') && last[1].includes('next start'),
      sameNames: JSON.stringify(swRows.map(([n]) => n)) === JSON.stringify(names),
      notAuto: /'pushrow'/.test(notAuto),
    };
    row('3', 'the tenth Developer row: SwitchRowRules.Rows ends with ("pushrow", PushRowFlags.OnKey) after addagain; dev.html SWITCH_ROWS ends with the pushrow row (flagPushRow, default OFF, next start), the same names as Rows; pins-walkauto NOT_AUTO holds pushrow', c3);
  }

  /* c4 the getter */
  {
    const c4 = {
      getter: nz(body(NP, 'public static bool pushProviderEnabled')) === '{ get { return PushRowRules.preference(PushRowFlags.On, pushProviderStored); } set { setBool(KEY_PUSH_PROVIDER, value); } }',
      stored: nz(body(NP, 'public static bool pushProviderStored')) === '{ get { return getBool(KEY_PUSH_PROVIDER, true); } }',
      oneRead: count(NP, 'getBool(KEY_PUSH_PROVIDER') === 1,
      storedReaders: is(per(/\bpushProviderStored\b/g), { [P_NP]: 2, [P_AND]: 1, [P_IOS]: 1 }),
    };
    row('4', 'SNotificationPrefs.cs: pushProviderEnabled reads PushRowRules.preference(PushRowFlags.On, pushProviderStored), its setter unchanged; pushProviderStored holds the ONE read of the key and is named elsewhere only by the two start rules', c4);
  }

  /* c5 the cap and the seed */
  {
    const COND = 'if (PushRowRules.capGiven(SPushService.pushProviderSupported(), PushRowFlags.On))';
    const blocks = [];
    for (let k = SP.indexOf(COND); k >= 0; k = SP.indexOf(COND, k + 1)) blocks.push(nz(body(SP, COND, k)));
    const c5 = {
      twoSupported: count(SP, 'SPushService.pushProviderSupported()') === 2 && count(SP, COND) === 2,
      cap: blocks.includes('{ caps += ",pushProvider"; }') && count(SP, '",pushProvider"') === 1,
      seed: blocks.includes('{ Utils.sendUiCommand(this, "setNotifPushProvider", SNotificationPrefs.pushProviderEnabled.ToString()); }'),
    };
    row('5', 'SettingsPage.xaml.cs: the cap ",pushProvider" and the seed setNotifPushProvider each only under PushRowRules.capGiven(SPushService.pushProviderSupported(), PushRowFlags.On); no other pushProviderSupported() test', c5);
  }

  /* c6 the verb */
  {
    const V = 'else if (current_url.StartsWith("ixian:notifPushProvider:", StringComparison.Ordinal))';
    const b = body(SP, V);
    const REF = 'if (!PushRowRules.verbTaken(PushRowFlags.On)) { Logging.info(PushRowRules.RefusedLine); return; }';
    const r = at(b, REF), w = at(b, 'SNotificationPrefs.pushProviderEnabled = status.Equals("on", StringComparison.Ordinal);');
    const a = at(b, 'SPushService.applyPushProviderPreference();'), e = at(b, 'Utils.sendUiCommand(this, "setNotifPushProvider", SNotificationPrefs.pushProviderEnabled.ToString());');
    const c6 = {
      found: b.length > 0 && count(SP, '"ixian:notifPushProvider:"') === 2,
      refusalFirst: nz(b).startsWith('{ ' + REF),
      beforeAll: r >= 0 && w > r && a > w && e > a,
      oneRefusal: count(SP, 'PushRowRules.verbTaken(') === 1 && count(SP, 'PushRowRules.RefusedLine') === 1,
    };
    row('6', 'SettingsPage.xaml.cs, the ixian:notifPushProvider: branch: with the switch OFF it logs PushRowRules.RefusedLine and returns FIRST — before the store, the apply and the echo (in that order, as at the base)', c6);
  }

  /* c7 the start rule, Android */
  {
    const init = body(AND, 'public static void initialize()');
    const apply = body(AND, 'public static void applyPushProviderPreference()');
    const on = body(apply, 'if (enabled)', apply.length ? apply.indexOf('if (enabled)') : -1);
    const s = at(init, START + 'applyPushProviderPreference();');
    const latch = at(init, 'isInitializing = true;'), consent = at(init, 'OneSignal.ConsentGiven = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled;');
    const c7 = {
      once: count(init, START + 'applyPushProviderPreference();') === 1 && count(AND, 'optInAtStart') === 1,
      afterLatch: latch >= 0 && s > latch,
      afterConsent: consent >= 0 && s > consent,
      beforeAsk: s >= 0 && at(init, 'askPermission();') > s,
      latchInOn: nz(on).includes('if (!isInitialized) { initialize(); }') && nz(init).includes('if (isInitializing || isInitialized) { return; } isInitializing = true; ' + START + 'applyPushProviderPreference();'),
    };
    row('7', 'Android SPushService.initialize(): the start rule calls applyPushProviderPreference() once, after isInitializing = true and the consent line, before the permission ask; its initialize() call returns at the latch', c7);
  }

  /* c8 the start rule, iOS */
  {
    const init = body(IOS, 'public static void initialize()');
    const cont = body(init, 'RequestPermissionAsync(true).ContinueWith(task =>', init.indexOf('RequestPermissionAsync(true).ContinueWith(task =>'));
    const apply = body(IOS, 'public static void applyPushProviderPreference()');
    const STMT = START + 'MainThread.BeginInvokeOnMainThread(applyPushProviderPreference);';
    const c8 = {
      once: count(IOS, STMT) === 1 && count(IOS, 'optInAtStart') === 1,
      inContinuation: cont.includes(STMT) && /isInitialized = true;\s*if \(SPIXI\.PushRowRules\.optInAtStart\(/.test(cont),
      applyOn: nz(apply).includes('if (enabled) { if (!isInitialized) { initialize(); } else { OneSignal.User.PushSubscription.OptIn(); }'),
    };
    row('8', 'iOS SPushService.initialize(): the start rule posts applyPushProviderPreference to the main thread once, inside the permission continuation right after isInitialized = true (the apply then opts in, never initialises)', c8);
  }

  /* c9 the users of the switch */
  {
    const c9 = {
      users: is(per(/\bPushRowFlags\s*\.\s*On\b(?!Key)/g), { [P_NP]: 1, [P_SP]: 3, [P_AND]: 1, [P_IOS]: 1 }),
    };
    row('9', 'PushRowFlags.On is read in Spixi/ exactly by the getter (1), SettingsPage (3: the cap, the seed, the verb) and the two start rules (1 each)', c9);
  }
}

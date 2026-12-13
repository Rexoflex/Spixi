/* The network pause in the background, the source pins and the rules — the deliberate-break runner (#802). BY HAND, not a pin and
 * not part of the smoke:
 *   node scripts/pins-bgpause/breaks-a.mjs [<break id> …]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and
 * `../Ixian-Core` linked beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in ONE
 * file (`find` must stand exactly once), the run, and the file is put back.
 *   kind 'pins' — `node scripts/run-pins.mjs --root <copy> pins-bgpause/a-cs`; a red row is read as its id (`★ bgpause <id> …`) and
 *                 the key list after `failing: `. PASS = the red rows AND their failing keys are exactly `red`. An edit of
 *                 src/shells/dev.html is followed by `node scripts/build-shells.mjs dev` in the copy (the pin reads the BUILT
 *                 shell); the source and the built file are both put back afterwards.
 *   kind 'csh'  — `node scripts/run-csh.mjs` in the copy; PASS = the red tests are exactly `red` (NetPauseTests.<name>) and no
 *                 other test is red. Every csh break mutates Spixi/Utils/NetPauseRules.cs.
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. A break that turns several rows red says so in `red`, with the reason in `why`. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = 'src/shells/dev.html', BUILT = 'Spixi/Resources/Raw/html/dev.html';
const MP = 'Spixi/MauiProgram.cs', RULES = 'Spixi/Utils/NetPauseRules.cs', ANDR = 'Spixi/Platforms/Android/NetPauseAndroid.cs';
const TM = 'Spixi/Data/TransferManager.cs', FL = 'Spixi/Utils/SpixiFlags.cs', RU = 'Spixi/Utils/SwitchRowRules.cs';
const DP = 'Spixi/Pages/Dev/DevPage.xaml.cs', NODE = 'Spixi/Meta/Node.cs', CSHP = 'scripts/csh/csh.csproj';
const A = ['pins-bgpause/a-cs'];
const GC = 'if (SPIXI.NetPauseFlags.Pause) SPIXI.NetPauseAndroid.Driver.onActivityCreate();';
const GR = 'if (SPIXI.NetPauseFlags.Pause) SPIXI.NetPauseAndroid.Driver.onResume();';
const GS = 'if (SPIXI.NetPauseFlags.Pause && !SPIXI.NetPauseAndroid.visible(activity)) SPIXI.NetPauseAndroid.Driver.onBackground("screen");';
const REG = 'android.OnApplicationCreate(app => { if (SPIXI.NetPauseFlags.Pause) SPIXI.NetPauseAndroid.Driver.onBackground("start"); });';
const SWITCH_PARSE = "const parts = String(w || '').split(',');\n      flagsDevRows = parts.length === SWITCH_ROWS.length && parts.every((x) => x === '0' || x === '1') ? parts.map((x) => x === '1') : null;";   // merge train 5: the idlefix spelling of the same test
const SWITCH_LABEL = "flagNetPause (default OFF; next start)";
/* the shell rows of a8c that read a row of the eight (seven before merge train 5): every key that needs the eight values to arrive */
const SEVEN = ['afterSafety', 'label', 'order', 'sevenAgain', 'sevenRows', 'states', 'tapSends1'];

const BREAKS = [
  /* ── a1 the hooks ── */
  { id: 'h1', kind: 'pins', pins: A, file: MP, why: 'the onResume line moved after Node.resume() (the network wakes before the pause is undone)',
    find: '                        ' + GR + '   // before Node.resume: the network back as it was\n                        Logging.info("Android OnResume - ensuring Node is running");\n                        App.isInForeground = true;\n                        Node.resume();',
    replace: '                        Logging.info("Android OnResume - ensuring Node is running");\n                        App.isInForeground = true;\n                        Node.resume();\n                        ' + GR,
    red: { a1: ['resumeBeforeNetwork', 'resumeSecond'] } },
  { id: 'h2', kind: 'pins', pins: A, file: MP, why: 'the onBackground("screen") line moved after BackgroundMemory.onPause() (no longer between, and no longer the memory call last)',
    find: '                        ' + GS + '   // the pause timer starts\n                        SPIXI.BackgroundMemory.onPause();   // MemoryFlags.MemCollect: one collection about 3 s into the background',
    replace: '                        SPIXI.BackgroundMemory.onPause();   // MemoryFlags.MemCollect: one collection about 3 s into the background\n                        ' + GS + '   // the pause timer starts',
    red: { a1: ['pauseBetweenAndLast'] } },
  { id: 'h3', kind: 'pins', pins: A, file: MP, why: 'the onActivityCreate hook loses its switch guard',
    find: GC, replace: 'SPIXI.NetPauseAndroid.Driver.onActivityCreate();',
    /* a1: the guarded line is gone and the file names the flag three times; a2: only two guarded lines remain to take out, so the OnCreate body and the file differ from the base */
    red: { a1: ['androidBlock', 'createAfterCancel', 'createOnce', 'onlyOurs'], a2: ['guardLines', 'onCreate', 'wholeFile'] } },
  { id: 'h4', kind: 'pins', pins: A, file: MP, why: 'the push-started node enters the background as "screen"',
    find: REG, replace: REG.replace('"start"', '"screen"'),
    /* a1: the "start" line is gone (screenOnce stays green: the OnPause line carries the visible guard, so the new "screen" line is not
       the OnPause form); a2: the registration line no longer matches, so the file differs from the base */
    red: { a1: ['androidBlock', 'registrationApart', 'startOnce'], a2: ['blankPair', 'registrationLine', 'wholeFile'] } },
  { id: 'h5', kind: 'pins', pins: A, file: MP, why: 'the OnCreate hook is called twice',
    find: '                        ' + GC, replace: '                        ' + GC + '\n                        ' + GC,
    /* a2: four guarded lines instead of three (the base file and body are still reached, every guard line is taken out) */
    red: { a1: ['androidBlock', 'createAfterCancel', 'createOnce', 'onlyOurs'], a2: ['guardLines'] } },
  { id: 'h6', kind: 'pins', pins: A, file: MP, why: 'the OnPause hook loses its visible(activity) guard (a pause while Spixi stays on screen in split screen)',
    find: GS, replace: GS.replace(' && !SPIXI.NetPauseAndroid.visible(activity)', ''),
    /* a1 only: the guarded OnPause line is gone; a2 takes either form out, so the OFF path is still the base */
    red: { a1: ['androidBlock', 'onlyOurs', 'pauseBetweenAndLast', 'screenOnce'] } },
  /* ── a2 the switch-OFF path ── */
  { id: 'o1', kind: 'pins', pins: A, file: MP, why: 'an old line of OnPause changed (the flag set to true)',
    find: 'App.isInForeground = false;', replace: 'App.isInForeground = true;',
    red: { a2: ['onPause', 'wholeFile'] } },
  { id: 'o2', kind: 'pins', pins: A, file: MP, why: 'a line outside the handlers changed (the low-memory log text)',
    find: 'Logging.warn("Android OnApplicationLowMemory");', replace: 'Logging.warn("Android OnApplicationLowMemory!");',
    red: { a2: ['wholeFile'] } },
  { id: 'o3', kind: 'pins', pins: A, file: MP, why: 'an old line of OnResume dropped (the keep-alive flag)',
    find: '                        PresenceList.forceSendKeepAlive = true;\n', replace: '',
    red: { a1: ['resumeBeforeNetwork'], a2: ['onResume', 'wholeFile'] } },
  /* ── a3 the calls that must not be made ── */
  { id: 'c1', kind: 'pins', pins: A, file: ANDR, why: 'NetworkUtils.isolate() added to pauseClients',
    find: 'public void pauseClients() => NetworkClientManager.pause();', replace: 'public void pauseClients() { NetworkClientManager.pause(); NetworkUtils.isolate(); }',
    red: { a3: ['NetPauseAndroid.cs: isolate('], a9: ['pauseClients'] } },
  { id: 'c2', kind: 'pins', pins: A, file: ANDR, why: 'a stop of the pending-message processor added',
    find: 'private static int count(Func<int> read)', replace: 'private static void z() { PendingMessageProcessor.stop(); }\n    private static int count(Func<int> read)',
    red: { a3: ['NetPauseAndroid.cs: .stop( / .start(', 'NetPauseAndroid.cs: pendingMessageProcessor'] } },
  { id: 'c3', kind: 'pins', pins: A, file: NODE, why: 'the body of Node.pause() changed (one more call)',
    find: '                IxianHandler.localStorage?.flush();\n                storage?.sleep();', replace: '                IxianHandler.localStorage?.flush();\n                IxianHandler.localStorage?.flush();\n                storage?.sleep();',
    red: { a3: ['nodePause'] } },
  { id: 'c4', kind: 'pins', pins: A, file: RULES, why: 'a Node call in the rules',
    find: 'private static void quiet(Action effect) { try { effect(); } catch (Exception) { } }', replace: 'private static void quiet(Action effect) { try { effect(); Node.pause(); } catch (Exception) { } }',
    red: { a3: ['NetPauseRules.cs: Node.'] } },
  { id: 'c5', kind: 'pins', pins: A, file: FL, why: 'a NetworkServer call in the switch block',
    find: 'internal static int read() { try { return NetPauseRules.effective(', replace: 'internal static int read() { try { NetworkServer.pause(); return NetPauseRules.effective(',
    red: { a3: ['SpixiFlags.cs NetPauseFlags: NetworkServer'] } },
  /* ── a4 the compile guard ── */
  { id: 'g1', kind: 'pins', pins: A, file: RU, why: 'a shared file uses NetPauseAndroid outside #if ANDROID',
    find: '    /** The rows in the order of the positions argument', replace: '    internal static void zz() { SPIXI.NetPauseAndroid.Driver.onResume(); }\n\n    /** The rows in the order of the positions argument',
    red: { a4: ['usesInsideAndroid'] } },
  { id: 'g2', kind: 'pins', pins: A, file: MP, why: 'the #if ANDROID of the lifecycle block is not Android any more',
    find: '#if ANDROID\n                events.AddAndroid(android =>', replace: '#if WINDOWS\n                events.AddAndroid(android =>',
    red: { a1: ['androidBlock'], a2: ['wholeFile'], a4: ['usesInsideAndroid'] } },
  { id: 'g3', kind: 'pins', pins: A, file: RU, why: 'a shared file uses NetPauseAndroid in the #else part of #if ANDROID',
    find: '    /** The rows in the order of the positions argument', replace: '#if ANDROID\n#else\n    internal static void zz() { SPIXI.NetPauseAndroid.Driver.onResume(); }\n#endif\n\n    /** The rows in the order of the positions argument',
    red: { a4: ['usesInsideAndroid'] } },
  { id: 'g4', kind: 'pins', pins: A, file: CSHP, why: 'the harness project compiles the Android file',
    find: '<Compile Include="../../Spixi/Utils/NetPauseRules.cs" />', replace: '<Compile Include="../../Spixi/Utils/NetPauseRules.cs" /><Compile Include="../../Spixi/Platforms/Android/NetPauseAndroid.cs" />',
    red: { a4: ['cshNotAndroid'] } },
  { id: 'g5', kind: 'pins', pins: A, file: RULES, why: 'the rules file takes an IXICore using',
    find: 'using System;\n\nnamespace SPIXI;', replace: 'using System;\nusing IXICore;\n\nnamespace SPIXI;',
    red: { a4: ['rulesPure', 'rulesUsingsSystemOnly'] } },
  { id: 'g6', kind: 'pins', pins: A, file: ANDR, why: 'visible() reads a throw as "on screen" (no pause at all on an odd device)',
    find: '(a.IsInMultiWindowMode || a.IsInPictureInPictureMode); } catch (Exception) { return false; }', replace: '(a.IsInMultiWindowMode || a.IsInPictureInPictureMode); } catch (Exception) { return true; }',
    red: { a9: ['visible'] } },
  /* ── a5 the dev fence ── */
  { id: 'f1', kind: 'pins', pins: A, file: RULES, why: 'the log of the driver stands outside #if SPIXI_DEV_COEXIST',
    find: '#if SPIXI_DEV_COEXIST\n        quiet(() => fx.log(', replace: '#if DEBUG\n        quiet(() => fx.log(',
    red: { a5: ['driverLogFenced', 'literalsFenced'] } },
  { id: 'f2', kind: 'pins', pins: A, file: ANDR, why: 'the log body outside the fence is not empty',
    find: 'public void log(string line) { }', replace: 'public void log(string line) { Logging.info(line); }',
    red: { a5: ['androidLoggingFenced', 'androidOutsideEmpty'] } },
  /* ── a6 the transfer read ── */
  { id: 't1', kind: 'pins', pins: A, file: TM, why: 'a second stamp of lastSentPacketAt',
    find: '            Volatile.Write(ref lastSentPacketAt, Clock.getTimestamp());', replace: '            Volatile.Write(ref lastSentPacketAt, Clock.getTimestamp());\n            Volatile.Write(ref lastSentPacketAt, Clock.getTimestamp());',
    red: { a6: ['oneWrite'] } },
  { id: 't2', kind: 'pins', pins: A, file: TM, why: 'the stamp is taken before the transfer is found',
    find: '            if (transfer == null)\n                return false;\n            Volatile.Write(ref lastSentPacketAt, Clock.getTimestamp());', replace: '            Volatile.Write(ref lastSentPacketAt, Clock.getTimestamp());\n            if (transfer == null)\n                return false;',
    red: { a6: ['writeInSend'] } },
  { id: 't3', kind: 'pins', pins: A, file: TM, why: 'the incoming list is read outside its lock',
    find: 'lock (incomingTransfers) return Math.Max(', replace: 'return Math.Max(',
    red: { a6: ['underLock', 'wholeBody'] } },
  { id: 't5', kind: 'pins', pins: A, file: TM, why: 'lastTransferActivity takes the OLDER stamp (Math.Min: with no open incoming transfer the read is 0, so a send never holds the pause off)',
    find: 'lock (incomingTransfers) return Math.Max(', replace: 'lock (incomingTransfers) return Math.Min(',
    red: { a6: ['wholeBody'] } },
  { id: 't4', kind: 'pins', pins: A, file: TM, why: 'a second new field beside lastSentPacketAt',
    find: 'private static long lastSentPacketAt = 0;', replace: 'private static long lastSentPacketAt = 0; private static long lastSentPacketAt2 = 0;',
    red: { a6: ['oneField'] } },
  /* ── a7 the switch block ── */
  { id: 'd1', kind: 'pins', pins: A, file: RULES, why: 'DefaultOn = true (the switch is ON without a stored value)',
    find: 'public const bool DefaultOn = false;', replace: 'public const bool DefaultOn = true;',
    red: { a7: ['defaultOff'] } },
  { id: 'd2', kind: 'pins', pins: A, file: FL, why: 'an absent key reads 1',
    find: 'Preferences.Default.Get(PauseKey, -1)', replace: 'Preferences.Default.Get(PauseKey, 1)',
    red: { a7: ['readsAbsentAsMinusOne', 'readsThroughRule'] } },
  { id: 'd3', kind: 'pins', pins: A, file: FL, why: 'the key string changed',
    find: 'public const string PauseKey = "flagNetPause";', replace: 'public const string PauseKey = "flagNetPauseX";',
    red: { a7: ['keyConst', 'keyOnlyHere'] } },
  /* ── a8 the Developer row ── */
  { id: 'r1', kind: 'pins', pins: A, file: RU, why: 'the netpause row is gone from the table',
    /* renewkeys re-base: the table ends with the netpause pair, then the addagain pair; the netpause pair (with its comma) is cut out, the addagain pair stays */
    /* honesttick re-base: the openfail pair follows the addagain pair; the cut is the same (the netpause pair with its comma) */
    find: '\n        ("netpause", NetPauseFlags.PauseKey),\n        ("addagain", AddAgainFlags.OnKey),\n', replace: '\n        ("addagain", AddAgainFlags.OnKey),\n',
    red: { a8: ['tableLast', 'tableOnce'] } },
  { id: 'r2', kind: 'pins', pins: A, file: DP, why: 'DevPage reads an absent network pause row as ON',
    find: 'Preferences.Default.Get(k, NetPauseFlags.rowAbsent(k))', replace: 'Preferences.Default.Get(k, 1)',
    red: { a8: ['readerRowAbsent'] } },
  { id: 'r3', kind: 'pins', pins: A, file: SRC, why: 'the six-value parse of the second argument put back',
    find: SWITCH_PARSE, replace: "const r = /^([01]),([01]),([01]),([01]),([01]),([01])$/.exec(String(w || ''));\n      flagsDevRows = r ? r.slice(1).map((x) => x === '1') : null;",
    /* a8b: both shells lose the SWITCH_ROWS.length parse and take the six-value grammar back; a8c: eight values give no row, six values give six rows */
    red: { a8b: ['built.noSixGrammar', 'built.parseLength', 'src.noSixGrammar', 'src.parseLength'], a8c: [...SEVEN, 'sixEightBadNone'] } },
  { id: 'r4', kind: 'pins', pins: A, file: SRC, why: 'the netpause row label does not name its key',
    find: SWITCH_LABEL, replace: '(default OFF; next start)',
    red: { a8b: ['built.label', 'src.label'], a8c: ['label'] } },
  { id: 'r5', kind: 'pins', pins: A, file: SRC, why: 'the netpause row is gone from the dev shell',
    find: "    ['netpause', 'Android: pause the network 10 s after the app leaves the screen — flagNetPause (default OFF; next start)'],\n", replace: '',
    red: { a8b: ['built.label', 'built.names', 'src.label', 'src.names'], a8c: [...SEVEN, 'sixEightBadNone'] } },
  /* ── a9 the Android effects, member by member ── */
  { id: 'n1', kind: 'pins', pins: A, file: ANDR, why: 'pauseClients pauses the stream manager',
    find: 'public void pauseClients() => NetworkClientManager.pause();', replace: 'public void pauseClients() => StreamClientManager.pause();',
    red: { a9: ['pauseClients'] } },
  { id: 'n2', kind: 'pins', pins: A, file: ANDR, why: 'pauseStream pauses the client manager',
    find: 'public void pauseStream() => StreamClientManager.pause();', replace: 'public void pauseStream() => NetworkClientManager.pause();',
    red: { a9: ['pauseStream'] } },
  { id: 'n3', kind: 'pins', pins: A, file: ANDR, why: 'resumeClients pauses instead of resuming',
    find: 'public void resumeClients() => NetworkClientManager.resume();', replace: 'public void resumeClients() => NetworkClientManager.pause();',
    red: { a9: ['resumeClients'] } },
  { id: 'n4', kind: 'pins', pins: A, file: ANDR, why: 'resumeStream pauses the stream manager (nothing resumes it)',
    find: 'public void resumeStream() => StreamClientManager.resume();', replace: 'public void resumeStream() => StreamClientManager.pause();',
    red: { a9: ['resumeStream'] } },
  { id: 'n5', kind: 'pins', pins: A, file: ANDR, why: 'gate reads the two gates swapped',
    find: 'forced ? CoreConfig.requestPresenceForcedTimeout : CoreConfig.requestPresenceTimeout;', replace: 'forced ? CoreConfig.requestPresenceTimeout : CoreConfig.requestPresenceForcedTimeout;',
    red: { a9: ['gate'] } },
  { id: 'n6', kind: 'pins', pins: A, file: ANDR, why: 'setGate writes the two gates swapped',
    find: 'if (forced) CoreConfig.requestPresenceForcedTimeout = value; else CoreConfig.requestPresenceTimeout = value;', replace: 'if (forced) CoreConfig.requestPresenceTimeout = value; else CoreConfig.requestPresenceForcedTimeout = value;',
    red: { a9: ['setGate'] } },
  { id: 'n7', kind: 'pins', pins: A, file: ANDR, why: 'nowMs reads a clock that stops in deep sleep',
    find: 'global::Android.OS.SystemClock.ElapsedRealtime()', replace: 'Environment.TickCount64',
    red: { a9: ['nowMs'] } },
  { id: 'n8', kind: 'pins', pins: A, file: ANDR, why: 'arm(-1) fires the timer at once instead of stopping it',
    find: 'ms < 0 ? Timeout.Infinite : ms', replace: 'ms < 0 ? 0 : ms',
    red: { a9: ['arm'] } },
  { id: 'n9', kind: 'pins', pins: A, file: ANDR, why: 'the timer callback is not onTimer',
    find: '_ => Driver.onTimer()', replace: '_ => Driver.onResume()',
    red: { a9: ['arm'] } },
  { id: 'n10', kind: 'pins', pins: A, file: ANDR, why: 'callActive is always false (a call never holds the pause off)',
    find: '=> VoIP.VoIPManager.currentCallInitiated != 0 || VoIP.VoIPManager.currentCallStartedTime > 0;', replace: '=> false;',
    red: { a9: ['callActive'] } },
  { id: 'n11', kind: 'pins', pins: A, file: ANDR, why: 'transferActive ignores the transfer read',
    find: 'TransferManager.lastTransferActivity(), Clock.getTimestamp()', replace: '0, Clock.getTimestamp()',
    red: { a9: ['transferActive'] } },
  { id: 'n12', kind: 'pins', pins: A, file: ANDR, why: 'connected counts only the client manager (no sweep for a stream socket)',
    find: ' + count(() => StreamClientManager.getConnectedClients().Length)', replace: '',
    red: { a9: ['connected'] } },
  { id: 'n13', kind: 'pins', pins: A, file: ANDR, why: 'a socket count that throws counts as 1',
    find: 'return read(); } catch (Exception) { return 0; }', replace: 'return read(); } catch (Exception) { return 1; }',
    red: { a9: ['countHelper'] } },
  { id: 'n14', kind: 'pins', pins: A, file: ANDR, why: 'the fenced log writes at warn level',
    find: 'public void log(string line) => Logging.info(line);', replace: 'public void log(string line) => Logging.warn(line);',
    red: { a9: ['log'] } },
  { id: 'n15', kind: 'pins', pins: A, file: ANDR, why: 'the driver field is not readonly',
    find: 'internal static readonly NetPauseDriver Driver', replace: 'internal static NetPauseDriver Driver',
    red: { a9: ['driver'] } },
  { id: 'n16', kind: 'pins', pins: A, file: ANDR, why: 'an explicit interface member beside the public one (the driver calls the empty one)',
    find: 'public void pauseClients() => NetworkClientManager.pause();', replace: 'public void pauseClients() => NetworkClientManager.pause(); void INetPauseEffects.pauseClients() { }',
    red: { a9: ['noExplicit'] } },
  /* ── the rules, executed (csh NetPauseTests; each mutates NetPauseRules.cs) ── */
  { id: 'k1', kind: 'csh', file: RULES, why: 'the undo skips resumeStream',
    find: 'quiet(fx.resumeClients); quiet(fx.resumeStream);', replace: 'quiet(fx.resumeClients);',
    /* every test that reads the whole undo sequence */
    red: ['a_hold_while_paused_undoes', 'a_second_background_entry_starts_a_new_stamp', 'activity_create_at_30_s_keeps_a_start_entry_for_the_thaw', 'activity_create_at_N_keeps_a_start_entry_for_the_thaw',
      'activity_create_keeps_an_overdue_start_entry_for_the_thaw', 'activity_create_while_paused_stays_paused_until_onResume',
      'no_public_method_throws_when_every_effect_throws', 'pause_after_N_gates_then_both_managers', 'return_after_an_unpause_during_the_hold_no_thaw',
      'return_long_after_the_last_hold_run_thaws', 'return_undoes_both_when_pauseStream_threw', 'return_undoes_both_when_setGate_threw_once',
      'thaw_at_the_return_pauses_then_undoes', 'activity_create_with_a_clock_that_throws_keeps_a_paused_start_entry'] },
  { id: 'k2', kind: 'csh', file: RULES, why: 'the undo restores only one gate (the plain one stays shut)',
    find: 'put(true, savedForced) & put(false, savedPlain)', replace: 'put(true, savedForced)',
    /* every test that reads the whole undo sequence or the plain gate after a return */
    red: ['a_gate_read_of_max_is_never_saved', 'a_hold_while_paused_undoes', 'a_restore_that_threw_keeps_the_saved_values', 'a_second_background_entry_starts_a_new_stamp',
      'activity_create_at_30_s_keeps_a_start_entry_for_the_thaw', 'activity_create_at_N_keeps_a_start_entry_for_the_thaw',
      'activity_create_keeps_an_overdue_start_entry_for_the_thaw', 'activity_create_while_paused_stays_paused_until_onResume', 'gates_saved_once_per_pause', 'pause_after_N_gates_then_both_managers',
      'return_after_an_unpause_during_the_hold_no_thaw', 'return_long_after_the_last_hold_run_thaws', 'return_undoes_both_when_pauseStream_threw',
      'return_undoes_both_when_setGate_threw_once', 'thaw_at_the_return_pauses_then_undoes', 'activity_create_with_a_clock_that_throws_keeps_a_paused_start_entry'] },
  { id: 'k3', kind: 'csh', file: RULES, why: 'step pauses before WaitMs (the Wait row is gone)',
    find: ' bgMs < WaitMs ? NetPauseStep.Wait :', replace: '',
    red: ['no_pause_before_N', 'step_table_row_by_row'] },
  { id: 'k4', kind: 'csh', file: RULES, why: 'a hold no longer blocks the pause (only a paused hold acts)',
    find: 'hold ? (paused ? NetPauseStep.Unpause : NetPauseStep.Hold)', replace: 'hold && paused ? NetPauseStep.Unpause',
    /* the return tests of a call / transfer hold: the timer pauses during the hold, so the return undoes it */
    red: ['a_call_holds_the_pause_off', 'a_transfer_holds_the_pause_off', 'return_during_a_call_no_thaw', 'return_during_a_transfer_no_thaw',
      'return_long_after_the_last_hold_run_thaws', 'step_table_row_by_row', 'activity_create_after_a_hold_run_keeps_the_start_entry'] },
  { id: 'k5', kind: 'csh', file: RULES, why: 'a hold while paused no longer undoes',
    find: 'hold ? (paused ? NetPauseStep.Unpause : NetPauseStep.Hold)', replace: 'hold ? NetPauseStep.Hold',
    red: ['a_hold_while_paused_undoes', 'return_after_an_unpause_during_the_hold_no_thaw', 'step_table_row_by_row'] },
  { id: 'k6', kind: 'csh', file: RULES, why: 'the thaw rule is off (thaw returns false)',
    find: 'inBg && !paused && !hold && bgMs >= WaitMs && sinceLastRunMs >= WaitMs + ThawSlackMs;', replace: 'false;',
    red: ['activity_create_at_30_s_keeps_a_start_entry_for_the_thaw', 'activity_create_at_N_keeps_a_start_entry_for_the_thaw', 'activity_create_keeps_an_overdue_start_entry_for_the_thaw',
      'return_long_after_the_last_hold_run_thaws', 'thaw_at_the_return_pauses_then_undoes', 'thaw_rule'] },
  { id: 'k11', kind: 'csh', file: RULES, why: 'the thaw rule ignores a hold (a return during a call or a transfer pauses every socket)',
    find: 'inBg && !paused && !hold && bgMs', replace: 'inBg && !paused && bgMs',
    red: ['return_after_an_unpause_during_the_hold_no_thaw', 'return_during_a_call_no_thaw', 'return_during_a_transfer_no_thaw', 'thaw_rule'] },
  { id: 'k12', kind: 'csh', file: RULES, why: 'the thaw slack is gone (a timer that is only due, not late, thaws)',
    find: 'sinceLastRunMs >= WaitMs + ThawSlackMs', replace: 'sinceLastRunMs >= WaitMs',
    red: ['return_10_5_s_after_the_entry_before_the_timer_no_thaw', 'thaw_rule'] },
  { id: 'k13', kind: 'csh', file: RULES, why: 'onResume does not read the holds (the driver passes no hold to the thaw rule)',
    find: 'inBg && !paused && holds(out _)', replace: 'false',
    red: ['return_after_an_unpause_during_the_hold_no_thaw', 'return_during_a_call_no_thaw', 'return_during_a_transfer_no_thaw'] },
  { id: 'k14', kind: 'csh', file: RULES, why: 'a timer run in the background does not stamp lastRun (a timer on time reads as late)',
    find: '{ lastRun = since + bg; arm(', replace: '{ arm(',
    red: ['return_long_after_the_last_hold_run_thaws'] },
  { id: 'k15', kind: 'csh', file: RULES, why: 'an activity create cancels every background entry (also a screen entry and a pause)',
    find: 'if (inBg && entry == "start" && !paused && ago(since) < NetPauseRules.WaitMs) inBg = false;', replace: 'inBg = false;',
    red: ['activity_create_after_a_screen_entry_keeps_the_timer', 'activity_create_at_30_s_keeps_a_start_entry_for_the_thaw', 'activity_create_at_N_keeps_a_start_entry_for_the_thaw',
      'activity_create_keeps_an_overdue_start_entry_for_the_thaw', 'activity_create_while_paused_stays_paused_until_onResume', 'activity_create_after_a_hold_run_keeps_the_start_entry', 'activity_create_with_a_clock_that_throws_keeps_a_paused_start_entry'] },
  { id: 'k20', kind: 'csh', file: RULES, why: 'an activity create cancels an overdue push-started entry (the thaw at OnResume cannot run)',
    find: ' && !paused && ago(since) < NetPauseRules.WaitMs) inBg = false;', replace: ' && !paused) inBg = false;',
    red: ['activity_create_at_30_s_keeps_a_start_entry_for_the_thaw', 'activity_create_at_N_keeps_a_start_entry_for_the_thaw',
      'activity_create_keeps_an_overdue_start_entry_for_the_thaw', 'activity_create_after_a_hold_run_keeps_the_start_entry'] },
  { id: 'k21', kind: 'csh', file: RULES, why: 'an activity create cancels a start entry only at age 0 (the age cutoff `< 1`: a create 1 ms before WaitMs keeps it)',
    find: 'ago(since) < NetPauseRules.WaitMs)', replace: 'ago(since) < 1)',
    red: ['activity_create_1_ms_before_N_cancels_a_start_entry'] },
  { id: 'k22', kind: 'csh', file: RULES, why: 'an activity create cancels a start entry up to 60 s old (the age cutoff `< 60_000`: an overdue entry at WaitMs or 30 s gets no thaw)',
    find: 'ago(since) < NetPauseRules.WaitMs)', replace: 'ago(since) < 60_000)',
    red: ['activity_create_at_30_s_keeps_a_start_entry_for_the_thaw', 'activity_create_at_N_keeps_a_start_entry_for_the_thaw', 'activity_create_after_a_hold_run_keeps_the_start_entry'] },
  { id: 'k23', kind: 'csh', file: RULES, why: 'an activity create cancels a start entry of exactly WaitMs (the age cutoff `<=`)',
    find: 'ago(since) < NetPauseRules.WaitMs)', replace: 'ago(since) <= NetPauseRules.WaitMs)',
    red: ['activity_create_at_N_keeps_a_start_entry_for_the_thaw'] },
  { id: 'k24', kind: 'csh', file: RULES, why: 'the age of the start entry is counted from the last timer run, not from the entry (a create after a hold run cancels an old entry)',
    find: 'ago(since) < NetPauseRules.WaitMs)', replace: 'ago(lastRun) < NetPauseRules.WaitMs)',
    red: ['activity_create_after_a_hold_run_keeps_the_start_entry'] },
  { id: 'k25', kind: 'csh', file: RULES, why: 'an activity create ignores the pause (with a clock read that throws, a paused start entry leaves the background)',
    find: 'entry == "start" && !paused && ago(since)', replace: 'entry == "start" && ago(since)',
    red: ['activity_create_with_a_clock_that_throws_keeps_a_paused_start_entry'] },
  { id: 'k16', kind: 'csh', file: RULES, why: 'a second background entry keeps the first stamp (the old since)',
    find: 'lastRun = since = fx.nowMs();', replace: 'lastRun = since = since == 0 ? fx.nowMs() : since;',
    red: ['a_second_background_entry_starts_a_new_stamp'] },
  { id: 'k17', kind: 'csh', file: RULES, why: 'a gate restore that threw still clears held (no retry; the next pause saves again)',
    find: 'if (held) held = !(put(true, savedForced) & put(false, savedPlain));', replace: 'if (held) { put(true, savedForced); put(false, savedPlain); } held = false;',
    red: ['a_restore_that_threw_keeps_the_saved_values', 'return_undoes_both_when_setGate_threw_once'] },
  { id: 'k18', kind: 'csh', file: RULES, why: 'a gate read of int.MaxValue is saved as the old value',
    find: 'if (f != int.MaxValue) savedForced = f;', replace: 'savedForced = f;',
    red: ['a_gate_read_of_max_is_never_saved'] },
  { id: 'k19', kind: 'csh', file: RULES, why: 'the pause saves the gates again while they are held',
    find: 'if (!held) quiet(() => { int f', replace: 'if (true) quiet(() => { int f',
    red: ['a_restore_that_threw_keeps_the_saved_values'] },
  { id: 'k7', kind: 'csh', file: RULES, why: 'the sweep runs with connected == 0',
    find: 'connected > 0 ? NetPauseStep.Sweep', replace: 'connected >= 0 ? NetPauseStep.Sweep',
    red: ['step_table_row_by_row', 'sweep_only_with_a_socket'] },
  { id: 'k8', kind: 'csh', file: RULES, why: 'onResume puts the gates back but leaves paused true',
    find: '        paused = false;\n', replace: '',
    /* every test that reads Paused after an undo, or a later pause that a stuck `paused` turns into a sweep */
    red: ['a_gate_read_of_max_is_never_saved', 'a_hold_while_paused_undoes', 'a_second_background_entry_starts_a_new_stamp',
      'activity_create_at_30_s_keeps_a_start_entry_for_the_thaw', 'activity_create_at_N_keeps_a_start_entry_for_the_thaw',
      'activity_create_keeps_an_overdue_start_entry_for_the_thaw', 'activity_create_while_paused_stays_paused_until_onResume', 'no_public_method_throws_when_every_effect_throws', 'pause_after_N_gates_then_both_managers',
      'return_after_an_unpause_during_the_hold_no_thaw', 'return_long_after_the_last_hold_run_thaws', 'return_undoes_both_when_pauseStream_threw',
      'return_undoes_both_when_setGate_threw_once', 'thaw_at_the_return_pauses_then_undoes'] },
  { id: 'k9', kind: 'csh', file: RULES, why: 'effective gives ON for an absent key',
    find: '? stored == 1 : DefaultOn;', replace: '? stored == 1 : (stored == -1 || DefaultOn);',
    red: ['switch_rule_default_off'] },
  { id: 'k10', kind: 'csh', file: RULES, why: 'a transfer 30 s quiet still runs (boundary `<=`)',
    find: 'now - lastActivity < TransferQuietSeconds', replace: 'now - lastActivity <= TransferQuietSeconds',
    red: ['transfer_rule'] },
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks-a: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + BREAKS.map((b) => b.id).join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'bgpause-break-'));
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const copy = join(top, 'spixi');
mkdirSync(copy);
{
  const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
  if (list.status !== 0) { console.error('git ls-files failed: ' + list.stderr); process.exit(2); }
  for (const rel of list.stdout.toString('utf8').split('\0').filter(Boolean)) {
    if (rel === 'node_modules' || rel.startsWith('node_modules/')) continue;
    const src = join(tree, rel);
    if (!existsSync(src)) continue;
    mkdirSync(dirname(join(copy, rel)), { recursive: true });
    copyFileSync(src, join(copy, rel));
  }
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
}
const run = (args) => spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* → { '<row id>': [failing keys, sorted] } of the red rows; throws when the run printed no RESULT line */
function runPins(pins) {
  const r = run(['scripts/run-pins.mjs', '--root', copy, ...pins]);
  const out = String(r.stdout || '');
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  const red = {};
  let rows = 0;
  for (const m of out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)) {
    rows += 1;
    if (m[1] === '✓') continue;
    const id = (/^★ bgpause (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
    let keys = ['<no key list>'];
    try { keys = JSON.parse((/failing: (\[[^\]]*\])/.exec(m[2]) || [])[1]); } catch (e) { /* keeps the marker */ }
    red[id] = keys.slice().sort();
  }
  return { red, rows };
}
/* → the red test names of NetPauseTests, sorted, and every other red line */
function runCsh() {
  const r = run(['scripts/run-csh.mjs']);
  const out = String(r.stdout || '') + String(r.stderr || '');
  const m = /CSH pass=(\d+) fail=(\d+)/.exec(out);
  if (!m) throw new Error('the harness did not run: ' + out.slice(-800));
  const lines = [...out.matchAll(/^ {2}✗ (.*)$/gmu)].map((x) => x[1]);
  const mine = lines.map((l) => (/^NetPauseTests\.(\w+)/.exec(l) || [])[1]).filter(Boolean).sort();
  return { mine, others: lines.filter((l) => !/^NetPauseTests\./.test(l)), pass: Number(m[1]), fail: Number(m[2]) };
}
/* the dev shell is rebuilt from the copy's source (the pin reads the built file) */
function buildDev() {
  const r = run(['scripts/build-shells.mjs', 'dev']);
  if (r.status !== 0) throw new Error('build-shells dev failed (exit ' + r.status + '): ' + (String(r.stderr) + String(r.stdout)).slice(-600));
}
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));

let controlOk = true;
{
  const notes = [];
  try {
    if (selected.some((b) => b.kind === 'pins')) { const c = runPins(A); notes.push(A.join(' + ') + ': ' + c.rows + ' rows, ' + Object.keys(c.red).length + ' red'); if (Object.keys(c.red).length || !c.rows) controlOk = false; }
    if (selected.some((b) => b.kind === 'csh')) { const c = runCsh(); notes.push('csh: pass=' + c.pass + ' fail=' + c.fail); if (c.fail) controlOk = false; }
  } catch (e) { controlOk = false; notes.push('ERROR ' + e.message); }
  console.log((controlOk ? 'CONTROL: ' : 'CONTROL FAILED: ') + notes.join(' · '));
}

let good = 0;
for (const b of selected) {
  const file = join(copy, b.file);
  const text = readFileSync(file, 'utf8');
  const shell = b.file === SRC;
  const builtText = shell ? readFileSync(join(copy, BUILT)) : null;
  let verdict, pass = false;
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file + ' (must be exactly once)');
    writeFileSync(file, text.split(b.find).join(b.replace));
    if (shell) buildDev();
    if (b.kind === 'csh') {
      const got = runCsh();
      pass = same(got.mine, b.red.slice().sort()) && got.others.length === 0;
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(b.red.slice().sort())) + ' — red ' + JSON.stringify(got.mine) + (got.others.length ? ' · OTHER RED ' + JSON.stringify(got.others.slice(0, 5)) : '');
    } else {
      const got = sortRed(runPins(b.pins).red), plan = sortRed(b.red);
      pass = same(got, plan);
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(plan)) + ' — red ' + JSON.stringify(got);
    }
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally {
    writeFileSync(file, text);
    if (shell) writeFileSync(join(copy, BUILT), builtText);
  }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);

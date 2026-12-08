/* walkauto · the interface of docs/contract-walkauto.md § 3, written down ONCE for the fake adb and the by-hand twin (b-auto-run.mjs):
 * the 20 Developer rows of the card "Release flags (a change acts after a restart)" (name, the exact English label of src/shells/dev.html,
 * the shape of its state line, the field), the 11 state-line shapes (text with {field}, trigger), the three navigation texts, the state
 * pull command and the four count polls. The in-smoke pin a-auto.mjs does NOT read this file: it takes the same facts from dev.html,
 * Spixi/Utils/SwitchRowRules.cs and the C# builders, so a drift of this file cannot hide a drift of the script. */
export const PKG = 'com.ixilabs.spixi.dev';
export const COMP = PKG + '/crc64e0b33a801f5f9986.MainActivity';

// [name, label, shape, field] in the card's order (dev.html mountFlagsDev: the 14 rows, then SWITCH_ROWS).
export const ROWS = [
  ['securepass', 'Wallet password in secure storage', 'start16', 'securepass'],
  ['mediagate', 'Voice and paste only in the open chat', 'start16', 'mediagate'],
  ['s17', 'What’s new and the About bar ink (S17)', 's17bridge', 's17bridge'],
  ['s17m', 'Moment sheets (S17)', 's17moments', 's17moments'],
  ['s20size', 'File size on sent files (S20)', 's20filesize', 's20filesize'],
  ['s20g', 'Restore keeps contacts, Account closes the chat (S20G)', 's20g', 's20g'],
  ['v1ixihelp', 'What is IXI moment (V1A)', 'v1ixihelp', 'v1ixihelp'],
  ['v1hints', 'New-word tips (V1A)', 'v1hints', 'v1hints'],
  ['safeappid', 'Mini app id check (Safety S-2)', 'safety', 'safeappid'],
  ['safestorage', 'Mini app storage stays in its folder (Safety S-1)', 'safety', 'safestorage'],
  ['safepick', 'Picked file name is a base name (Safety S-3)', 'safety', 'safepick'],
  ['nativeconfirm', 'System confirm before remove, leave, kick, ban (Safety S-5)', 'safety', 'nativeconfirm'],
  ['historylock', 'Delete all history or downloads asks to unlock (Safety S-6)', 'safety', 'historylock'],
  ['winappmarker', 'Windows mini app: no DevTools, no permissions (Safety O-02)', 'safety', 'winappmarker'],
  ['mediaautoword', 'Load pictures word to chats — flagMediaAutoWord (not the voice and paste row; next start)', 'autoword', 'autoword'],
  ['mediasettings', 'Settings row shows the Load pictures value of C# — flagMediaSettingsWord (next start)', 'mediaword', 'settings'],
  ['mediaresend', 'Load pictures change re-sent to open chats — flagMediaWordResend (next start)', 'mediaword', 'resend'],
  ['memcollect', 'Android: collect memory when the app goes to the background — flagMemCollect (next start)', 'memlean', 'memcollect'],
  ['cachetrim', 'Shared items keep no preview copies; Android: trim caches in the background — flagCacheTrim (next start)', 'memlean', 'cachetrim'],
  ['invskipblock', 'Keep announced blocks above the last accepted height and the network height out of the inventory — flagInvSkipBlock (next start)', 'memlean', 'invskipblock'],
];

// [key, text, trigger] in the contract's order.
export const SHAPES = [
  ['start16', '[FLAGS] securepass={securepass} mediagate={mediagate}', 'start'],
  ['s17bridge', '[FLAGS] s17bridge={s17bridge}', 'start'],
  ['s17moments', '[FLAGS] s17moments={s17moments}', 'start'],
  ['s20filesize', '[FLAGS] s20filesize={s20filesize}', 'start'],
  ['s20g', '[FLAGS] s20g={s20g}', 'start'],
  ['v1ixihelp', '[FLAGS] v1ixihelp={v1ixihelp}', 'start'],
  ['v1hints', '[FLAGS] v1hints={v1hints}', 'start'],
  ['safety', '[FLAGS] safeappid={safeappid} safestorage={safestorage} safepick={safepick} nativeconfirm={nativeconfirm} historylock={historylock} winappmarker={winappmarker}', 'start'],
  ['autoword', '[FLAGS] mediagate autoword={autoword}', 'chat'],
  ['mediaword', '[FLAGS] mediaword settings={settings} resend={resend}', 'account'],
  ['memlean', '[P1] flags memlean memcollect={memcollect} cachetrim={cachetrim} invskipblock={invskipblock}', 'background'],
];

export const NAV = { Hub: 'How to use Spixi', Entry: 'Developer', Card: 'Release flags (a change acts after a restart)' };

// A shape's line for a map field -> 0 | 1.
export const lineOf = (key, val) => SHAPES.find((s) => s[0] === key)[1].replace(/\{([a-z0-9]+)\}/g, (_, f) => String(val[f]));

// $script:LogRe of the base (byte-identical by contract § 3.3); the auto pattern shares its line head.
export const LOG_HEAD = '^[0-9]{2}-[0-9]{2} [0-9:.]{12} +[0-9]+ +[0-9]+ [A-Z] DOTNET *: [0-9]{2}-[0-9]{2} [0-9:.]{8,16}\\|[A-Za-z]{1,10}\\|[0-9]{1,6}: ';
// § 3.3: the 11 shapes, each {x} -> [01], [ and ] escaped, joined by | (the alternation; the table cell writes it \| for markdown).
export const AUTO_RE = LOG_HEAD + '(' + SHAPES.map((s) => s[1].replace(/\[/g, '\\[').replace(/\]/g, '\\]').replace(/\{[a-z0-9]+\}/g, '[01]')).join('|') + ')$';
export const LOGCMD = 'logcat -d -v threadtime -s DOTNET:I';
export const autoPullCmd = (pid) => 'logcat -d --pid=' + pid + ' -v threadtime -s DOTNET:I | grep -E \'' + AUTO_RE + '\' > /data/local/tmp/adbwalk-log.txt';
export const POLLS = { autostart: LOGCMD + ' | grep -c -e FLAGS..s20g=', autoword: LOGCMD + ' | grep -c -e FLAGS..mediagate.autoword=',
  automediaword: LOGCMD + ' | grep -c -e FLAGS..mediaword.settings=', automemlean: LOGCMD + ' | grep -c -e P1..flags.memlean' };
export const PHONE_UI = '/data/local/tmp/adbwalk-ui.xml';
// The screen read: ONE command (umask 077: the phone file is mode 0600; rm -f first: a stale file is never pulled as a new read).
export const DUMP = 'umask 077; rm -f ' + PHONE_UI + '; uiautomator dump ' + PHONE_UI;
export const RM_UI = 'rm -f ' + PHONE_UI;
// The screenshot of the Developer page (its own command; the home / chat checks keep the old screencap).
export const PHONE_SHOT = '/data/local/tmp/adbwalk-shot.png';
export const SHOT_AUTO = 'umask 077; rm -f ' + PHONE_SHOT + '; screencap -p ' + PHONE_SHOT;
export const SHOT_OLD = 'screencap -p ' + PHONE_SHOT;
// The fixed lines of results.md (#46 round 1 of walkauto): the screenshot line and the WARNING line of the safety rows.
export const SHOT_LINE = 'The screenshots shot-auto-*.png show the app log of the Developer page: they stay on this PC.';
export const SAFETY_ROWS = ['securepass', 'mediagate', 'safeappid', 'safestorage', 'safepick', 'nativeconfirm', 'historylock', 'winappmarker'];
export const safetyLine = (names) => 'WARNING: a safety row is OFF or not proven at the end: ' + names.join(', ') + '. Set it back ON before you use this phone for anything else.';
export const DND_STOP = 'Do not disturb is off: turn it on for the automatic cards (a notification can take a tap)';
// The tap band below the top of the page box and the x inset of every auto swipe.
export const BAND = 150;
export const FLOOR = 450;
// #46 round 2: the RESULT line of the provisional results.md (written after each row tap and each state pull).
export const provisional = (passed, n) => 'RESULT: FAIL (the run did not finish: ' + passed + ' of ' + n + ' cards passed so far)';
export const SWIPE_INSET = 20;

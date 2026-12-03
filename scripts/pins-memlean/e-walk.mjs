/* ==== memlean: the walk's switch door scripts/pins-memlean/walk-switches.sh (docs/walk-memlean.md, card A-SW).
 * EXECUTED: the real script runs as the walk runs it — its text on the standard input of `sh -s <value>` — on a throw-away
 * copy of the app's default preference file `com.ixilabs.spixi.dev_preferences.xml` (MAUI's Preferences.Default on
 * Android), beside a decoy of the MAUI secure store `com.ixilabs.spixi.dev.microsoft.maui.essentials.preferences.xml`
 * (the wallet password) that must stay byte for byte. MEMLEAN_PREFS_DIR points the script at a temp folder; on the
 * phone it uses the dev package's own folder. The host needs `sh` (CI: ubuntu); without it every row says so.
 * LIMITS: the phone's shell is mksh / toybox, here it is the host's `sh`; whether `run-as` may run the script and write the
 * file on Damir's phone is proved only by the walk (the card reads the `[P1] flags memlean …` line at the next start). The
 * check before the move (exit 7: the three lines once, one `</map>`, every other line kept) is reached only on a write
 * error of the phone; no row here makes one.
 *   e1 set 0    — every other line byte for byte, the old flag line replaced, each of the three keys once with value 0,
 *                 the three lines right before `</map>`, the OK line says count=3.
 *   e2 set 1    — run again: still each key once (no duplicate), value 1.
 *   e3 refuse   — a value that is not 0 or 1, or none: exit 2, the file unchanged.
 *   e4 one file — only the default preference file is ever opened: with it missing (the secure store alone) exit 3,
 *                 nothing written; the secure-store decoy beside the runs of e1–e3 is byte for byte the same.
 *   e5 map end  — a file whose `</map>` is not on a line of its own (an empty `<map />`): exit 4, unchanged.
 *   e6 the keys — the three names in the script are the three key consts of MemoryFlags (Spixi/Utils/SpixiFlags.cs).
 * DELIBERATE BREAKS (#802; each one edit in a full copy, `node scripts/run-pins.mjs --root <copy> pins-memlean/e-walk`; run
 * 2026-12-02): e1 + e2 the `;;` of the first case arm → `;&` · e3 `0|1) ;;` → `0|1|2) ;;` · e4 the file name
 * `_preferences.xml` → `.microsoft.maui.essentials.preferences.xml` (the secure store; e1, e2 and e5 go red with it:
 * every run then opens the secure store) · e5 the map-end test → `if false; then` · e6 (SpixiFlags.cs)
 * `"flagInvSkipBlock"` → `"flagInvSkipBlok"` (the script then writes a key the app does not read). The others gave only
 * their own row(s) red. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';

const SCRIPT = 'scripts/pins-memlean/walk-switches.sh';
const NAME = 'com.ixilabs.spixi.dev_preferences.xml';
const SECURE = 'com.ixilabs.spixi.dev.microsoft.maui.essentials.preferences.xml';
const SECURE_TEXT = "<?xml version='1.0' encoding='utf-8' standalone='yes' ?>\n<map>\n    <string name=\"__androidx_security_crypto_encrypted_prefs_key_keyset__\">12a9</string>\n    <string name=\"AQE9wallet\">AZ2x</string>\n</map>\n";
const BASE = "<?xml version='1.0' encoding='utf-8' standalone='yes' ?>\n<map>\n    <boolean name=\"devMode\" value=\"true\" />\n"
  + '    <int name="flagCacheTrim" value="1" />\n    <string name="note">  two  spaces &amp; a tab\there</string>\n'
  + '    <int name="flagTrimHook" value="1" />\n</map>\n';
const KEYS = ['flagMemCollect', 'flagCacheTrim', 'flagInvSkipBlock'];

export default async function (h) {
  const { ok, root, readFileSync, readdirSync, join } = h;
  const script = join(root, SCRIPT);
  const text = readFileSync(script, 'utf8');
  const run = (dir, args) => {
    try {
      return { code: 0, out: execFileSync('sh', ['-s', ...args], { input: text, env: { PATH: process.env.PATH, MEMLEAN_PREFS_DIR: dir }, encoding: 'utf8' }) };
    } catch (e) {
      return { code: e.status ?? -1, out: String(e.stdout || '') + String(e.stderr || '') + (e.code === 'ENOENT' ? ' (no sh on this host)' : '') };
    }
  };
  const tmp = mkdtempSync(join(tmpdir(), 'memlean-e-'));
  try {
    const dir = join(tmp, 'p');
    mkdirSync(dir);
    const file = join(dir, NAME);
    writeFileSync(file, BASE);
    writeFileSync(join(dir, SECURE), SECURE_TEXT);
    const r1 = run(dir, ['0']);
    const t1 = readFileSync(file, 'utf8');
    const others = BASE.split('\n').filter((l) => !l.includes('name="flagCacheTrim"'));
    const kept = t1.split('\n').filter((l) => !KEYS.some((k) => l.includes('name="' + k + '"')));
    const lines1 = t1.split('\n');
    const endAt = lines1.indexOf('</map>');
    ok(r1.code === 0 && r1.out.trim() === 'memlean-switches: OK set=0 count=3' && JSON.stringify(kept) === JSON.stringify(others)
      && KEYS.every((k) => t1.split('name="' + k + '"').length === 2 && t1.includes('<int name="' + k + '" value="0" />'))
      && endAt === lines1.length - 2 && KEYS.every((k, i) => lines1[endAt - 3 + i] === '    <int name="' + k + '" value="0" />'),
    'memlean e1: set 0 keeps every other line byte for byte, replaces the old flag line, writes each key once with 0 right before </map> (' + r1.code + ' ' + r1.out.trim() + ')');

    const r2 = run(dir, ['1']);
    const t2 = readFileSync(file, 'utf8');
    ok(r2.code === 0 && r2.out.trim() === 'memlean-switches: OK set=1 count=3'
      && KEYS.every((k) => t2.split('name="' + k + '"').length === 2 && t2.includes('<int name="' + k + '" value="1" />')),
    'memlean e2: set 1 on the same file: each key still once, value 1 (' + r2.out.trim() + ')');

    const bad = ['2', '', '0 1', '01'].map((a) => run(dir, a === '' ? [] : [a]));
    ok(bad.every((r) => r.code === 2 && /FAIL usage/.test(r.out)) && readFileSync(file, 'utf8') === t2,
      'memlean e3: a value that is not 0 or 1 (or none) is refused with exit 2 and the file is not touched');

    const none = join(tmp, 'none');
    mkdirSync(none);
    writeFileSync(join(none, SECURE), SECURE_TEXT);
    const r4 = run(none, ['0']);
    ok(r4.code === 3 && /FAIL no preference file/.test(r4.out) && readFileSync(join(none, SECURE), 'utf8') === SECURE_TEXT
      && readdirSync(none).join() === SECURE && readFileSync(join(dir, SECURE), 'utf8') === SECURE_TEXT,
      'memlean e4: only the default preference file is opened — the secure store alone gives exit 3 and stays byte for byte, also beside the runs of e1 to e3 (' + r4.code + ' ' + r4.out.trim() + ')');

    const empty = join(tmp, 'empty');
    mkdirSync(empty);
    const emptyText = "<?xml version='1.0' encoding='utf-8' standalone='yes' ?>\n<map />\n";
    writeFileSync(join(empty, NAME), emptyText);
    const r5 = run(empty, ['0']);
    ok(r5.code === 4 && readFileSync(join(empty, NAME), 'utf8') === emptyText, 'memlean e5: no </map> line of its own (an empty map): exit 4, the file unchanged');

    const s = readFileSync(script, 'utf8');
    const flags = readFileSync(join(root, 'Spixi/Utils/SpixiFlags.cs'), 'utf8');
    const consts = ['MemCollectKey', 'CacheTrimKey', 'InvSkipBlockKey'].map((c) => (flags.match(new RegExp('public const string ' + c + ' = "([A-Za-z]+)";')) || [])[1]);
    ok(JSON.stringify(consts) === JSON.stringify(KEYS) && KEYS.every((k) => s.split('name="' + k + '"').length - 1 === s.split('name="' + KEYS[0] + '"').length - 1) && s.split('name="' + KEYS[0] + '"').length - 1 >= 3,
      'memlean e6: the script writes the three key names of MemoryFlags (' + consts.join(', ') + ')');
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

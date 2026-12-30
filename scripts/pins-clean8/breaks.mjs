/* clean8 — the deliberate-break runner (#802) of pins-clean8/a-chain and of the pins whose spans moved with the work of the words of SettingsPage. BY HAND, not a pin and not part of the smoke:  node scripts/pins-clean8/breaks.mjs
 * A temp root with a copy of Spixi/ and links to the rest (scripts/ too: so no second run of run-pins at the same time). A CONTROL first (green). Then per break ONE replacement (`find` stands exactly once), the run; the red
 * keys are exactly `red`. LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), F = 'Spixi/Pages/Settings/SettingsPage.xaml.cs';
const BREAKS = [
  { why: 'the store page opens for another word: the branch calls the method of that word', find: '                openStorePage();\n', replace: '                openDevPage();\n', red: ['openDevPage:calls', 'openStorePage:branch', 'openStorePage:calls'] },
  { why: 'a file is deleted by the name of another word', find: 'deleteDownload(downloadNameFromUrl(e.Url, current_url, "ixian:deleteDownload:"));', replace: 'deleteDownload(downloadNameFromUrl(e.Url, current_url, "ixian:openDownload:"));', red: ['deleteDownload:branch'] },
  { why: 'the payment switch gets the whole address', find: 'switchPaymentAuth(current_url.Substring("ixian:paymentAuth:".Length));', replace: 'switchPaymentAuth(current_url);', red: ['switchPaymentAuth:branch'] },
  { why: 'a word does nothing: an empty branch', find: '                openAboutLink(current_url);\n', replace: '', red: ['openAboutLink:branch', 'openAboutLink:calls'] },
  { why: 'a second statement in a branch', find: '                landOnTabThenExit(current_url);\n', replace: '                landOnTabThenExit(current_url);\n                exitCleanup(false);\n', red: ['landOnTabThenExit:branch'] },
  { why: 'a method is called through this. from a second place', find: '                openDevPage();\n', replace: '                openDevPage(); this.showDownloadInChat("x");\n', red: ['openDevPage:branch', 'showDownloadInChat:calls'] },
  { why: 'the test of a word is loose', find: 'else if (current_url.StartsWith("ixian:openDownload:", StringComparison.Ordinal))', replace: 'else if (current_url.Contains("ixian:openDownload:"))', red: ['openDownload:branch'] },
];
/* The pins of the work that moved into methods (their spans are the methods now): one change in each method, the named module must be red in a row
 * with the given word. */
const MOVED = [
  { mod: 'pins-photo1a/b-store', word: 'photo1a b1', why: 'deleteDownload keeps what was stored from the file', find: '                    ChatMediaStore.deleteSource(path);   // what was kept from this file (thumbnail, peaks) goes too\n', replace: '' },
  { mod: 'pins-photo1a/a-open', word: 'photo1a a8', why: 'deleteDownload does not tell a chat load that runs', find: '                    SingleChatPage.noteFileDeleted();   // a chat load that runs now checks its file rows again\n', replace: '' },
  { mod: 'pins-s6b/cs', word: '#1202', why: 'deleteDownload tells the open chat after a delete that failed', find: '                    deletedSrc = null;   // not deleted: the row stays as it is\n', replace: '' },
  { mod: 'pins-s12/b-cs', word: 'S12 B', why: 'openStorePage opens the Android page on an iPhone', find: 'rateUrl = Config.ratingiOSUrl;', replace: 'rateUrl = Config.ratingAndroidUrl;' },
  { mod: 'pins-s14/b-settings', word: 'S14 B', why: 'landOnTabThenExit saves the id with the nickname', find: 'saveSettingsCore(landRest.Substring(landSep + 1));', replace: 'saveSettingsCore(landRest);' },
  { mod: 'pins-s14/b-settings', word: 'S14 B', why: 'openAboutLink opens what the page sent', find: 'Logging.warn("aboutLink: unknown id (other) — ignored");', replace: 'Utils.openExternal(current_url);' },
  { mod: 'pins-s4/nav', word: 'lever 10', why: 'landOnTabThenExit pops at once, with no wait for the cover', find: 'exitCleanup(true);', replace: 'exitCleanup(false);' },
];
const top = mkdtempSync(join(tmpdir(), 'clean8-breaks-'));
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
mkdirSync(dirname(join(top, F)), { recursive: true });
symlinkSync(join(tree, 'scripts'), join(top, 'scripts'), 'dir');   // run-pins reads its helpers and the pin through the root that it is given
const raw = readFileSync(join(tree, F), 'utf8').replace(/\r\n/g, '\n');
const run = (text) => { writeFileSync(join(top, F), text);
  const r = spawnSync('node', [join(tree, 'scripts', 'run-pins.mjs'), '--root', top, 'pins-clean8/a-chain'], { encoding: 'utf8' }), out = (r.stdout || '') + (r.stderr || '');
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return ['ERROR ' + out.slice(-300)];
  const m = /✗.*★ clean8 c1 .*failing: (\[.*\])\s*$/m.exec(out); return m ? JSON.parse(m[1]).sort() : []; };
let bad = 0;
const c = run(raw);
if (c.length) { console.log('CONTROL RED ' + JSON.stringify(c)); process.exit(1); }
console.log('control green');
for (const b of BREAKS) {
  if (raw.split(b.find).length !== 2) { console.log('✗ find stands ' + (raw.split(b.find).length - 1) + ' times: ' + b.why); bad++; continue; }
  const r = run(raw.replace(b.find, () => b.replace)), good = JSON.stringify(r) === JSON.stringify([...b.red].sort());
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.why + ' → ' + JSON.stringify(r));
}
const runMod = (text, mod) => { writeFileSync(join(top, F), text);
  const r = spawnSync('node', [join(tree, 'scripts', 'run-pins.mjs'), '--root', top, mod], { encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } }), out = (r.stdout || '') + (r.stderr || '');
  return /RESULT pass=\d+ fail=\d+/.test(out) ? out.split('\n').filter((l) => /^\s*✗/.test(l)) : ['ERROR ' + out.slice(-300)]; };
// the modules read other files of the tree too (some walk the folders): the temp root gets a copy of Spixi/ and a link to each other top entry
cpSync(join(tree, 'Spixi'), join(top, 'Spixi'), { recursive: true, filter: (p) => !/[\\/](bin|obj)([\\/]|$)/.test(p) });
for (const d of readdirSync(tree)) { if (!['scripts', 'Spixi', '.git'].includes(d)) symlinkSync(join(tree, d), join(top, d)); }
for (const m of [...new Set(MOVED.map((x) => x.mod))]) { const c0 = runMod(raw, m); if (c0.length) { console.log('CONTROL RED ' + m + ' ' + c0[0].slice(0, 200)); process.exit(1); } }
for (const b of MOVED) {
  if (raw.split(b.find).length !== 2) { console.log('✗ find stands ' + (raw.split(b.find).length - 1) + ' times: ' + b.why); bad++; continue; }
  const red = runMod(raw.replace(b.find, () => b.replace), b.mod), good = red.length > 0 && red.every((l) => !l.startsWith('ERROR')) && red.some((l) => l.includes(b.word));
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.mod + ': ' + b.why + ' → ' + red.length + ' red' + (red.length ? ' (' + red[0].trim().slice(0, 70) + '…)' : ''));
}
console.log('breaks: ' + (BREAKS.length + MOVED.length - bad) + ' of ' + (BREAKS.length + MOVED.length) + ' as planned');
process.exit(bad ? 1 : 0);

/* The deliberate breaks of the pins of this folder, of S11ChatTests and of the call site: BY HAND, not a pin and not in the smoke.
 *   node scripts/pins-walkfix13/breaks.mjs [<break id> …]
 * One temp copy of the tree; a CONTROL first (0 red); then per break ONE change (each `find` stands exactly once), the bundle and the pages built, the run, the file put back. PASS = the red rows are exactly the planned ones. A
 * regression that is not written here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DA = 'src/components/desktop-anchors.js', CHAT = 'src/shells/chat.html', RU = 'Spixi/Utils/S11ChatRules.cs', PAGE = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', SS = 'src/components/settings-screens.js';
const m = (id, find, to, ...red) => ({ id, pin: 'a-menu', file: DA, find, to, red }), f = (id, file, find, to, ...red) => ({ id, pin: 'b-photos', file, find, to, red }), c = (id, find, to, ...red) => ({ id, pin: 'csh', file: RU, find, to, red });
const WORK = 'auto_download_works_alone', RULE = 'auto_download_decision';
const BREAKS = [
  m('at-the-lower-edge', 'const wanted = atPointer ?', 'const wanted = false ?', 'W1', 'W2', 'W4'),
  m('below-a-tall-message', '(noRoom || rr.height > fr.height)', 'noRoom', 'W1'),
  m('no-room-in-a-low-window', '(noRoom || rr.height > fr.height)', 'rr.height > fr.height', 'W4'),
  m('on-the-point', 'ctx.button || (atPointer ? { left: ctx.x, right: ctx.x, top: ctx.y, bottom: ctx.y } : null)', 'ctx.button || (atPointer ? { left: -99, right: -99, top: ctx.y, bottom: ctx.y } : null)', 'W2', 'W4'),
  m('on-the-button', 'const spot = ctx.button || (', 'const spot = (', 'W1'),
  m('out-of-the-window', 'Math.min(maxTop, spot.top - fr.top)', '(spot.top - fr.top)', 'W1', 'W2'),
  m('the-corner-under-the-point', 'left > b.r || left + w < b.l) return;', 'left >= b.r || left + w <= b.l) return;', 'W2', 'W4'),
  m('below-before-above', 'mh && above >= minTop ? above : below', 'below <= maxTop ? below : above', 'W3'),
  m('the-chats-list-too', "ctx.row.classList.contains('c-bubble-row') && ", '', 'W5'),
  m('every-message', '(noRoom || rr.height > fr.height)', 'true', 'W3'),
  f('a-gif-by-itself', CHAT, 'autoload: mediaAutoloadOn() || loadedMedia.has(media.url),', 'autoload: true,', 'F2'),
  f('an-icon-by-itself', CHAT, '((remoteIcon && mediaAutoloadOn()) ? rawIcon : null)', '(remoteIcon ? rawIcon : null)', 'F2'),
  { ...f('an-offer-by-itself', CHAT, 'if (!photoPreviews || !mediaAutoloadOn() || !u || u.length > OFFER_PV_MAX', 'if (!photoPreviews || !u || u.length > OFFER_PV_MAX', 'F2'), and: ['!isPhotoFileName(rec.name) || !mediaAutoloadOn()) return', '!isPhotoFileName(rec.name)) return'] },   // two guards, one behind the other: both out
  f('a-photo-waits-for-the-switch', CHAT, '      if (!photoPreviews || !u || !fileThumbOk(u)) return;', '      if (!photoPreviews || !mediaAutoloadOn() || !u || !fileThumbOk(u)) return;', 'F1'),
  f('the-text-names-the-switch', SS, "sub.textContent = strings.photoAutoDlHint || 'Photos up to 10 MB.';", "sub.textContent = 'Photos up to 10 MB, only while “Load pictures and GIFs” is on.';", 'F3'),
  f('a-language-has-the-old-text', 'src/strings/de-de.json', '"photoAutoDlHint": "Fotos bis 10 MB."', '"photoAutoDlHint": "Fotos bis 10 MB, nur solange „Bilder und GIFs laden“ aktiv ist."', 'F3'),
  c('never-by-itself', 'return s == AutoAlways || onWifi;', 'return false;', RULE, WORK),
  c('mobile-data', 'return s == AutoAlways || onWifi;', 'return true;', RULE, WORK),
  c('too-large', 'if (sizeBytes <= 0 || sizeBytes > AutoDownloadMaxBytes)', 'if (sizeBytes <= 0)', RULE, WORK),
  c('any-contact', 'if (s == AutoOff || !isPhoto || !contactOk)', 'if (s == AutoOff || !isPhoto)', RULE, WORK),
  c('any-file', 'if (s == AutoOff || !isPhoto || !contactOk)', 'if (s == AutoOff || !contactOk)', RULE),
  c('off-is-on', 'if (s == AutoOff || !isPhoto || !contactOk)', 'if (!isPhoto || !contactOk)', RULE, WORK),
  { id: 'the-switch-is-asked-again', pin: 'wiring', file: PAGE, find: 'bool go = S11ChatRules.shouldAutoDownload(', to: 'bool go = SAutoDownload.loadPictures && S11ChatRules.shouldAutoDownload(', red: ['hookWhole'] },
  { id: 'the-choice-of-the-account-before', pin: 'defaults', file: 'Spixi/Pages/Launch/LaunchPage.xaml.cs', find: '                        SAutoDownload.setting = S11ChatRules.AutoOff;', to: '', red: ['b3', 'b5'] },
];
const wanted = process.argv.slice(2), list = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (wanted.length && list.length !== wanted.length) { console.error('breaks: an unknown id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'walkfix13-')), copy = join(top, 'spixi'); process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
mkdirSync(copy);
for (const rel of spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 }).stdout.toString('utf8').split('\0').filter(Boolean)) { if (rel.startsWith('node_modules') || !existsSync(join(tree, rel))) continue; mkdirSync(dirname(join(copy, rel)), { recursive: true }); copyFileSync(join(tree, rel), join(copy, rel)); }
symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules')); symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
const node = (...a) => { const r = spawnSync(process.execPath, a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return { out: String(r.stdout || '') + String(r.stderr || ''), code: r.status }; };
const pinRun = (mod) => { const { out } = node('scripts/run-pins.mjs', '--root', copy, mod); if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('no RESULT line: ' + out.slice(-600)); return out; };
const RUN = {
  'a-menu': () => [...pinRun('pins-walkfix13/a-menu').matchAll(/^ {2}✗ walkfix13 \((\w+)\)/gmu)].map((x) => x[1]),
  'b-photos': () => [...pinRun('pins-walkfix13/b-photos').matchAll(/^ {2}✗ walkfix13 \((\w+)\)/gmu)].map((x) => x[1]),
  wiring: () => [...pinRun('pins-s11/c-wiring').matchAll(/^ {2}✗ .*?(\{[^{}]*\})$/gmu)].flatMap((x) => Object.entries(JSON.parse(x[1])).filter(([, v]) => v !== true).map(([k]) => k)),
  defaults: () => [...pinRun('pins-fixb4/b-defaults').matchAll(/^ {2}✗ ★ fixb4 (\w+)/gmu)].map((x) => x[1]),
  csh: () => { const { out } = node('scripts/run-csh.mjs'); if (!/CSH pass=\d+ fail=\d+/.test(out)) throw new Error('the harness did not run: ' + out.slice(-600)); return [...out.matchAll(/^ {2}✗ (?:\w+\.)?(\w+)/gmu)].map((x) => x[1]); },
};
const build = (file) => { if (!file.startsWith('src/')) return; for (const s of ['build-demo-bundle', 'build-shells']) { const r = node('scripts/' + s + '.mjs'); if (r.code !== 0) throw new Error(s + ': ' + r.out.slice(-300)); } };
const J = (x) => JSON.stringify([...x].sort());
let good = 0, clean = true;
for (const pin of new Set(list.map((b) => b.pin))) { const red = RUN[pin](); if (red.length) clean = false; console.log((red.length ? 'CONTROL FAILED ' : 'CONTROL ') + pin + ' red ' + J(red)); }
for (const b of list) {
  const file = join(copy, b.file), text = readFileSync(file, 'utf8'); let line;
  try { let now = text; for (const [find, to] of [[b.find, b.to], ...(b.and ? [b.and] : [])]) { const n = now.split(find).length - 1; if (n !== 1) throw new Error('`find` stands ' + n + ' times'); now = now.split(find).join(to); } writeFileSync(file, now); build(b.file); const red = RUN[b.pin](), pass = J(red) === J(b.red); if (pass) good++; line = (pass ? 'red as planned ' : 'MISMATCH, planned ' + J(b.red) + ', red ') + J(red); } catch (e) { line = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
  console.log('BREAK ' + b.id + ': ' + line);
}
console.log('\nBREAKS: ' + good + '/' + list.length + (clean ? '' : ' (a control FAILED)')); process.exit(good === list.length && clean ? 0 : 1);

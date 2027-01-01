/* The deliberate breaks of the pins of bub1. BY HAND, not a pin, not in the smoke:  node scripts/pins-bub1/breaks.mjs [<break id> …]
 * The runner is the one of pins-ag1/breaks-b.mjs: one temp copy of the tree, a CONTROL first (0 red), then per break ONE replacement
 * (`find` stands exactly once), the bundle and the shells built, the pin, the file put back. PASS = the red rows are exactly `red`. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHAT = 'src/shells/chat.html', TYPED = 'src/components/typed-bubbles.js', MSG = 'src/components/message-bubble.js', MEDIA = 'src/components/media-bubble.js', MENU = 'src/components/message-menu.js', PARTS = 'src/components/bubble-parts.js', FACE = 'src/components/avatar.js';
const MCSS = 'src/styles/components/message-bubble.css', COMP = 'src/styles/components/composer.css', TOK = 'src/styles/tokens.css', TCSS = 'src/styles/components/typed-bubbles.css';
const b = (pin) => (id, file, find, to, ...red) => ({ id, pin, file, find, to, red });
const a = b('a-files'), c = b('b-cards'), l = b('c-look'), m = b('d-more');
const BREAKS = [
  a('offer-opens-the-file', TYPED, 'offer: oneShot(onAccept),          // one time', 'offer: reentryGuard(onOpen),          // one time', 'F1', 'F2'),
  a('offer-taken-twice', TYPED, 'offer: oneShot(onAccept),          // one time', 'offer: onAccept,          // one time', 'F2'),
  a('waiting-not-said', TYPED, "+ (waits ? ', ' + (strings.fileWaiting || 'Waiting') : '')", '', 'F2'),
  a('waiting-said-for-ever', TYPED, 'if (!flip && look.waits === waited) return;', 'if (!flip) return;', 'F2'),
  a('voice-words-dead', MSG, 'if (wrap.dataset.away !== undefined) play.click();', '', 'F3'),
  a('cancel-twice', TYPED, "    cancelBtn.addEventListener('click', oneShot(onCancel));\n    pair", "    cancelBtn.addEventListener('click', onCancel);\n    pair", 'F1'),
  a('no-way-back', TYPED, '  if (waits) {\n    const pair', '  if (false) {\n    const pair', 'F1'),
  a('ring-stands', TYPED, "if (run) { paintRing(lead, 'pct', pct);", "if (run) { paintRing(lead, 'pct', 0);", 'F2'),
  a('way-back-stays', TYPED, '    if (cancelBtn) cancelBtn.remove();\n    look.waits = false;', '    look.waits = false;', 'F2'),
  a('file-is-here-with-arrow', TYPED, "const look = state === 'complete' ? 'tile' : waits", "const look = waits", 'F1', 'F2'),
  a('voice-looks-here', MSG, 'const away = !!v.away && ', 'const away = false && ', 'F3'),
  a('voice-size-not-said', MSG, "[loadCta(strings), formatFileSize(v.size, strings)]", '[loadCta(strings)]', 'F3'),
  a('photo-without-its-size', TYPED, '    note: formatFileSize(bytes, strings), ', "    note: '', ", 'F4'),
  a('photo-with-a-face', TYPED, "if (state !== 'offer' && !lazyFace) el.append(", 'if (!lazyFace) el.append(', 'F4'),
  a('photo-grows', TYPED, '    width: PHOTO_TILE_PX, height: PHOTO_TILE_PX,', "    width: PHOTO_TILE_PX, height: state === 'offer' ? 220 : PHOTO_TILE_PX,", 'F4'),
  a('gif-asks-before-the-tap', MEDIA, '  let currentSrc = src;', "  if (kind === 'gif') img.src = src;\n  let currentSrc = src;", 'F5'),
  a('gif-says-its-address', CHAT, "new URL(media.url).hostname.split('.').slice(-2).join('.')", 'media.url', 'F5'),
  c('declined-looks-sent', TYPED, "open ? 'clock-hour-10' : bad ? 'x' : face.glyph", "open ? 'clock-hour-10' : face.glyph", 'P1'),
  c('state-not-said', TYPED, '  if (word && !done && !face.said) {', '  if (false) {', 'P1'),
  c('my-face-in-a-group', CHAT, "(rec.direction === 'sent' && mode.isMulti ? null : voiceWho({ ...rec, direction: 'received' }))", "voiceWho({ ...rec, direction: 'received' })", 'P2'),
  c('call-twice', TYPED, "label: strings.callBack || 'Call back', onClick: reentryGuard(onCallBack)", "label: strings.callBack || 'Call back', onClick: onCallBack", 'C1'),
  c('call-back-on-my-no', TYPED, "const round = onCallBack && outcome !== 'declined'", 'const round = onCallBack', 'C1'),
  c('face-over-details', TCSS, '.c-tcard__hit ~ .c-tcard__row { pointer-events: none; }', '', 'P1'),
  c('old-name-on-a-card', CHAT, '      if (other && !mode.isMulti) repaintFaces(ofPeer);\n', '', 'P1'),
  c('join-twice', TYPED, 'run: once ? oneShot(fn) : reentryGuard(fn)', 'run: fn', 'A1'),
  c('join-declines', TYPED, "[strings.join || 'Join', 'check', onJoin, true]", "[strings.join || 'Join', 'check', onDecline, true]", 'A1'),
  c('one-action-as-a-row', TYPED, 'const round = !open && live.length === 1 ?', 'const round = false ?', 'A1'),
  c('cover-loads-again', TYPED, "if (tint) img.addEventListener('load', () => tintCover(ic, img), { once: true });", "if (tint) { const two = document.createElement('img'); two.addEventListener('load', () => tintCover(ic, two)); two.src = iconSrc; ic.append(two); }", 'A2'),
  l('line-bends', MCSS, '  border: 0;\n  border-radius: var(--radius-8);\n  background: hsla(', '  border: 0;\n  border-inline-start: 4px solid var(--reply-line);\n  border-radius: var(--radius-8);\n  background: hsla(', 'Q1'),
  l('one-line-quote', MCSS, '  -webkit-line-clamp: 2;\n  font-size: var(--font-size-body-sm);', '  -webkit-line-clamp: 1;\n  font-size: var(--font-size-body-sm);', 'Q1'),
  l('name-too-light', MCSS, '[data-idhue="4"] { --sender-label-l: 32%; --reply-label-l: 27%; }', '[data-idhue="4"] { --sender-label-l: 32%; --reply-label-l: 31%; }', 'Q2'),
  l('sent-box-too-light', TOK, '  --surface-bubble-sent-quote: rgba(0, 0, 0, 0.14);   /* white on', '  --surface-bubble-sent-quote-off: rgba(0, 0, 0, 0.14);   /* white on', 'Q2'),
  l('bar-line-thin', COMP, 'border-inline-start: 4px solid', 'border-inline-start: 3px solid', 'Q3'),
  l('second-ring', TYPED, "function cardCol(words) {", "const ownRing = () => document.createElementNS('http://www.w3.org/2000/svg', 'svg');\nfunction cardCol(words) {", 'R1'),
  l('ring-turns-always', MCSS, '  .c-ring[data-mode="turn"] { animation: none; }\n', '', 'R1'),
  l('mark-is-read', TYPED, "  lead.setAttribute('aria-hidden', 'true');   // the words say it\n", '', 'R3'),
  l('round-without-name', PARTS, "    if (label) { el.setAttribute('aria-label', label); el.title = label; }\n", '', 'R3'),
  l('round-sign-pale', TOK, '--chat-accent-tonal: color-mix(in srgb, var(--surface-bubble-sent) 16%, #FFFFFF);', '--chat-accent-tonal: color-mix(in srgb, var(--surface-bubble-sent) 36%, #FFFFFF);', 'R2'),
  m('dots-need-reply', CHAT, '    if (!isMenuableRec(rec)) return;\n    const b = createMoreButton', "    if (!isMenuableRec(rec) || !bridge.cap('reply')) return;\n    const b = createMoreButton", 'M1'),
  m('dots-on-a-phone', CHAT, "if (!row || !document.documentElement.hasAttribute('data-desktop') || moreBtnOf(row)) return;", 'if (!row || moreBtnOf(row)) return;', 'M1'),
  m('dots-after-my-bubble', CHAT, "if (rec.direction === 'sent') row.prepend(b); else row.append(b);", 'row.append(b);', 'M1'),
  m('second-menu', CHAT, 'if (chatSelect || document.body.dataset.overlayOpen !== undefined) return;\n    openMessageMenu', 'if (chatSelect) return;\n    openMessageMenu', 'M2'),
  m('dots-click-on-a-lifted-row', MCSS, '    opacity: 1;\n    pointer-events: inherit;', '    opacity: 1;\n    pointer-events: auto;', 'M4'),
  m('menu-in-the-middle', MENU, "if (row) row.dispatchEvent(new MouseEvent('contextmenu'", "if (false) row.dispatchEvent(new MouseEvent('contextmenu'", 'M2'),
  m('double-click-runs-a-line', MENU, 'if (ev.detail > 1) {', 'if (false) {', 'M4'),
  m('dots-take-the-focus', MENU, "  b.addEventListener('mousedown', (e) => e.preventDefault());\n", '', 'M4'),
  m('other-row-menu', CHAT, 'onOpen: () => openRowMenu(row)', 'onOpen: () => openRowMenu(logRows()[0])', 'M2', 'M3'),
  m('every-row-a-stop', CHAT, "{ c.tabIndex = on ? 0 : -1; continue; }", '{ c.tabIndex = 0; continue; }', 'M3'),
  m('focus-lost-at-a-render', CHAT, 'if (b) { placeMoreButton(r); b.focus({ preventScroll: true }); }', 'if (b) placeMoreButton(r);', 'M3'),
  m('no-double-click', CHAT, '    attachReplyDoubleClick(row, { onReply: go });\n', '', 'M4'),
];
const only = process.argv.slice(2);
const picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'bub1-breaks-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
for (const f of execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')) {
  if (!f || !existsSync(join(tree, f))) continue;
  mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f));
}
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28 });
const run = (pin) => {
  for (const x of ['scripts/build-demo-bundle.mjs', 'scripts/build-shells.mjs']) { const b = node(x); if (b.status) throw new Error(x + ' failed: ' + (b.stderr || b.stdout).slice(-300)); }
  const r = node('scripts/run-pins.mjs', 'pins-bub1/' + pin), out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300));
  return out.split('\n').filter((x) => /^\s*✗/.test(x)).map((x) => ({ tag: (/\(([A-Z]\d+)\)/.exec(x) || ['', '?'])[1], text: x.trim() }));
};
for (const pin of new Set(picked.map((b) => b.pin))) { const red = run(pin); if (red.length) { console.log('CONTROL RED ' + JSON.stringify(red)); process.exit(1); } }
console.log('control: green');
let good = 0;
for (const b of picked) {
  const p = join(tmp, b.file), was = readFileSync(p, 'utf8'), n = was.split(b.find).length - 1; let why = '', red = [];
  if (n !== 1) why = 'find stands ' + n + ' times';
  else {
    writeFileSync(p, was.replace(b.find, () => b.to));
    try { red = run(b.pin); if (red.map((x) => x.tag).join() !== b.red.join()) why = 'red rows: ' + red.map((x) => x.tag).join() + ' (planned: ' + b.red.join() + ')'; } catch (e) { why = e.message; }
    writeFileSync(p, was);
  }
  if (!why) good += 1;
  console.log((why ? 'BAD  ' : 'ok   ') + b.id + (why ? ' — ' + why : ' — red: ' + b.red.join()));
  for (const x of red) console.log('       ' + x.tag + ' ' + x.text.slice(x.text.lastIndexOf('— ')).slice(0, 300));
}
console.log('BREAKS: ' + good + '/' + picked.length + ' red for exactly their reason');
process.exitCode = good === picked.length ? 0 : 1;

/* The deliberate breaks of the pins of this folder: BY HAND, not a pin and not in the smoke.
 *   node scripts/pins-lean1/breaks.mjs [<break id> …]
 * One temp copy of the tree; a CONTROL first (0 red); then per break ONE change (each `find` stands exactly once), the bundle and the pages built, the run, the file put back. PASS = the red rows are exactly the planned ones. A
 * regression that is not written here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TK = 'src/styles/tokens.css', LI = 'src/styles/components/chatlist-item.css', CI = 'src/components/chat-info.js', CD = 'src/shells/contact_details.html', FD = 'src/components/float-date.js', FC = 'src/styles/components/float-date.css', CH = 'src/shells/chat.html';
const b = (pin) => (id, file, find, to, ...red) => ({ id, pin, file, find, to, red }), l = b('a-list'), n = b('b-nick'), f = b('c-float'), c = b('d-chat');
const BREAKS = [
  l('name-size', TK, '  --row-name-size: 16px;', '  --row-name-size: 17px;', 'T1'), l('text-size', TK, '  --row-text-size: 15px;', '  --row-text-size: 14px;', 'T1'), l('row-high', TK, '  --row-text-line-height: 22px;', '  --row-text-line-height: 24px;', 'T1'),
  l('desktop-text', TK, '  --row-text-size: var(--font-size-body-sm);\n', '', 'T2'), l('desktop-line', TK, '  --row-name-line-height: var(--line-height-body-lg);\n', '', 'T2'),
  l('badge-line', LI, 'align-items: center; height: var(--row-text-line-height); gap: var(--spacing-4); }', 'align-items: center; height: var(--line-height-body-sm); gap: var(--spacing-4); }', 'T3'),
  n('opens-empty', CI, 'input.value = opened;', "input.value = '';", 'N1', 'N2', 'N3', 'N4'),
  n('no-line', CI, 'nickHint.hidden = false;', '', 'N1'),
  n('same-name-goes-out', CI, 'if (nick === start) { closeEdit(); return; }', '', 'N2', 'N5'),
  n('line-break-goes-out', CI, 'if (nick === start) {', 'if (nick === opened.trim()) {', 'N2'),
  n('takes-the-focus', CD, 'if (pencil && (free || document.activeElement === document.body))', 'if (pencil)', 'N4'),
  n('old-name-after-reset', CD, 'if (nick) ctrl.done(); else awaitOwnName(ctrl);', 'ctrl.done();', 'N3', 'N4'),
  n('first-push-counts', CD, '++ownName.pushes > 1', '++ownName.pushes > 0', 'N3', 'N4'),
  n('waits-for-another-name', CD, '(state.name !== ownName.was || ++ownName.pushes > 1)', 'state.name !== ownName.was', 'N4'),
  n('waits-for-ever', CD, 'timer: setTimeout(landOwnName, OWN_NAME_WAIT_MS)', 'timer: 0', 'N4'),
  n('focus-lost', CD, 'if (pencil && (free || document.activeElement === document.body)) pencil.focus({ preventScroll: true });', '', 'N3', 'N4'),
  n('one-language', 'src/strings/draft/de-de.json', '"nicknameResetHint": "Leer lassen, um den eigenen Namen des Kontakts zu verwenden."', '"nicknameResetHint": "Leave it empty to use the contact’s own name."', 'N6'),
  f('by-itself', FD, 'if (!run) { if (live) lookSoon(); return; }', '', 'F2', 'F5'),
  f('kept-by-the-page', FD, 'if (!run) { if (live) lookSoon(); return; }', 'if (!run && !live) return;', 'F2'),
  f('no-end', FD, "target.addEventListener('scrollend', ", "target.addEventListener('scrollend2', ", 'F2'),
  f('end-at-once', FD, 'eventAt = Math.min(eventAt, performance.now() - FLOAT_RUN_MS + FLOAT_END_MS);', 'run = false;', 'F2'),
  f('no-fling-limit', FD, ' && now - inputAt <= FLOAT_FLING_MS', '', 'F2'),
  n('tab-takes-back', CI, 'if (byKey) pencilFocus();', 'pencil.focus();', 'N4'),
  n('panel-loses-focus', CD, '(free || document.activeElement === document.body)', 'free', 'N4'),
  f('two-fingers', FD, 'if (!e.touches || e.touches.length < 2) ', '', 'F2'),
  f('dropped-elsewhere', FD, "window.addEventListener('pointercancel', free, { passive: true });", '', 'F2'),
  f('in-the-flow', FC, '  position: absolute;\n', '', 'F7'), f('other-inset', FC, 'var(--spacing-8)', 'var(--spacing-24)', 'F7'), f('seen-at-rest', FC, '  visibility: hidden;\n', '', 'F7'),
  f('pill-of-its-own-place', 'src/styles/components/message-bubble.css', '.c-datesep {', '.c-datesep { position: relative;', 'F7'),
  f('no-wheel', FD, "['touchmove', 'wheel', 'keydown']", "['touchmove', 'keydown']", 'F1'),
  f('no-bar', FD, "if (e.pointerType === 'mouse') held = true;", '', 'F1'),
  f('a-tap-brings-it', FD, "if (e.pointerType === 'mouse') held = true;", 'held = true;', 'F2'),
  f('stays', FD, 'if (left > 0) {', 'if (left > -1e9) {', 'F1', 'F2', 'F5'),
  f('goes-too-soon', FD, 'const left = lastAt + FLOAT_QUIET_MS - performance.now();', 'const left = 0;', 'F1'),
  f('two-pills', FD, "if (last - at > -leaves) { from = last - enters; to = Math.min(to, last + leaves); show('same'); return; }", '', 'F3'),
  f('late-at-a-pill', FD, 'to = next - enters;', 'to = next;', 'F3'), f('late-behind-a-pill', FD, 'to = Math.min(to, last + leaves);', '', 'F3'),
  f('never-fresh', FD, ' && now < freshTo) {', ') {', 'F2', 'F4', 'F5'), f('each-frame', FD, 'if (at > from && at < to && now < freshTo) { lookSoon(); return; }', '', 'F5'), f('none-behind-the-last', FD, '{ lookSoon(); return; }', 'return;', 'F4'),
  f('above-the-first-day', FD, "from = -Infinity; show('off'); return;", "from = -Infinity; show('on'); return;", 'F3', 'F4'),
  f('the-next-day', FD, 'seps[lo - 1].textContent', '(seps[lo] || seps[lo - 1]).textContent', 'F1', 'F3', 'F4'),
  f('deaf-to-older', FD, 'changed.observe(target, { childList: true });', '', 'F4'),
  f('old-list', FD, 'new MutationObserver(() => { again(); lookSoon(); })', 'new MutationObserver(() => { lookSoon(); })', 'F4', 'F5'),
  f('each-event', FD, 'const lookSoon = () => { if (!frame) frame', 'const lookSoon = () => { frame', 'F5'),
  f('all-pills', FD, 'if (top - at < enters)', 'for (const x of seps) x.firstElementChild.offsetTop;\n      if (top - at < enters)', 'F5'),
  f('looks-at-rest', FD, 'changed.disconnect();', '', 'F5'),
  f('read-aloud', FD, "el.setAttribute('aria-hidden', 'true');", '', 'F6'), f('blur', FC, '  backdrop-filter: none;\n', '', 'F6'), f('takes-taps', FC, '  pointer-events: none;\n', '', 'F6'), f('fades-beside', FC, 'visibility: visible; transition: none; will-change', 'visibility: visible; will-change', 'F6'),
  c('phone-focus', CH, "if (input && document.documentElement.hasAttribute('data-desktop')) input.focus();", 'if (input) input.focus();', 'D1'), c('no-focus', CH, "if (input && document.documentElement.hasAttribute('data-desktop')) input.focus();", '', 'D1'),
  c('always-mine', CH, "    let ownEmoji = '';\n    for (const k of ownKeys)", "    let ownEmoji = '❤️';\n    for (const k of ownKeys)", 'D2'), c('never-mine', CH, "if (k === 'like') { ownEmoji = '❤️'; break; }", '', 'D2'),
];
const wanted = process.argv.slice(2), list = wanted.length ? BREAKS.filter((x) => wanted.includes(x.id)) : BREAKS;
if (wanted.length && list.length !== wanted.length) { console.error('breaks: an unknown id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'lean1-')), copy = join(top, 'spixi'); process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
mkdirSync(copy);
for (const rel of spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 }).stdout.toString('utf8').split('\0').filter(Boolean)) { if (rel.startsWith('node_modules') || !existsSync(join(tree, rel))) continue; mkdirSync(dirname(join(copy, rel)), { recursive: true }); copyFileSync(join(tree, rel), join(copy, rel)); }
symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
const node = (...a) => { const r = spawnSync(process.execPath, a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return { out: String(r.stdout || '') + String(r.stderr || ''), code: r.status }; };
const run = (pin) => { const { out } = node('scripts/run-pins.mjs', '--root', copy, 'pins-lean1/' + pin); if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('no RESULT line: ' + out.slice(-600)); return [...out.matchAll(/^ {2}✗ lean1 \((\w+)\)/gmu)].map((x) => x[1]); };
const build = () => { for (const s of ['extract-strings', 'build-locales', 'build-strings-iife', 'build-demo-bundle', 'build-shells']) { const r = node('scripts/' + s + '.mjs'); if (r.code !== 0) throw new Error(s + ': ' + r.out.slice(-300)); } };
const J = (x) => JSON.stringify([...x].sort());
let good = 0, clean = true;
for (const pin of new Set(list.map((x) => x.pin))) { const red = run(pin); if (red.length) clean = false; console.log((red.length ? 'CONTROL FAILED ' : 'CONTROL ') + pin + ' red ' + J(red)); }
for (const x of list) {
  const file = join(copy, x.file), text = readFileSync(file, 'utf8'); let line;
  try { const times = text.split(x.find).length - 1; if (times !== 1) throw new Error('`find` stands ' + times + ' times'); writeFileSync(file, text.split(x.find).join(x.to)); build(); const red = run(x.pin), pass = J(red) === J(x.red); if (pass) good++; line = (pass ? 'red as planned ' : 'MISMATCH, planned ' + J(x.red) + ', red ') + J(red); } catch (e) { line = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
  console.log('BREAK ' + x.id + ': ' + line);
}
console.log('\nBREAKS: ' + good + '/' + list.length + (clean ? '' : ' (a control FAILED)')); process.exit(good === list.length && clean ? 0 : 1);

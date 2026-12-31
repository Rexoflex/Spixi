/* The deliberate breaks of the pins of this folder: BY HAND, not a pin and not in the smoke.
 *   node scripts/pins-lastpolish/breaks.mjs [<break id> …]
 * One temp copy of the tree; a CONTROL first (0 red); then per break ONE change (each `find` stands exactly once), the bundle and the pages built, the run, the file put back. PASS = the red rows are exactly the planned ones. A
 * regression that is not written here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const RE = 'src/components/wallet-receive.js', WS = 'src/components/wallet-shell.js', SO = 'src/components/soft-sheet.js', SE = 'src/components/settings-ignored.js', CSS = 'src/styles/components/soft-sheet.css';
const br = (pin) => (id, file, find, to, ...red) => ({ id, pin, file, find, to, red }), a = br('a-address'), b = br('b-payment'), c = br('c-missing-declined'), d = br('d-look');
const BREAKS = [
  a('a-share-for-a-contact', RE, 'if (onShare && !peer)', 'if (onShare)', 'A6'),
  a('a-safety-line-for-a-contact', RE, "  if (!peer) {\n    const safe", "  {\n    const safe", 'A6'),
  a('copied-is-always-said', RE, 'if (!copied) {', 'if (false) {', 'A3'),
  a('the-short-form-is-copied', RE, 'copyText(full)', 'copyText(short.textContent)', 'A3'),
  a('a-failed-copy-shows-nothing', RE, "      setWhole(true);\n      line.textContent", "      line.textContent", 'A3'),
  a('no-focus-on-the-whole-address', RE, 'if (on && had) whole.focus({ preventScroll: true });', '', 'A2'),
  a('two-sheets', RE, 'if (addrSheetLive) return addrSheetLive;', '', 'A4', 'A5'),
  a('a-sheet-without-an-address', RE, 'if (!full.trim()) return null;', '', 'A4'),
  a('an-amount-in-the-code', RE, "const qrValue = full + ':ixi';", "const qrValue = full + ':send:1';", 'A1', 'A5'),
  a('the-name-is-lost', RE, "sheetPart('h2', 'c-soft-sheet__name', who || heading)", "sheetPart('h2', 'c-soft-sheet__name', heading)", 'A1', 'A6'),
  a('no-enter-on-the-whole-address', RE, "if (e.key === 'Enter')", "if (e.key === 'x')", 'A2'),
  a('the-message-under-the-buttons', RE, "if (line.scrollIntoView) line.scrollIntoView({ block: 'nearest' });", '', 'A3'),
  a('close-is-last', SO, 'sheet.prepend(close);', 'sheet.append(close);', 'A1'),
  b('the-hyphen', WS, "replace(/^-/, '\\u2212')", "replace(/^-/, '-')", 'B1'),
  b('a-fee-under-the-mask', WS, 'if (known && tx.fee)', 'if (tx.fee)', 'B6'),
  b('a-unit-under-the-mask', WS, "if (known) amt.append(", "if (amount) amt.append(", 'B6'),
  b('the-cut-value-is-copied', WS, 'copyText(value)', 'copyText(v.textContent)', 'B3'),
  b('copied-without-a-copy', WS, "if (!copied) {", "if (false) {", 'B3'),
  b('a-failed-copy-is-silent', WS, "r.after(whole); }", "}", 'B3'),
  b('the-arrows-change-places', WS, "icon(incoming ? 'arrow-down-left' : 'arrow-up-right'", "icon(incoming ? 'arrow-up-right' : 'arrow-down-left'", 'B1', 'B5'),
  b('the-photo-is-lost', WS, 'src: tx.avatar || null, size: 64', 'src: null, size: 64', 'B1'),
  b('a-long-number-in-two-lines', WS, "if (amount.length > 11) amt.dataset.long = '';", '', 'B1'),
  b('the-round-button-is-dead', SO, "close.addEventListener('click', () => closeSheet(sheet));", '', 'B5'),
  b('the-details-stand-open', WS, 'details.hidden = true;', '', 'B2'),
  b('the-page-hides-the-details', WS, 'if (details.childElementCount && disclose) {', 'if (details.childElementCount) {', 'B8'),
  b('the-details-below-the-row', WS, '    card.append(toggle);', '    card.insertBefore(toggle, details);', 'B2', 'B6'),
  b('ixiscope-two-times', WS, "    if (b.dataset.acted !== undefined) return;\n    b.dataset.acted = '';\n    b.disabled = true;", '', 'B4'),
  b('the-state-is-lost', WS, 'stateRow.dataset.status = status;', "stateRow.dataset.status = 'confirmed';", 'B5'),
  c('up-to-date', WS, "strings.missingPayChecked || 'Checked until now'", "strings.missingTx || 'Up to date'", 'C2'),
  c('a-day-that-nobody-gave', WS, 'const since = Number(scan.since) > 0 ?', 'const since = true ?', 'C2'),
  c('milliseconds', WS, 'Number(scan.since) * 1000', 'Number(scan.since)', 'C1', 'C4'),
  c('a-card-before-the-first-report', WS, "const st = !scan ? null :", "const st = !scan ? 'done' :", 'C'),
  c('more-than-all', WS, 'Math.max(0, Math.min(100, Math.round(Number(scan.percent) || 0)))', 'Math.round(Number(scan.percent) || 0)', 'C3'),
  c('allow-two-times', SE, "      if (sent || !onUnblock) return;\n      sent = true;\n      setLoading(btn, true);\n      try { onUnblock(address); }", "      if (!onUnblock) return;\n      try { onUnblock(address); }", 'C6'),
  c('the-spoken-name-is-old', SE, "btn.setAttribute('aria-label', again + ' ' + address);", "btn.setAttribute('aria-label', 'Unblock ' + address);", 'C6'),
  c('another-picture', SE, "illustration: 'declinedEmpty'", "illustration: 'contactsEmpty'", 'C5'),
  c('a-language-without-the-day', 'src/strings/de-de.json', '"missingPayCheckedFrom": "Geprüft vom {date} bis jetzt"', '"missingPayCheckedFrom": "Geprüft bis jetzt"', 'C7'),
  c('a-word-of-another-place', 'src/strings/fr-fr.json', '"missingPayNow": "Maintenant"', '"missingPayNow": "à l’instant"', 'C7'),
  d('a-rule-for-every-sheet', CSS, '.c-sheet--soft > .c-sheet__content { flex: 1 1 auto;', '.c-sheet > .c-sheet__content { flex: 1 1 auto;', 'D1', 'D4'),
  d('the-buttons-leave-the-sheet', CSS, '.c-sheet--soft > .c-sheet__content { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }', '.c-sheet--soft > .c-sheet__content { }', 'D4'),
  d('a-dark-plate', CSS, 'background: var(--surface-qr);', 'background: var(--surface-sheet);', 'D4'),
  d('an-address-that-cannot-be-selected', CSS, '-webkit-user-select: text; user-select: text; }', '}', 'D4'),
  d('a-token-of-the-app', CSS, '  --soft-field-strength: 0.72;', '  --surface-sheet: 0.72;', 'D1'),
  d('a-page-without-the-style', 'src/shells/contact_details.html', '<link rel="stylesheet" href="../styles/components/soft-sheet.css">', '', 'D3'),
];
const wanted = process.argv.slice(2), list = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (wanted.length && list.length !== wanted.length) { console.error('breaks: an unknown id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'lastpolish-')), copy = join(top, 'spixi'); process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
mkdirSync(copy);
for (const rel of spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 }).stdout.toString('utf8').split('\0').filter(Boolean)) { if (rel.startsWith('node_modules') || !existsSync(join(tree, rel))) continue; mkdirSync(dirname(join(copy, rel)), { recursive: true }); copyFileSync(join(tree, rel), join(copy, rel)); }
symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules')); symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
const node = (...a) => { const r = spawnSync(process.execPath, a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return { out: String(r.stdout || '') + String(r.stderr || ''), code: r.status }; };
const pinRun = (mod) => { const { out } = node('scripts/run-pins.mjs', '--root', copy, mod); if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('no RESULT line: ' + out.slice(-600)); return out; };
const RUN = Object.fromEntries(['a-address', 'b-payment', 'c-missing-declined', 'd-look'].map((mod) => [mod, () => [...pinRun('pins-lastpolish/' + mod).matchAll(/^ {2}✗ lastpolish (?:\((\w+)\)|.*?(threw))/gmu)].map((x) => (/threw/.test(x[0].slice(0, 60)) ? 'threw' : x[1]))]));
const build = () => { for (const s of ['build-demo-bundle', 'build-shells']) { const r = node('scripts/' + s + '.mjs'); if (r.code !== 0) throw new Error(s + ': ' + r.out.slice(-300)); } };
const J = (x) => JSON.stringify([...x].sort());
let good = 0, clean = true;
for (const pin of new Set(list.map((b) => b.pin))) { const red = RUN[pin](); if (red.length) clean = false; console.log((red.length ? 'CONTROL FAILED ' : 'CONTROL ') + pin + ' red ' + J(red)); }
for (const b of list) {
  const file = join(copy, b.file), text = readFileSync(file, 'utf8'); let line;
  try { let now = text; for (const [find, to] of [[b.find, b.to], ...(b.and ? [b.and] : [])]) { const n = now.split(find).length - 1; if (n !== 1) throw new Error('`find` stands ' + n + ' times'); now = now.split(find).join(to); } writeFileSync(file, now); build(); const red = RUN[b.pin](), pass = J(red) === J(b.red); if (pass) good++; line = (pass ? 'red as planned ' : 'MISMATCH, planned ' + J(b.red) + ', red ') + J(red); } catch (e) { line = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
  console.log('BREAK ' + b.id + ': ' + line);
}
console.log('\nBREAKS: ' + good + '/' + list.length + (clean ? '' : ' (a control FAILED)')); process.exit(good === list.length && clean ? 0 : 1);

/* The deliberate breaks of the b-* pins. BY HAND, not a pin, not in the smoke:  node scripts/pins-ag2/breaks-b.mjs [<break id> …]
 * The runner is the one of pins-ag1/breaks-b.mjs: one temp copy of the tree, a CONTROL first (0 red), then per break ONE replacement
 * (`find` stands exactly once), the bundle and the shells built, the pin, the file put back. PASS = the red rows are exactly `red`. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const F = 'src/components/agent-format.js', JS = 'src/components/agent-chat.js', B = 'src/components/message-bubble.js', CHAT = 'src/shells/chat.html';
const f = (id, find, to, ...red) => ({ id, pin: 'b-format', file: F, find, to, red });
const c = (id, file, find, to, ...red) => ({ id, pin: 'b-chat', file, find, to, red });
const BREAKS = [
  /* the subset */
  f('sign-in-a-word', "near = c === '_' ? agfWord : agfTight;", "near = c === '_' ? agfWord : () => false;", 'F1'),
  f('sign-of-four', "if (c === '*' ? len > 3 :", "if (c === '*' ? len > 9 :", 'F1'),
  f('escaped-sign', String.raw`if (before === '\\') continue;`, '', 'F1'),
  f('title-size', "m[1].length === 1 ? 'h1' : 'h2'", "'h1'", 'F1'),
  f('row-number', String.raw`/\d/.test(row.mark) ? row.mark : ''`, "''", 'F1', 'F5', 'F7'),
  /* hostile */
  f('markup-of-a-run', 'if (opts.onText) opts.onText(run, parent); else parent.append(run);', "parent.insertAdjacentHTML('beforeend', run);", 'F1', 'F2', 'F3', 'F7'),
  f('markup-in-code', 'document.createTextNode(b.text)', "...document.createRange().createContextualFragment(b.text || ' ').childNodes", 'F1', 'F2', 'F5'),
  f('class-of-the-language', "pre = agfEl('pre', 'pre', code);", "pre = agfEl('pre', 'pre ' + b.src.split('\\n')[0], code);", 'F1', 'F2', 'F5'),
  f('hidden-words-at-a-fence', 'if (info && (coded', 'if (false && (coded', 'F1', 'F2'),
  /* a line with an address */
  f('address-line-formatted', 'c.hit ? null : own(s)', 'own(s)', 'F7'),
  f('address-of-our-own', 'if (nodes && !(linked && agfLinks(nodes).length)) return nodes;', 'if (nodes) return nodes;', 'F7'),
  f('address-line-prefix', 'const c = chat(whole), from = whole.trimEnd().length - s.trimEnd().length,', 'const c = chat(whole), from = 0,', 'F1', 'F3', 'F7'),
  f('address-after-a-name', String.raw`unsure = s.includes('@') && /\/|www\./i.test(s);`, 'unsure = false;', 'F7'),
  f('name-at-the-edge-of-a-cell', String.raw` && !(c.unsure && /[^\s|]\|/.test(s))`, '', 'F7'),
  f('blanks-at-the-end', 'from = whole.trimEnd().length - s.trimEnd().length,', 'from = whole.length - s.length,', 'F1'),
  f('line-ends-of-windows', String.raw`text.replace(/\r\n/g, '\n').split`, 'text.split', 'F1'),
  f('words-at-a-fence-source', "src: l, lines: [coded", 'src: info, lines: [coded', 'F5'),
  f('address-of-a-cell', "if (cells && linked && cells.flatMap((x) => agfLinks(x)).join('\\n') !== c.links.join('\\n')) cells = null;", '', 'F1', 'F7'),
  f('mark-over-a-cell', 'else if (c.spans.every(inOne) && !', 'else if (!', 'F1'),
  f('address-in-a-head', 'return head.wide ? null : { sides', 'return { sides', 'F1'),
  f('address-over-the-budget', "lines: linked ? src.split('\\n')", "lines: false ? src.split('\\n')", 'F7'),
  f('address-in-a-long-text', 'const linked = text.length <= LINKIFY_MAX,', 'const linked = true,', 'F4', 'F7'),
  f('address-at-a-fence', 'coded = chat(l).hit || chat(info).hit;', 'coded = false;', 'F1'),
  f('code-of-a-chat', "w = k === 'pre' ? 3 : 1;", 'w = 1;', 'F1'),
  f('link-in-a-mark', '(AGF_TAG[k] ? [[a, a + 1], [b - 1, b]] : [[a, b]])', '[[a, b]]', 'F7'),
  f('head-read-again', 'if (seen !== n) {', 'if (true) {', 'F4'),
  f('wide-row', 'if (row.wide) cell.colSpan = n;', '', 'F1'),
  /* limits */
  f('no-length', 'if (text.length > AGENT_TEXT_MAX)', 'if (false)', 'F4'),
  f('no-depth', 'if (depth > AGF_DEPTH) return false;', '', 'F4'),
  f('no-columns', "sides.length > AGF_COLS || L[n].split('|').length > 4 * AGF_COLS || ", '', 'F4'),
  f('no-rows', 'rows.length <= AGF_ROWS && ', '', 'F4'),
  f('no-parts', 'parts = ctx.parts - 1;', '', 'F4'),
  f('slow-search', "before = i ? (/[\\uDC00-\\uDFFF]/.test(s[i - 1])", "before = i ? (/[\\uDC00-\\uDFFF]/.test(s.slice(0, i).split('').pop())", 'F4'),
  /* growing */
  f('grow-code-new', "if (b.k === 'pre') {\n    let same", "if (b.k === 'pre') {\n    return null;\n    let same", 'F6'),
  f('grow-all-new', 'while (same && n < was.length', 'while (false && n < was.length', 'F6'),
  f('grow-table-sides', "if (table) agfSidesOf(b, el.querySelector('table')); else", 'if (!table)', 'F5'),
  f('grow-old-rows', 'while (into.children.length > same - off) into.lastElementChild.remove();', '', 'F5'),
  f('grow-old-blocks', 'for (const x of was.slice(n)) if (!made[0] || x.el !== made[0].el) x.el.remove();', '', 'F5'),
  f('closing-fence-shown', "code.pop();   //", ";   //", 'F1'),
  f('fence-read-twice', '([^]*)$/.exec(l);', '([^`]*)$/.exec(l);', 'F4'),
  f('table-of-one-column', 'sides.length < 2 || ', '', 'F1'),
  c('grow-to-a-sign', JS, String.raw`/[^\P{L}\u2139]/u.test(text)`, String.raw`/\p{L}/u.test(text)`, 'C3'),
  f('fence-in-a-row', 'if (r && agfFence(r[3])) {', 'if (false) {', 'F1'),
  f('fence-cuts-each-line', 'code.map((x) => x.slice(cut))', "code.map((x) => x.replace(new RegExp('^\\\\s{0,' + m[1].length + '}'), ''))", 'F1'),
  f('fence-in-a-row-source', '...(held && {', '...(false && {', 'F5'),
  f('bold-before-a-number', '/[0-9]/.test(after) && !/[:.,!?%\\uFF1A\\uFF0C\\u3001\\u3002\\uFF01\\uFF1F]/.test(before)', '/[0-9]/.test(after)', 'F1'),
  f('power-as-a-mark', '/[0-9]/.test(after) && !/[:.,!?%\\uFF1A\\uFF0C\\u3001\\u3002\\uFF01\\uFF1F]/.test(before)', 'false', 'F1'),
  f('letters-of-ascii-only', '[\\p{Script=Latin}\\p{Script=Greek}\\p{Script=Cyrillic}0-9/\\\\]', '[A-Za-z0-9/\\\\]', 'F1'),
  f('sign-of-two-units', "(/[\\uDC00-\\uDFFF]/.test(s[i - 1]) ? s.slice(Math.max(0, i - 2), i) : s[i - 1])", 's[i - 1]', 'F1'),
  f('path-cut', String.raw`/[\p{L}\p{N}/\\]/u.test(c);   // and`, String.raw`/[\p{L}\p{N}]/u.test(c);   // and`, 'F1'),
  f('cards-not-counted', 'parts -= 10;', 'parts--;', 'F4'),
  f('cells-not-counted', 'parts -= sides.length - rows[rows.length - 1].cells.length;', '', 'F4'),
  f('grow-list-marks', ' else agfMarks(el);', '', 'F5'),
  f('grow-bare-row', ' - (was.open ? 1 : 0), b.rows', ', b.rows', 'F5'),
  f('grow-to-a-bare-row', 'b.rows.length - (b.open ? 1 : 0)', 'b.rows.length', 'F5'),
  /* the page */
  c('format-every-chat', JS, "format = on && fmt === '1';", "format = fmt === '1';", 'C1'),
  c('format-with-no-word', JS, "format = on && fmt === '1';", 'format = on;', 'C1', 'C3'),
  c('format-my-text', JS, "format && rec.direction !== 'sent' ?", 'format ?', 'C1'),
  c('format-emoji', B, 'el.dataset.emojiOnly === undefined && renderText', 'renderText', 'C1'),
  c('edited-again', CHAT, '!!rec.edited && (isSent || !agentChat.on)', '!!rec.edited', 'C2', 'C5'),
  c('edited-never', CHAT, '!!rec.edited && (isSent || !agentChat.on)', '!!rec.edited && !isSent && !agentChat.on', 'C2'),
  c('grow-never', CHAT, 'if (!agentChat.grow(row, rec.text)) return false;', 'return false;', 'C3', 'C4', 'C8'),
  c('grow-while-quoted', CHAT, 'for (const r of model.values()) if (r.replyTo === id) return false;\n', '', 'C3'),
  c('grow-in-select-mode', CHAT, " || box.hasAttribute('data-selecting') || rec.eventChip", ' || rec.eventChip', 'C3'),
  c('grow-emoji', JS, String.raw` && /[^\P{L}\u2139]/u.test(text) && row`, ' && row', 'C3'),
  c('grow-pulls-the-reader', CHAT, 'logEndTop() - box.scrollTop < 24)', 'logEndTop() - box.scrollTop < 400)', 'C4', 'C8'),
  c('grow-loses-the-end', JS, '      if (end) pin();\n', '', 'C4', 'C8'),
  c('state-draws-nothing', CHAT, 'if (look && firstRenderDone) renderLog();', '', 'C5'),
  c('links-by-the-first-text', B, 'whole.length > LINKIFY_MAX', 'text.length > LINKIFY_MAX', 'C8'),
  c('links-of-old-blocks', F, 'same = agfBig(text) === agfBig(st.opts.text);', 'same = true;', 'C8'),
  c('grow-focus-lost', JS, 'if (inRow && !at.isConnected) row.focus({ preventScroll: true });', '', 'C8'),
  c('grow-hides-the-button', CHAT, "    stl.toggleAttribute('data-visible', stlAway() > 200);   // the log got", '    // the log got', 'C8'),
  c('slide-with-no-way-out', CHAT, 'bootRepinEnd = 0; toEndUntil = 0;', 'bootRepinEnd = 0;', 'C8'),
  c('grow-leaves-the-slide', CHAT, 'performance.now() < toEndUntil || ', '', 'C8'),
  c('grow-to-a-picture', CHAT, ' || rec.eventChip || mediaUrlOf(rec.text)) return false;', ' || rec.eventChip) return false;', 'C3'),
  c('grow-paid', CHAT, 'faceChanged && !!rec.paid === paidBefore && faceBefore', 'faceChanged && faceBefore', 'C3'),
  c('quote-with-marks', CHAT, 'text = stripFormat(String(rec.text || ', 'text = (String(rec.text || ', 'C7'),
  c('copy-always-claims', F, "if (!ok) { show(false); if (code.textContent && opts.onCopyFail) opts.onCopyFail(); return; }", '', 'C6'),
];
const only = process.argv.slice(2);
const picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'ag2-breaks-b-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
for (const f of execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')) {
  if (!f || !existsSync(join(tree, f))) continue;
  mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f));
}
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28 });
const run = (pin) => {
  for (const x of ['scripts/build-demo-bundle.mjs', 'scripts/build-shells.mjs']) { const b = node(x); if (b.status) throw new Error(x + ' failed: ' + (b.stderr || b.stdout).slice(-300)); }
  const r = node('scripts/run-pins.mjs', 'pins-ag2/' + pin), out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300));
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

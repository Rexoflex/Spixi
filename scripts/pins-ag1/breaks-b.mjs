/* The deliberate breaks of the b-* pins. BY HAND, not a pin, not in the smoke:  node scripts/pins-ag1/breaks-b.mjs [<break id> …]
 * ONE temp copy of the tree (tracked + untracked files; node_modules linked), a CONTROL first (0 red), then per break ONE replacement
 * (`find` stands exactly once), the bundle and the shells built, the pin, the file put back. PASS = the red rows are exactly `red`. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const JS = 'src/components/agent-chat.js', CHAT = 'src/shells/chat.html', CSS = 'src/styles/agent.css', ILLO = 'src/styles/components/illo-moment.css';
const BREAKS = [
  { id: 'card-markup', pin: 'b-card', file: JS, find: 'b.textContent = name; el.append(b);', to: 'b.innerHTML = name; el.append(b);', red: ['C1'] },
  { id: 'card-replace', pin: 'b-card', file: JS, find: "String(tpl).split('{name}').forEach((part, i) => {", to: "String(tpl).replace(/\\{name\\}/g, name).split('{name}').forEach((part, i) => {", red: ['C1', 'C7'] },
  { id: 'card-no-rename', pin: 'b-card', file: CHAT, find: '    agentChat.rename();\n', to: '', red: ['C1', 'C7'] },
  { id: 'name-not-clean', pin: 'b-card', file: JS, find: 'const n = cleanName(getName());', to: "const n = String(getName() || '').trim();", red: ['C7'] },
  { id: 'name-no-limit', pin: 'b-card', file: JS, find: 'capGraphemes(n, 60) || n', to: 'n', red: ['C7'] },
  { id: 'name-no-bound', pin: 'b-card', file: JS, find: 'c.length > 240', to: 'false', red: ['C7'] },
  { id: 'name-rename-raw', pin: 'b-card', file: JS, find: '      const name = askName();\n', to: "      const name = getName() || '';\n", red: ['C7'] },
  { id: 'card-lost-in-render', pin: 'b-card', file: CHAT, find: 'agentChat.keep(); agentWork.keep();', to: 'agentWork.keep();', red: ['C1'] },
  { id: 'card-as-row', pin: 'b-card', file: JS, find: "card.setAttribute('role', 'group');", to: "card.setAttribute('role', 'group'); card.dataset.msgid = 'ask';", red: ['C2'] },
  { id: 'card-two-verbs', pin: 'b-card', file: JS, find: '      if (!asking) return;\n      const had = node.contains(document.activeElement);\n', to: '      const had = false;\n', red: ['C3'] },
  { id: 'card-line-at-end', pin: 'b-card', file: JS, find: 'const at = asking ? null :', to: 'const at = asking || after ? null :', red: ['C3', 'C6'] },
  { id: 'card-loose-state', pin: 'b-card', file: JS, find: "on = state === '1';", to: "on = !!state && state !== '0' && state !== 'ask';", red: ['C4'] },
  { id: 'card-focus-lost', pin: 'b-card', file: JS, find: 'focused = e.target; });', to: 'focused = null; });', red: ['C5'] },
  { id: 'look-no-attribute', pin: 'b-look', file: CSS, find: ':root[data-agent-chat] .c-bubble-row[data-agent-text] > .c-bubble {', to: ':root .c-bubble-row > .c-bubble {', red: ['L1', 'L7'] },
  { id: 'look-pattern-everywhere', pin: 'b-look', file: CSS, find: ':root[data-agent-chat] .c-chat-canvas {', to: ':root .c-chat-canvas {', red: ['L1', 'L3'] },
  { id: 'look-sent-too', pin: 'b-look', file: JS, find: "on && row.dataset.direction === 'received' &&", to: 'on &&', red: ['L2'] },
  { id: 'look-new-rows-missed', pin: 'b-look', file: JS, find: 'row(el) { if (on) mark(el); return el; }', to: 'row(el) { return el; }', red: ['L1', 'L2', 'L7', 'L8'] },
  { id: 'look-writes-pref', pin: 'b-look', file: JS, find: "root.toggleAttribute('data-agent-chat', on);", to: "root.toggleAttribute('data-agent-chat', on); localStorage.setItem('spixi.chat.pattern', '0');", red: ['L3'] },
  { id: 'look-always-on', pin: 'b-look', file: JS, find: '  return {\n    get on()', to: "  root.setAttribute('data-agent-chat', '');\n  return {\n    get on()", red: ['L3', 'L4'] },
  { id: 'look-no-flag', pin: 'b-look', file: CHAT, find: '        agent: agentChat.on,\n', to: '', red: ['L5'] },
  { id: 'look-album-cells', pin: 'b-look', file: CSS, find: ':root[data-agent-chat] .messages > .c-bubble-row[data-direction="received"] {', to: ':root[data-agent-chat] .c-bubble-row[data-direction="received"] {', red: ['L6'] },
  { id: 'look-pulse-ground', pin: 'b-look', file: CSS, find: 'border-radius: var(--radius-20); animation-name: c-agent-jump; }', to: 'border-radius: var(--radius-20); }', red: ['L7'] },
  { id: 'calm-every-canvas', pin: 'b-look', file: CSS, find: ':root[data-agent-chat][data-chat-ground="flat"]:not([data-chat-sent]) .messages {\n  --surface-agent-answer: #F1F3F6;', to: ':root[data-agent-chat][data-chat-ground]:not([data-chat-sent]) .messages {\n  --surface-agent-answer: #F1F3F6;', red: ['L10'] },
  { id: 'calm-one-canvas-more', pin: 'b-look', file: CSS, find: ':root[data-agent-chat][data-chat-ground="flat"]:not([data-chat-sent]) .messages {\n  --surface-agent-answer: #F1F3F6;', to: ':root[data-agent-chat][data-chat-ground="ocean"]:not([data-chat-sent]) .messages, :root[data-agent-chat][data-chat-ground="flat"]:not([data-chat-sent]) .messages {\n  --surface-agent-answer: #F1F3F6;', red: ['L10'] },
  { id: 'calm-over-a-picked-colour', pin: 'b-look', file: CSS, find: ':root[data-agent-chat][data-chat-ground="flat"]:not([data-chat-sent]) .messages {\n  --surface-agent-answer: #F1F3F6;', to: ':root[data-agent-chat][data-chat-ground="flat"] .messages {\n  --surface-agent-answer: #F1F3F6;', red: ['L10'] },
  { id: 'calm-in-a-normal-chat', pin: 'b-look', file: CSS, find: ':root[data-agent-chat][data-chat-ground="flat"]:not([data-chat-sent]) .messages {\n  --surface-agent-answer: #F1F3F6;', to: ':root[data-chat-ground="flat"]:not([data-chat-sent]) .messages {\n  --surface-agent-answer: #F1F3F6;', red: ['L1', 'L10'] },
  { id: 'calm-on-the-composer', pin: 'b-look', file: CSS, find: ':root[data-agent-chat][data-chat-ground="flat"]:not([data-chat-sent]) .messages {\n  --surface-agent-answer: #F1F3F6;', to: ':root[data-agent-chat][data-chat-ground="flat"]:not([data-chat-sent]) {\n  --surface-agent-answer: #F1F3F6;', red: ['L10', 'L11'] },
  { id: 'calm-gone', pin: 'b-look', file: CSS, find: ':root[data-agent-chat][data-chat-ground="flat"]:not([data-chat-sent]) .messages {\n  --surface-agent-answer: #F1F3F6;', to: ':root[data-agent-chat][data-chat-ground="flats"]:not([data-chat-sent]) .messages {\n  --surface-agent-answer: #F1F3F6;', red: ['L10', 'L11'] },
  { id: 'calm-hook-lost-on-a-part', pin: 'b-look', file: CSS, find: ':not([data-chat-sent]) [data-selecting]', to: ' [data-selecting]', red: ['L10'] },
  { id: 'calm-white-ink', pin: 'b-look', file: CSS, find: '--text-bubble-sent: var(--neutral-950);', to: '--text-bubble-sent: #ffffff;', red: ['L11'] },
  { id: 'calm-faded-time', pin: 'b-look', file: CSS, find: '--bubble-meta-opacity-sent: 1;', to: '--bubble-meta-opacity-sent: 0.7;', red: ['L11'] },
  { id: 'look-pulse-reduced', pin: 'b-look', file: CSS, find: '{ animation: none; box-shadow: inset 0 0 0 var(--outline-width-2)', to: '{ animation: none; outline: inset 0 0 0 var(--outline-width-2)', red: ['L7'] },
  { id: 'look-no-reserve', pin: 'b-look', file: CSS, find: '> .c-bubble__meta { min-height: var(--spacing-24); }', to: '> .c-bubble__meta { max-height: var(--spacing-24); }', red: ['L8'] },
  { id: 'select-no-hold', pin: 'b-look', file: CHAT, find: '    agentChat.beforeSelect(row);\n', to: '', red: ['L9'] },
  { id: 'select-hold-start-only', pin: 'b-look', file: JS, find: '      putBack();\n      if (log.dataset.selecting !== undefined) { note(); return; }', to: '      if (log.dataset.selecting !== undefined) { putBack(); note(); return; }', red: ['L9'] },
  { id: 'select-hold-cut-row', pin: 'b-look', file: JS, find: '(r.top < box.top ? 2 : id === pressed ? 0 : 1)', to: '(id === pressed ? 0 : r.top < box.top ? 2 : 1)', red: ['L9'] },
  { id: 'select-hold-every-chat', pin: 'b-look', file: JS, find: 'if (!on || place) return;', to: 'if (place) return;', red: ['L9'] },
  { id: 'file-free-selector', pin: 'b-look', file: CSS, find: '.c-agent-mark svg {', to: '.c-avatar svg {', red: ['L1'] },
  { id: 'line-sticks-at-end', pin: 'b-card', file: JS, find: '      else { mount(null, false); return; }   // its message is gone, so the line goes\n', to: '      else log.append(node);\n', red: ['C6'] },
  { id: 'line-empty-log', pin: 'b-card', file: JS, find: '(r) => !after || r.dataset.msgid === after', to: '(r) => r.dataset.msgid === after', red: ['C6'] },
  { id: 'sub-over-online', pin: 'b-sub', file: JS, find: 'if (!offline || online) return text;', to: 'if (!offline) return text;', red: ['S1'] },
  { id: 'sub-every-chat', pin: 'b-sub', file: JS, find: "offline = on && off === '1';", to: "offline = off === '1';", red: ['S1'] },
  { id: 'art-rule-lost', pin: 'b-art', file: ILLO, find: '.il-rise {', to: '.il-rist {', red: ['A1', 'A2'] },
  { id: 'art-value-changed', pin: 'b-art', file: ILLO, find: 'scale(.92)', to: 'scale(.93)', red: ['A1', 'A2'] },
  { id: 'art-new-drawing', pin: 'b-art', file: 'src/components/member-sheet.js', find: "import { createAvatar", to: "import { illoRating } from './illustrations.js';\nimport { createAvatar", red: ['A3'] },
  { id: 'art-whole-sheet', pin: 'b-art', file: CHAT, find: 'components/illo-moment.css"', to: 'components/illo.css"', red: ['A4'] },
];
const only = process.argv.slice(2);
const picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'ag1-breaks-b-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
for (const f of execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')) {
  if (!f || !existsSync(join(tree, f))) continue;
  mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f));
}
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28 });
const run = (pin) => {
  for (const x of ['scripts/build-demo-bundle.mjs', 'scripts/build-shells.mjs']) { const b = node(x); if (b.status) throw new Error(x + ' failed: ' + (b.stderr || b.stdout).slice(-300)); }
  const r = node('scripts/run-pins.mjs', 'pins-ag1/' + pin), out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300));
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

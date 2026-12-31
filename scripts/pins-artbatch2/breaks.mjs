/* artbatch2 — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-artbatch2/breaks.mjs [<break id> …]
 * ONE temp copy of the tree (tracked + untracked-not-ignored files; `node_modules` linked). A CONTROL runs first (0 red). Then, per
 * break: ONE replacement in ONE source file (`find` must stand exactly once), the build steps that the file needs, the pin module,
 * and the file is put back. PASS = the red rows are exactly `red` (the row tag in brackets) and nothing else is red; `key` = a clause
 * name that the red row must print as false. Prints `BREAKS: k/n red for exactly their reason`; exit 1 otherwise.
 * LIMITS: the set is the one written here. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const FB = 'src/components/format-bar.js', FC = 'src/styles/components/format-bar.css', GEN = 'scripts/generate-chat-pattern.mjs', TK = 'src/styles/tokens.css';
const CH = 'src/shells/chat.html', ST = 'src/shells/settings.html', HO = 'src/shells/home.html', MB = 'src/styles/components/message-bubble.css', LS = 'src/components/launch-shell.js';
const A = 'pins-artbatch2/a-format-bar', B = 'pins-artbatch2/b-patterns', C = 'pins-artbatch2/c-small', W = 'pins-artbuild2/a-welcome';
const BREAKS = [
  /* the format bar */
  { id: 'f1-no-close', pin: A, file: FB, find: '{ if (bySelection) close(); }', to: '{ /* */ }', red: ['(1)'], also: ['(2)', '(4)', '(5)', '(6)'], key: 'closesEmpty' },
  { id: 'f2-above-again', pin: A, file: FC, find: '  order: 1;   /* after', to: '  position: absolute; bottom: calc(100% + 2px); order: 1;   /* after', red: ['(3)'], key: 'phoneUnder' },
  { id: 'f3-desktop-order', pin: A, file: FC, find: ':root[data-desktop] .c-fmtbar { order: -1; margin-block-start: 0; }', to: '', red: ['(3)'], key: 'desktopAbove' },
  { id: 'f4-phone-order', pin: A, file: FC, find: '  order: 1;   /* after', to: '  order: -1;   /* after', red: ['(3)'], key: 'phoneUnder' },
  { id: 'f5-ime', pin: A, file: FB, find: 'if (composing || held) return;', to: 'if (held) return;', red: ['(2)'], also: ['(4)', '(5)', '(6)'], key: 'noOpen' },
  { id: 'f6-held', pin: A, file: FB, find: 'if (composing || held) return;', to: 'if (composing) return;', red: ['(6)'], key: 'held' },
  { id: 'f14-right-click', pin: A, file: FB, find: "if (e.pointerType === 'mouse' && (e.button || (mac && e.ctrlKey))) return;", to: '', red: ['(6)'], key: 'rightClick' },
  { id: 'f7-editing', pin: A, file: FB, find: '    if (editing) return;\n', to: '', red: ['(5)'], key: 'steady' },
  { id: 'f8-listeners', pin: A, file: FB, find: "input.addEventListener('blur', () => { if (!held) hear(false); });", to: '', red: ['(8)'], key: 'blur0' },
  { id: 'f9-pressed', pin: A, file: FB, find: "String(!!fmtWrapped(spans, s, e, b.dataset.fmt))", to: "'false'", red: ['(4)'], also: ['(5)'], key: 'outside' },
  { id: 'f10-third-tap', pin: A, file: FB, find: 'composing || performance.now() - shownAt < TAP_GUARD_MS', to: 'composing', red: ['(5)'], key: 'thirdTap' },
  { id: 'f11-gone', pin: A, file: FB, find: "if (!el.isConnected) { hear(false); return; }", to: '', red: ['(8)'], key: 'gone' },
  { id: 'f12-rec', pin: A, file: FC, find: '.c-composer[data-rec] > .c-fmtbar { display: none; }', to: '.c-composer[data-none] > .c-fmtbar { display: none; }', red: ['(3)'], key: 'recHides' },
  { id: 'f13-mute', pin: A, file: FB, find: '{ muted = selected(); close(); }', to: '{ close(); }', red: ['(1)'], key: 'toggleMutes' },
  /* the patterns */
  { id: 'p1-head', pin: B, file: CH, find: "if(s!=='rings')s='dunes'", to: "s='dunes'", red: ['(P2)'], key: 'head' },
  { id: 'p2-live', pin: B, file: CH, find: "if (s !== 'rings') s = 'dunes'", to: "if (s !== 'rings' && s !== 'contours') s = 'dunes'", red: ['(P2)'], key: 'live' },
  { id: 'p3-settings', pin: B, file: ST, find: "if (st === 'rings') patternStyle", to: "if (st === 'rings' || st === 'contours') patternStyle", red: ['(P2)'], also: ['(P1)'], key: 'settings' },
  { id: 'p4-default-head', pin: B, file: CH, find: "if(s!=='rings')s='dunes'", to: "if(s!=='rings')s='rings'", red: ['(P2)'], key: 'head' },
  { id: 'p5-default-settings', pin: B, file: ST, find: "let patternStyle = 'dunes';", to: "let patternStyle = 'rings';", red: ['(P2)'], also: ['(P1)'], key: 'settings' },
  { id: 'p6-desktop-size', pin: B, file: GEN, find: ':root[data-desktop] { --chat-pattern-size-dunes: max(1320px, 100vw) max(1980px, 150vw); }', to: '', red: ['(P3)'], key: 'desktop' },
  { id: 'p7-address', pin: B, file: GEN, find: '<defs>${defs}</defs>', to: '<defs>${defs}<image href="https://example.org/a.png"/></defs>', red: ['(P3)'], key: 'closed' },
  { id: 'p8-dunes-glow', pin: B, file: GEN, find: '  --chat-pattern-k: var(--chat-dunes-k);   /* per canvas in dark */\n', to: '  --chat-pattern-k: var(--chat-dunes-k);\n  --chat-pattern-glow: radial-gradient(#fff, #000);\n', red: ['(P4)'], key: 'all' },
  { id: 'p9-glow-constant', pin: B, file: GEN, find: 'min(1, calc(var(--chat-pattern-opacity) * 100))', to: '1', red: ['(P4)'], key: 'glowOff' },
  { id: 'p11-glow-colour', pin: B, file: TK, find: '--chat-glow-a: 1, 35, 26; --chat-glow-b: 21, 7, 51; ', to: '', red: ['(P4)'], key: 'all' },
  { id: 'p10-dunes-strong', pin: B, file: TK, find: '--chat-dunes-k: 1.05;', to: '--chat-dunes-k: 1.9;', red: ['(P5)'] },
  /* the small pieces */
  { id: 's1-name-tone', pin: C, file: MB, find: '--name-la: #D34303;', to: '--name-la: #E8733F;', red: ['(S1)'], key: 'light' },
  { id: 's2-link', pin: C, file: TK, find: '--text-link: #3A4BBF;', to: '--text-link: var(--info-300);', red: ['(S2)'] },
  { id: 's3-fname', pin: C, file: 'src/styles/base.css', find: ".c-fname__stem::after, .c-fname__tail::before { content: '\\200B'; }", to: '', red: ['(S3)'] },
  { id: 's3b-pre', pin: C, file: 'src/styles/base.css', find: '.c-fname__tail { flex: none; white-space: nowrap; }', to: '.c-fname__tail { flex: none; white-space: pre; }', red: ['(S3)'] },
  { id: 's4-href', pin: C, file: 'src/components/overlay.js', find: "'button, a[href],", to: "'button, [href],", red: ['(S5)'] },
  { id: 's5-slot', pin: C, file: HO, find: 'header.before(chatsCardSlot);', to: 'header.after(chatsCardSlot);', red: ['(S6)'], also: ['(S7)'], key: 'phoneBefore' },
  { id: 's6-close-at-once', pin: C, file: HO, find: 'dropHintCard(true);', to: 'dropHintCard();', red: ['(S6)'], key: 'phoneCollapses' },
  { id: 's7-update-alone', pin: C, file: HO, find: 'return !!updateCard || nudgeOpen !== null\n', to: 'return nudgeOpen !== null\n', red: ['(S7)'], key: 'alone' },
  { id: 's8-chip', pin: C, file: MB, find: '.c-bubble__sender .c-badge.c-bubble__role[data-type] { background: #E8ECFB; color: #3A4BBF; }', to: '.c-bubble__sender .c-badge.c-bubble__role[data-type] { background: #E8ECFB; color: #A9B8FF; }', red: ['(S2)'] },
  /* the welcome pin of artbuild2 (its last reader's MINOR); the script itself is not changed by this batch */
  { id: 'w1-old-line', pin: W, file: LS, find: "const tx = Math.max(-side, Math.min(side, dx)) * (past ? 0.18 : 1);", to: "const tx = p === raw ? Math.max(-side, Math.min(side, dx)) : dx * 0.18;", red: ['(4)'], key: 'backStops' },
  { id: 'w2-no-go', pin: W, file: LS, find: "    if (endDrag()) go(st.slide);                 // a press", to: "    endDrag();                 // a press", red: ['(4)'], key: 'pressEnds' },
];
const only = process.argv.slice(2);
const picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'artbatch2-breaks-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
const files = execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter((f) => f && existsSync(join(tree, f)));
for (const f of files) { mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f)); }
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const build = (file) => { const steps = [...(/chat-pattern/.test(file) ? ['generate-chat-pattern'] : []), ...(/components\/[^/]*\.js$/.test(file) ? ['build-demo-bundle'] : []), 'build-shells'];
  for (const s of steps) { const r = node('scripts/' + s + '.mjs'); if (r.status) throw new Error(s + ' failed: ' + (r.stderr || r.stdout).slice(-300)); } };
const run = (pin) => { const r = node('scripts/run-pins.mjs', pin); const out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300)); return out.split('\n').filter((l) => /^\s*✗/.test(l)); };
const tagOf = (l) => (/\((?:[PS]?\d+(?:–S\d+)?)\)/.exec(l) || ['?'])[0];
let good = 0;
for (const pin of new Set(picked.map((b) => b.pin))) { const red = run(pin); if (red.length) { console.log('CONTROL RED ' + pin + ': ' + red[0].slice(0, 300)); process.exit(1); } }
console.log('control: green');
for (const b of picked) {
  const p = join(tmp, b.file), was = readFileSync(p, 'utf8');
  let why = '';
  if (was.split(b.find).length !== 2) why = 'find stands ' + (was.split(b.find).length - 1) + ' times';
  else {
    writeFileSync(p, was.replace(b.find, () => b.to));
    try {
      build(b.file);
      const red = run(b.pin), tags = red.map(tagOf);
      const row = red.find((l) => tagOf(l) === b.red[0]) || '';
      if (!b.red.every((t) => tags.includes(t))) why = 'not red: ' + b.red + ' (red: ' + tags + ')';
      else if (tags.some((t) => !b.red.includes(t) && !(b.also || []).includes(t))) why = 'more red than planned: ' + tags;
      else if (b.key && !new RegExp('"' + b.key + '":(?:false|\\{)').test(row)) why = 'the clause ' + b.key + ' is not the red one: ' + row.slice(-300);
    } catch (e) { why = e.message; }
    writeFileSync(p, was); build(b.file);
  }
  if (!why) good++;
  console.log((why ? 'BAD  ' : 'ok   ') + b.id + (why ? ' — ' + why : ''));
}
console.log('BREAKS: ' + good + '/' + picked.length + ' red for exactly their reason');
process.exitCode = good === picked.length ? 0 : 1;

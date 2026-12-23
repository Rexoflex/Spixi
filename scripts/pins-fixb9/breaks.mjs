/* fixb9 — the deliberate breaks of a-member-sheet.mjs (a1 to a5) and b-older-anchor.mjs (b1 to b5). BY HAND, not a pin, not in the smoke:
 *   node scripts/pins-fixb9/breaks.mjs [<break id> …]
 * ONE temp copy of the tree (tracked + untracked files; node_modules linked), a CONTROL first (0 red), then per break ONE replacement in
 * src/shells/chat.html (`find` stands exactly once), build-shells, the pin, the file put back. PASS = the red rows are exactly `red`. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const A = 'pins-fixb9/a-member-sheet', B = 'pins-fixb9/b-older-anchor', FILE = 'src/shells/chat.html';
const PUSHED = "const pushed = [rec.relation, listed].find((r) => RELATIONS.has(r)) || 'none';";
const SWAP = '      prependAnchor = firstVisibleAnchor();\n      live.replaceWith(buildOlderPill());\n      restorePrependAnchor();\n      prependAnchor = held;\n';
const BREAKS = [
  { id: 'a1-old-line', pin: A, find: PUSHED, to: "const pushed = RELATIONS.has(rec.relation) ? rec.relation : 'none';", red: ['S1'] },
  { id: 'a2-contact-only', pin: A, find: PUSHED, to: PUSHED.replace('listed]', "listed === 'contact' ? listed : '']"), red: ['S1'] },
  { id: 'a3-list-wins', pin: A, find: PUSHED, to: "const pushed = [listed, rec.relation].find((r) => RELATIONS.has(r)) || 'none';", red: ['S3'] },
  { id: 'a4-no-latch', pin: A, find: "requestedMembers.has(rec.senderAddress))\n      ? 'pending' : pushed;", to: "requestedMembers.has(''))\n      ? 'pending' : pushed;", red: ['S4'] },
  { id: 'a5-unknown-is-contact', pin: A, find: PUSHED, to: PUSHED.replace("|| 'none'", "|| 'pending'"), red: ['S2', 'S5'] },
  { id: 'b1-height-difference', pin: B, find: SWAP, to: '      const h0 = box.scrollHeight;\n      live.replaceWith(buildOlderPill());\n      box.scrollTop += box.scrollHeight - h0;\n', red: ['P1', 'P2', 'P3', 'P4', 'P5'] },
  { id: 'b2-no-correction', pin: B, find: '      restorePrependAnchor();\n      prependAnchor = held;\n', to: '      prependAnchor = held;\n', red: ['P1', 'P2', 'P3', 'P4', 'P5'] },
  { id: 'b3-stays-armed', pin: B, find: '      restorePrependAnchor();\n      prependAnchor = held;\n', to: '      const mine = prependAnchor;\n      restorePrependAnchor();\n      prependAnchor = held || mine;\n', red: ['P1'] },
  { id: 'b4-held-lost', pin: B, find: '      prependAnchor = held;\n', to: '', red: ['P5'] },
  { id: 'b5-taken-late', pin: B, find: '      prependAnchor = firstVisibleAnchor();\n      live.replaceWith(buildOlderPill());\n', to: '      live.replaceWith(buildOlderPill());\n      prependAnchor = firstVisibleAnchor();\n', red: ['P1', 'P2', 'P3', 'P4', 'P5'] },
];
const only = process.argv.slice(2);
const picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'fixb9-breaks-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
for (const f of execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')) {
  if (!f || !existsSync(join(tree, f))) continue;
  mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f));
}
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const run = (pin) => {
  const b = node('scripts/build-shells.mjs'); if (b.status) throw new Error('build-shells failed: ' + (b.stderr || b.stdout).slice(-300));
  const r = node('scripts/run-pins.mjs', pin), out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300));
  return out.split('\n').filter((x) => /^\s*✗/.test(x)).map((x) => ({ tag: (/\(([SP]\d)\)/.exec(x) || ['', '?'])[1], text: x.trim() }));
};
for (const pin of new Set(picked.map((b) => b.pin))) { const red = run(pin); if (red.length) { console.log('CONTROL RED ' + JSON.stringify(red)); process.exit(1); } }
console.log('control: green');
let good = 0;
for (const b of picked) {
  const p = join(tmp, FILE), was = readFileSync(p, 'utf8'), n = was.split(b.find).length - 1; let why = '', red = [];
  if (n !== 1) why = 'find stands ' + n + ' times';
  else {
    writeFileSync(p, was.replace(b.find, () => b.to));
    try { red = run(b.pin); if (red.map((x) => x.tag).join() !== b.red.join()) why = 'red rows: ' + red.map((x) => x.tag).join() + ' (planned: ' + b.red.join() + ')'; } catch (e) { why = e.message; }
    writeFileSync(p, was);
  }
  if (!why) good++;
  console.log((why ? 'BAD  ' : 'ok   ') + b.id + (why ? ' — ' + why : ' — red: ' + b.red.join()));
  for (const x of red) console.log('       ' + x.tag + ' ' + x.text.slice(x.text.lastIndexOf('— ')).slice(0, 420));
}
console.log('BREAKS: ' + good + '/' + picked.length + ' red for exactly their reason');
process.exitCode = good === picked.length ? 0 : 1;

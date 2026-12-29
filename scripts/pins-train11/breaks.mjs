/* The deliberate breaks of a-usings.mjs. BY HAND, not a pin: node scripts/pins-train11/breaks.mjs
 * A temp copy of the app's .cs files and, for each break, one replacement in one file (`find` stands exactly once); the places that u1
 * names must be exactly `red`. A control runs first: none. Exit 0 = each as planned. */
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listFiles } from '../quality/lib-csharp.mjs';
import pin from './a-usings.mjs';

const tree = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), copy = mkdtempSync(join(tmpdir(), 'train11-breaks-'));
process.on('exit', () => rmSync(copy, { recursive: true, force: true }));
for (const f of listFiles(tree, 'Spixi', (n) => n.endsWith('.cs'))) { mkdirSync(dirname(join(copy, f)), { recursive: true }); copyFileSync(join(tree, f), join(copy, f)); }

const UI = 'Spixi/Utils/UIHelpers.cs', LINE = 'using SPIXI.Meta;';
const BREAKS = [
  { id: 'line-out', why: 'the using is not there', file: UI, find: LINE + '\n', to: '', red: [UI + ' SLastMessage'] },
  { id: 'in-a-comment', why: 'the using stands in a comment', file: UI, find: LINE, to: '// ' + LINE, red: [UI + ' SLastMessage'] },
  { id: 'other-namespace', why: 'the using names a neighbour', file: UI, find: LINE, to: 'using SPIXI.Lang;', red: [UI + ' SLastMessage'] },
  { id: 'file-moves-away', why: 'a file leaves the namespace: its neighbours are out of sight', file: 'Spixi/Meta/SLastMessage.cs', find: 'namespace SPIXI.Meta;', to: 'namespace SPIXI;', red: Array(3).fill('Spixi/Meta/SLastMessage.cs SThreads') },
  { id: 'full-name', why: 'no using, but the full name', file: UI, find: LINE + '\n', to: '', also: ['SLastMessage.afterDelete', 'SPIXI.Meta.SLastMessage.afterDelete'], red: [] },
];
async function run() {
  const rows = [];
  await pin({ ok: (good, text) => rows.push([good, text]), root: copy });
  const bad = JSON.parse(/failing: (\[.*\])$/.exec(rows.find(([, t]) => t.includes(' u1 '))[1])[1]).map((s) => s.replace(/:\d+$/, ''));
  if (!rows.find(([, t]) => t.includes(' u2 '))[0] || rows.find(([, t]) => t.includes(' u1 '))[0] !== (bad.length === 0)) bad.push('another key');
  return bad;
}
const control = await run(); console.log('CONTROL: ' + JSON.stringify(control));
let good = 0;
for (const b of BREAKS) {
  const p = join(copy, b.file), was = readFileSync(p, 'utf8'), lf = was.replace(/\r\n/g, '\n'), once = [b.find, ...(b.also ? [b.also[0]] : [])].every((s) => lf.split(s).length === 2);
  let now = lf.replace(b.find, () => b.to); if (b.also) now = now.replace(b.also[0], () => b.also[1]);
  writeFileSync(p, now); const red = await run(); writeFileSync(p, was);
  const pass = once && JSON.stringify(red) === JSON.stringify(b.red); if (pass) good += 1;
  console.log((pass ? 'ok    ' : 'WRONG ') + b.id + ' (' + b.why + '): red ' + JSON.stringify(red) + (once ? '' : ' — `find` does not stand exactly once'));
}
console.log('BREAKS: ' + good + '/' + BREAKS.length + ' as planned'); process.exitCode = good === BREAKS.length && !control.length ? 0 : 1;

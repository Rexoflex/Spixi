/* small1 — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-small1/breaks.mjs [--libs <folder>] [<break id> ...]
 * ONE temp copy of the tree (node_modules linked, Ixian-Core copied without .git). A CONTROL first (all green). Then per break: ONE replacement in ONE file (`find` stands exactly once), the runs,
 * the file put back. The red rows AND their failing keys are exactly `pins`; `theme` / `proof`: that run of run.mjs is red; `csh`: the red tests of ProofStartTests. LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), argv = process.argv.slice(2), l = argv.indexOf('--libs'), libs = l >= 0 ? ['--libs', resolve(argv.splice(l, 2)[1])] : [];
const MA = 'Spixi/Platforms/Android/MainActivity.cs', AP = 'Spixi/App.xaml.cs', NP = 'Spixi/Network/NetworkProtocol.cs', PS = 'Spixi/Utils/ProofStart.cs';
const READ = '        IPlatformApplication.Current?.Application?.ThemeChanged();\n', AGAIN = '        if (ThemeManager.getResolvedAppearanceName() != theme)\n        {\n            UIHelpers.reloadAllPages();\n        }\n', BASE = '        Instance = this;\n\n        base.OnCreate(bundle);\n';
const DROP = '                                Logging.warn("Received pit data with a wrong shape from {0}. Ignoring.", endpoint.getFullAddress());\n                                return;\n', CORE = '                            Node.tiv.receivedPIT2(data, endpoint);\n';
const SHAPE = 'a_proof_that_has_not_the_shape_of_a_node_is_never_read', TREE = 'the_tree_of_a_packet_is_found_only_when_it_has_the_shape_that_a_node_sends';
const BREAKS = [
  { id: 't1a', file: MA, why: 'MAUI does not read the theme again', find: READ, replace: '', pins: { t1: ['head'], t2: ['asks'] }, theme: true },
  { id: 't1b', file: MA, why: 'it is read after the views are made', find: READ + AGAIN + BASE, replace: BASE + READ + AGAIN, pins: { t1: ['head'] }, theme: true },
  { id: 't1c', file: MA, why: 'the handler paints the bars of a window that is not made', find: READ + AGAIN + '        Instance = this;\n', replace: '        Instance = this;\n' + READ + AGAIN, pins: { t1: ['head'] }, theme: true },
  { id: 't1d', file: MA, why: 'the documents stay in the old theme', find: AGAIN, replace: '', pins: { t1: ['head'], t2: ['again'] }, theme: true },
  { id: 't1e', file: MA, why: 'the documents are made again at every start', find: AGAIN, replace: '        UIHelpers.reloadAllPages();\n', pins: { t1: ['head'] }, theme: true },
  { id: 't1f', file: MA, why: 'an own choice is looked at as "System"', find: '        string theme = ThemeManager.getResolvedAppearanceName();\n' + READ + '        if (ThemeManager.getResolvedAppearanceName() != theme)', replace: '        var theme = Microsoft.Maui.Controls.Application.Current?.RequestedTheme;\n' + READ + '        if (Microsoft.Maui.Controls.Application.Current?.RequestedTheme != theme)', pins: { t1: ['head'] }, theme: true },
  { id: 't2a', file: AP, why: 'the handler makes the documents again in front of the user', find: '                UIHelpers.pushThemeToAllPages();\n            };', replace: '                UIHelpers.reloadAllPages();\n            };', pins: { t2: ['again', 'event'] }, theme: true },
  { id: 't2b', file: AP, why: 'the handler does not keep an own choice', find: '                if (ThemeManager.getActiveAppearance() != ThemeAppearance.automatic)\n                    return;\n', replace: '', pins: { t2: ['event'] }, theme: true },
  { id: 'g1a', file: NP, why: 'Ixian-Core reads the packet before the look', find: '                            int tree = ProofStart.treeAt(data);\n', replace: CORE + '                            int tree = ProofStart.treeAt(data);\n', pre: ['                            }\n' + CORE, '                            }\n'], pins: { g1: ['look'] }, proof: true },
  { id: 'g1b', file: NP, why: 'the switch of the search takes the look away', find: 'if (tree < 0)', replace: 'if (tree < 0 && ProofStartFlags.On)', pins: { g1: ['look'] }, proof: true },
  { id: 'g1c', file: NP, why: 'the packet is only noted', find: DROP, replace: DROP.replace(/ *return;\n/, ''), pins: { g1: ['look'] }, proof: true },
  { id: 'g2a', file: PS, why: 'the proof of a block with no transaction is refused', find: 'if (at + 1 >= data.Length) return -1;', replace: 'if (at + 5 > data.Length) return -1;', pins: {}, proof: true, csh: [TREE] },
  { id: 'g2b', file: PS, why: 'bytes after the tree are taken', find: 'node(data, at + 3, 0) == data.Length', replace: 'node(data, at + 3, 0) > 0', pins: { g2: ['node'] }, proof: true, csh: [SHAPE, TREE] },
  { id: 'g2d', file: PS, why: 'the length of the packet is not looked at', find: 'length == (ulong)(data.Length - at) && ', replace: '', pins: { g2: ['node'] }, proof: true, csh: [TREE] },
  { id: 'g2e', file: PS, why: 'a leaf is taken at each level', find: 'if (data[at] != (level == 2 ? 255 : 254)) return -1;\n        if (level == 2)', replace: 'if (data[at] < 254) return -1;\n        if (data[at] == 255)', pins: {}, csh: [SHAPE, TREE] },
  { id: 'g2c', file: PS, why: 'a second look for the search', find: '            if (block <= last || block > last + asked) return;\n', replace: '            if (block <= last || block > last + asked || node(data, at + 3, 0) != data.Length) return;\n', pins: { g2: ['node', 'proof'] }, csh: [] },
];
const sel = argv.length ? BREAKS.filter((b) => argv.includes(b.id)) : BREAKS;
if (sel.length !== (argv.length || BREAKS.length)) { console.error('breaks: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'small1-breaks-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\0').filter(Boolean);
for (const f of files) { mkdirSync(dirname(join(copy, f)), { recursive: true }); try { cpSync(join(tree, f), join(copy, f)); } catch (e) { /* deleted in the work tree */ } }
symlinkSync(join(tree, 'node_modules'), join(copy, 'node_modules'));
cpSync(resolve(tree, '..', 'Ixian-Core'), join(top, 'Ixian-Core'), { recursive: true, dereference: true, filter: (p) => !/[\\/](\.git|bin|obj)([\\/]|$)/.test(p) });
const run = (a) => { const r = spawnSync('node', a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return (r.stdout || '') + (r.stderr || ''); };
const pins = () => { const out = run(['scripts/run-pins.mjs', 'pins-small1/a-cs']), red = {};
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return { ERROR: [out.slice(-300)] };
  for (const x of out.split('\n')) { const m = /✗.*★ small1 (\w\d+) .*failing: (\[.*\])\s*$/.exec(x); if (m) red[m[1]] = JSON.parse(m[2]).sort(); } return red; };
/* → true = red, false = green, a text = it did not run */
const scene = (what) => { const out = run(['scripts/pins-small1/run.mjs', what, ...(what === 'proof' ? libs : [])]), m = new RegExp('RESULT ' + what + ' .*red=(\\d+)').exec(out); return m ? m[1] !== '0' : 'no result ' + out.slice(-300); };
const csh = () => { const out = run(['scripts/run-csh.mjs']); if (!/CSH pass=\d+ fail=\d+/.test(out)) return ['ERROR ' + out.slice(-300)];
  return out.split('\n').filter((x) => /^\s+✗/.test(x)).map((x) => (/✗ ([\w.]+)/.exec(x) || ['', x])[1].replace(/^ProofStartTests\./, '')).sort(); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), order = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, [...o[k]].sort()]));
const c = [pins(), scene('theme'), scene('proof'), csh()];
if (!same(c, [{}, false, false, []])) { console.log('CONTROL RED ' + JSON.stringify(c)); process.exit(1); }
console.log('control green');
let bad = 0;
for (const b of sel) {
  const at = join(copy, b.file), raw = readFileSync(at, 'utf8'), old = raw.replace(/\r\n/g, '\n');
  if (old.split(b.find).length !== 2 || (b.pre && old.split(b.pre[0]).length !== 2)) { console.log('✗ ' + b.id + ' its text does not stand one time'); bad++; continue; }
  writeFileSync(at, (b.pre ? old.replace(b.pre[0], () => b.pre[1]) : old).replace(b.find, () => b.replace));   // `pre`: a line that moves
  const got = [order(pins()), b.file === MA || b.file === AP ? scene('theme') : false, b.file === NP || b.file === PS ? scene('proof') : false, b.file === PS ? csh() : []];
  writeFileSync(at, raw);
  const good = same(got, [order(b.pins), b.theme === true, b.proof === true, (b.csh || []).slice().sort()]);
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.id + ' ' + b.why + ' → ' + JSON.stringify(got));
}
console.log('breaks: ' + (sel.length - bad) + ' of ' + sel.length + ' as planned');
process.exit(bad ? 1 : 0);

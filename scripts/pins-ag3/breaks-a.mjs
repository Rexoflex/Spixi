/* The message field of an agent chat, C# — the deliberate-break runner. BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-ag3/breaks-a.mjs [<break id> …]
 * One temp copy of the tree (tracked and untracked-not-ignored files; node_modules and ../Ixian-Core linked beside it). A control
 * runs first on the unedited copy: 0 red. Per break: one replacement in one file (`find` stands exactly once), the run, the file
 * is put back.
 *   kind 'csh'  — scripts/run-csh.mjs; the red tests (Class.method) must be exactly `red`.
 *   kind 'pins' — scripts/run-pins.mjs pins-ag3/a-cs; the red rows and their failing keys must be exactly `red`.
 * Exit 0 only when the control and every selected break are as planned. A regression that is not written here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const RU = 'Spixi/Utils/AgentChatRules.cs', AG = 'Spixi/Utils/SAgentChat.cs', SF = 'Spixi/Utils/SpixiFlags.cs', SR = 'Spixi/Utils/SwitchRowRules.cs';
const HOME = 'Spixi/Pages/Home/HomePage.xaml.cs', DEV = 'src/shells/dev.html', UNDO = 'scripts/pins-ag1/undo.mjs';
const FIELD = 'AgentChatTests.the_fourth_argument_only_for_an_agent_chat_with_its_field', SWITCH = 'AgentChatTests.the_field_switch_and_its_row';
/* the test of the third argument asks with the field OFF, so a break that sends the field without its switch is red there too */
const FORMAT = 'AgentChatTests.the_third_argument_only_for_an_agent_chat_with_the_formatting';
const ROWS = ['every_name_maps_to_its_key', 'store_only_in_dev_mode_with_a_good_tail', 'table_order_and_keys'].map((x) => 'SwitchRowTests.' + x);
const csh = (id, file, why, find, replace, red) => ({ id, kind: 'csh', file, why, find, replace, red });
const pin = (id, file, why, find, replace, red) => ({ id, kind: 'pins', file, why, find, replace, red });
const KEY = 'public const string OnKey = "flagAgentField";';
const READ = KEY + '\n        public static bool On { get; private set; } = true;\n\n        internal static void read()\n        {\n            try { On = S16PassRules.effectiveFlag(';

const BREAKS = [
  /* the fourth argument */
  csh('x1', RU, 'the fourth argument for the question too', 'state != Chat ? 2 : field', 'state == None ? 2 : field', [FIELD, FORMAT]),
  csh('x2', RU, 'the switch OFF still sends it', 'field ? 4 : format ? 3 : 2', '4', [FIELD, FORMAT]),
  csh('x3', RU, 'the fourth argument is never sent', 'field ? 4 : format ? 3 : 2', 'format ? 3 : 2', [FIELD]),
  csh('x4', RU, 'the field alone goes out without its own argument', 'field ? 4 : format ? 3 : 2', 'field && format ? 4 : field || format ? 3 : 2', [FIELD]),
  csh('x5', RU, 'the third argument says "formatted" for the field alone', 'format ? "1" : "0", "1"]', '"1", "1"]', [FIELD]),
  csh('x6', RU, 'the fourth argument follows the formatting', 'format ? "1" : "0", "1"]', 'format ? "1" : "0", format ? "1" : "0"]', [FIELD]),
  csh('x7', RU, 'the label goes away with the field', '[state, offline ? "1" : "0", format', '[state, offline && !field ? "1" : "0", format', [FIELD]),
  csh('x8', RU, 'both switches OFF leave a "0"', 'format ? 3 : 2', '3', [FIELD, FORMAT]),
  csh('x9', RU, 'a chat that is no agent chat gets a first push', 'ChatUnsent = "0,0"', 'ChatUnsent = "0,0,1,1"', [FIELD, FORMAT, 'AgentChatTests.a_push_goes_out_once_per_change']),
  /* the switch */
  csh('x10', SF, 'the [FLAGS] line has another name', '"[FLAGS] agentfield on="', '"[FLAGS] field on="', [SWITCH]),
  csh('x11', SF, 'a stored 0 acts without the dev mode', READ + 'Preferences.Default.Get("devMode", false)', READ + 'true', [SWITCH]),
  csh('x12', SF, 'the switch reads the key of the formatting', KEY, KEY.replace('Field', 'Format'), [SWITCH, ...ROWS]),
  csh('x13', SR, 'the Developer row names another key', '("agentfield", AgentFieldFlags.OnKey)', '("agentfield", AgentFormatFlags.OnKey)', [SWITCH, ...ROWS]),

  /* the glue, the row, the undo (source text) */
  pin('s1', AG, 'the push ignores the switch', 'AgentFormatFlags.On, AgentFieldFlags.On)', 'AgentFormatFlags.On, true)', { a1: ['args'], a2: ['oneReader'] }),
  pin('s2', AG, 'the two switches change places at the call', 'AgentFormatFlags.On, AgentFieldFlags.On)', 'AgentFieldFlags.On, AgentFormatFlags.On)', { a1: ['args'] }),
  pin('s3', RU, 'the two switches change places in the rule', 'bool format, bool field)', 'bool field, bool format)', { a1: ['order'] }),
  pin('s4', AG, 'the latch holds the state only: a changed later argument is not sent', 'string.Join(",", now))) Utils', 'now[0])) Utils', { a1: ['latch'] }),
  pin('s5', HOME, 'a second place builds the push', 'SAgentChat.tickRows(); ', 'SAgentChat.tickRows(); AgentChatRules.chatArgs("1", false, true, true); ', { a1: ['oneCaller'] }),
  pin('s6', SF, 'the switch is not read at the start', '            AgentFieldFlags.read();\n', '', { a2: ['init'] }),
  pin('s7', AG, 'the info row asks the switch too', ': [AgentChatRules.infoRow(eligible(f), ', ': [AgentChatRules.infoRow(AgentFieldFlags.On && eligible(f), ', { a2: ['oneReader'] }),
  pin('s8', HOME, 'another file names the switch', 'SAgentChat.tickRows(); ', 'SAgentChat.tickRows(); string caps = ",agentField"; ', { a3: ['elsewhere'] }),
  pin('s9', DEV, 'a row of the page that the table does not have', "    ['agentformat', ", "    ['agentformat2', 'x'],\n    ['agentformat', ", { a4: ['sameNames'] }),
  pin('s10', DEV, 'the label does not name the key', 'flagAgentField (next start)', 'next start', { a4: ['label'] }),
  pin('s11', DEV, 'another row stands behind it', "flagAgentField (next start)'],\n", "flagAgentField (next start)'],\n    ['another', 'x'],\n", { a4: ['label', 'place', 'sameNames'] }),
  pin('s12', UNDO, 'the undo takes out a class that stands behind the switch', '(?:(?!\\\\n\\\\n {4}/\\\\*)[\\\\s\\\\S])*?', '[\\\\s\\\\S]*?', { a5: ['behind'] }),
  pin('s13', UNDO, 'the undo leaves the row of the switch', "[',\\n        (\"agentfield\", AgentFieldFlags.OnKey)', '']", "['', '']", { a5: ['whole'] }),
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks-a: unknown break id(s): ' + unknown.join(' ')); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'ag3a-break-'));
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const copy = join(top, 'spixi');
mkdirSync(copy);
{
  const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
  if (list.status !== 0) { console.error('git ls-files failed: ' + list.stderr); process.exit(2); }
  for (const rel of list.stdout.toString('utf8').split('\0').filter(Boolean)) {
    if (rel === 'node_modules' || rel.startsWith('node_modules/') || !existsSync(join(tree, rel))) continue;
    mkdirSync(dirname(join(copy, rel)), { recursive: true });
    copyFileSync(join(tree, rel), join(copy, rel));
  }
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
}
const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return String(r.stdout || '') + String(r.stderr || ''); };
const runners = {
  csh() {
    const out = run(['scripts/run-csh.mjs']);
    if (!/CSH pass=\d+ fail=\d+/.test(out)) throw new Error('the harness did not run: ' + out.slice(-800));
    return [...out.matchAll(/^ {2}✗ ([^:]*)/gmu)].map((m) => m[1].trim()).sort();
  },
  pins() {
    const out = run(['scripts/run-pins.mjs', '--root', copy, 'pins-ag3/a-cs']);
    if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line: ' + out.slice(-800));
    return Object.fromEntries([...out.matchAll(/^ {2}✗ ★ ag3 (a\d+) .*failing: (\[[^\]]*\])/gmu)].map((m) => [m[1], JSON.parse(m[2]).sort()]));
  },
};
const planned = (red) => JSON.stringify(Array.isArray(red) ? [...red].sort() : red);

let controlOk = true;
for (const kind of new Set(selected.map((b) => b.kind))) {
  const red = runners[kind](), none = Object.keys(red).length === 0;
  if (!none) controlOk = false;
  console.log((none ? 'CONTROL: ' : 'CONTROL FAILED: ') + kind + ' red ' + JSON.stringify(red));
}
let good = 0;
for (const b of selected) {
  const file = join(copy, b.file), text = readFileSync(file, 'utf8');
  let verdict = 'ERROR';
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file);
    writeFileSync(file, text.split(b.find).join(b.replace));
    const got = JSON.stringify(runners[b.kind]());
    const pass = got === planned(b.red);
    if (pass) good += 1;
    verdict = (pass ? 'red for exactly its reason' : 'MISMATCH, planned ' + planned(b.red)) + ' — red ' + got;
  } catch (e) { verdict = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
  console.log('BREAK ' + b.id + ' (' + b.why + '): ' + verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);

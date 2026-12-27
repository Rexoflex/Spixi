/* The formatting of an agent's answer, C# — the deliberate-break runner. BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-ag2/breaks-a.mjs [<break id> …]
 * One temp copy of the tree (tracked and untracked-not-ignored files; node_modules and ../Ixian-Core linked beside it). A control
 * runs first on the unedited copy: 0 red. Per break: one replacement in one file (`find` stands exactly once), the run, the file
 * is put back.
 *   kind 'csh'  — scripts/run-csh.mjs; the red tests (Class.method) must be exactly `red`.
 *   kind 'pins' — scripts/run-pins.mjs pins-ag2/a-cs; the red rows and their failing keys must be exactly `red`.
 * Exit 0 only when the control and every selected break are as planned. A regression that is not written here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const RU = 'Spixi/Utils/AgentChatRules.cs', AG = 'Spixi/Utils/SAgentChat.cs', SF = 'Spixi/Utils/SpixiFlags.cs', SR = 'Spixi/Utils/SwitchRowRules.cs';
const HOME = 'Spixi/Pages/Home/HomePage.xaml.cs', DEV = 'src/shells/dev.html', UNDO = 'scripts/pins-ag1/undo.mjs';
const ARG = 'AgentChatTests.the_third_argument_only_for_an_agent_chat_with_the_formatting', SWITCH = 'AgentChatTests.the_format_switch_and_its_row';
/* the test of the fourth argument reads the whole push, so a break of the third argument is red there too */
const FIELD = 'AgentChatTests.the_fourth_argument_only_for_an_agent_chat_with_its_field';
const ROWS = ['every_name_maps_to_its_key', 'store_only_in_dev_mode_with_a_good_tail', 'table_order_and_keys'].map((x) => 'SwitchRowTests.' + x);
const csh = (id, file, why, find, replace, red) => ({ id, kind: 'csh', file, why, find, replace, red });
const pin = (id, file, why, find, replace, red) => ({ id, kind: 'pins', file, why, find, replace, red });
const KEY = 'public const string OnKey = "flagAgentFormat";';
const READ = KEY + '\n        public static bool On { get; private set; } = true;\n\n        internal static void read()\n        {\n            try { On = S16PassRules.effectiveFlag(';

const BREAKS = [
  /* the third argument */
  csh('x1', RU, 'the third argument for every state', 'state != Chat ? 2 : ', '', [ARG, FIELD]),
  csh('x2', RU, 'the switch OFF still sends it', 'format ? "1" : "0", "1"];\n        return all[..(state != Chat ? 2 : field ? 4 : format ? 3 : 2)]', '"1", "1"];\n        return all[..(state != Chat ? 2 : field ? 4 : 3)]', [ARG, FIELD]),
  csh('x3', RU, 'the third argument is never sent', 'format ? 3 : 2', '2', [ARG, FIELD]),
  csh('x4', RU, 'an agent chat with the switch OFF gets a "0"', 'format ? 3 : 2', '3', [ARG, FIELD]),
  csh('x5', RU, 'the label goes away with the formatting', '[state, offline ? "1" : "0", format', '[state, offline && !format ? "1" : "0", format', [ARG, FIELD]),
  /* the switch */
  csh('x6', SF, 'the [FLAGS] line has another name', '"[FLAGS] agentformat on="', '"[FLAGS] format on="', [SWITCH]),
  csh('x7', SF, 'a stored 0 acts without the dev mode', READ + 'Preferences.Default.Get("devMode", false)', READ + 'true', [SWITCH]),
  csh('x8', SF, 'the switch reads the key of the look', KEY, KEY.replace('Format', 'Look'), [SWITCH, ...ROWS]),
  csh('x9', SR, 'the Developer row names another key', '("agentformat", AgentFormatFlags.OnKey)', '("agentformat", AgentLookFlags.OnKey)', [SWITCH, ...ROWS]),

  /* the glue, the row, the undo (source text) */
  pin('s1', AG, 'the push ignores the switch', 'shown(f) && offline(f), AgentFormatFlags.On, ', 'shown(f) && offline(f), true, ', { a1: ['args'], a2: ['oneReader'] }),
  pin('s2', AG, 'the label is not tied to an agent chat', 'chatArgs(state(f), shown(f) && offline(f), ', 'chatArgs(state(f), offline(f), ', { a1: ['args'] }),
  pin('s3', AG, 'the latch holds the state only: a changed label is not sent', 'string.Join(",", now))) Utils', 'now[0])) Utils', { a1: ['latch'] }),
  pin('s4', HOME, 'a second place sends the push', 'SAgentChat.tickRows(); ', 'SAgentChat.tickRows(); Utils.sendUiCommand(this, "setAgentChat", "1", "0", "1"); ', { a1: ['oneSender'] }),
  pin('s5', SF, 'the switch is not read at the start', '            AgentFormatFlags.read();\n', '', { a2: ['init'] }),
  pin('s6', AG, 'the info row asks the switch too', ': [AgentChatRules.infoRow(eligible(f), ', ': [AgentChatRules.infoRow(AgentFormatFlags.On && eligible(f), ', { a1: ['args'], a2: ['oneReader'] }),
  pin('s7', HOME, 'another file names the switch', 'SAgentChat.tickRows(); ', 'SAgentChat.tickRows(); string caps = ",agentFormat"; ', { a3: ['elsewhere'] }),
  pin('s8', DEV, 'a row of the page that the table does not have', "    ['agentlook', ", "    ['agentlook2', 'x'],\n    ['agentlook', ", { a4: ['sameNames'] }),
  pin('s9', DEV, 'the label does not name the key', 'flagAgentFormat (next start)', 'next start', { a4: ['label'] }),
  pin('s10', DEV, 'another row stands behind it', "flagAgentFormat (next start)'],\n", "flagAgentFormat (next start)'],\n    ['another', 'x'],\n", { a4: ['label', 'place', 'sameNames'] }),
  pin('s11', UNDO, 'the undo takes out a class that stands behind the switch', '(?:(?!\\\\n\\\\n {4}/\\\\*)[\\\\s\\\\S])*?', '[\\\\s\\\\S]*?', { a5: ['behind'] }),
  pin('s12', UNDO, 'the undo leaves the row of the switch', "[',\\n        (\"agentformat\", AgentFormatFlags.OnKey)', '']", "['', '']", { a5: ['whole'] }),
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks-a: unknown break id(s): ' + unknown.join(' ')); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'ag2a-break-'));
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
    const out = run(['scripts/run-pins.mjs', '--root', copy, 'pins-ag2/a-cs']);
    if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line: ' + out.slice(-800));
    return Object.fromEntries([...out.matchAll(/^ {2}✗ ★ ag2 (a\d+) .*failing: (\[[^\]]*\])/gmu)].map((m) => [m[1], JSON.parse(m[2]).sort()]));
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

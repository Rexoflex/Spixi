/* The group avatar value pins (b1 – b6 of scripts/pins-pushoff/b-avatar.mjs) — the deliberate-break runner (#802). BY HAND, not a pin and
 * not part of the smoke:
 *   node scripts/pins-pushoff/breaks-b.mjs [<break id> …]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and `../Ixian-Core`
 * linked beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: the replacements of ONE break (each `find`
 * must stand exactly once in its file), `node scripts/run-pins.mjs --root <copy> pins-pushoff/b-avatar`, and the files are put back.
 *   build 'chat' — an edit of src/shells/chat.html is followed by `node scripts/build-shells.mjs chat` in the copy (the pin reads the
 *                  BUILT shell); the source and every file of Spixi/Resources/Raw/html are put back afterwards.
 * A red row is read as its id (`★ pushoff <id> …`) and the key list after `failing: `. PASS = the red rows AND their failing keys are
 * exactly `red`. Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. A break that turns several rows or keys
 * red says so in `red`, with the reason in `why`. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PIN = ['pins-pushoff/b-avatar'];
const SRC = 'src/shells/chat.html', HTML_DIR = 'Spixi/Resources/Raw/html';
const CS = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs';
/* the ten hostile labels of b-avatar.mjs: the failing keys of b1, b2, b4 */
const LABELS = ['angle', 'dataHtml', 'dataSvg', 'dotdot', 'file', 'http', 'https', 'javascript', 'protocolRelative', 'quoteAttr'];
/* the test of setAvatarFor (the one with the next line `if ((avatarByAddr…`; setSelfAvatar's own line stays) */
const TEST = "const u = typeof uri === 'string' && AVATAR_URI_RE.test(uri) ? uri : null;\n      if ((avatarByAddr.get(a) || null) === u) return;";
const TEST_BREAK = (t) => TEST.replace("typeof uri === 'string' && AVATAR_URI_RE.test(uri) ? uri : null", t);

const BREAKS = [
  /* ── b1 · b2 · b4 — the shell's check, always true (shorter than the original: the built file does not grow) ── */
  { id: 's1', build: 'chat', why: 'setAvatarFor keeps every string (`uri ? uri : null`): a hostile value becomes the avatar img src of its sender',
    edits: [{ file: SRC, find: TEST, replace: TEST_BREAK('uri ? uri : null') }],
    red: { b1: LABELS, b2: LABELS, b4: LABELS } },
  /* ── b3 — the control: a valid picture no longer shows ── */
  { id: 's2', build: 'chat', why: 'setAvatarFor keeps nothing (`null`): a real PNG does not show — only the control can see it (the hostile rows stay clean)',
    edits: [{ file: SRC, find: TEST, replace: TEST_BREAK('null') }],
    red: { b3: ['img', 'srcAttr', 'srcProp', 'writeSeen'] } },
  /* ── b5 — avatarForRow ── */
  { id: 'c1', why: 'the "data:" test of the guard is spelled "dat:" (a value that starts with "dat" passes)',
    edits: [{ file: CS, find: '!avatar.StartsWith("data:", StringComparison.Ordinal)', replace: '!avatar.StartsWith("dat:", StringComparison.Ordinal)' }],
    red: { b5: ['guardFirst', 'hash'] } },
  { id: 'c2', why: 'the guard no longer tests the prefix at all (every non-empty value goes on to the send)',
    edits: [{ file: CS, find: 'if (string.IsNullOrEmpty(avatar) || !avatar.StartsWith("data:", StringComparison.Ordinal))', replace: 'if (string.IsNullOrEmpty(avatar))' }],
    red: { b5: ['guardFirst', 'hash'] } },
  { id: 'c3', why: 'the address of the send is not the sender (`string address = friend.nickname;`)',
    edits: [{ file: CS, find: 'string address = sender.ToString();', replace: 'string address = friend.nickname;' }],
    red: { b5: ['addressIsSender', 'hash'] } },
  { id: 'c4', why: 'a second setAvatarFor send is added in avatarForRow (before the ledger)',
    edits: [{ file: CS, find: 'string address = sender.ToString();', replace: 'string address = sender.ToString(); Utils.sendUiCommand(this, "setAvatarFor", address, avatar);' }],
    red: { b5: ['hash', 'oneSend', 'sendShape'] } },
  { id: 'c5', why: 'the parameter `avatar` is assigned inside avatarForRow',
    edits: [{ file: CS, find: 'string address = sender.ToString();', replace: 'string address = sender.ToString(); avatar = friend.nickname;' }],
    red: { b5: ['hash', 'noAssign'] } },
  /* ── b6 — the avatar block of the row builder ── */
  { id: 'c6', why: 'the group row picture is read for the nick, not for the sender address (`getAvatarPath(nick)`)',
    edits: [{ file: CS, find: 'avatar = IxianHandler.localStorage.getAvatarPath(resolvedSender.ToString());', replace: 'avatar = IxianHandler.localStorage.getAvatarPath(nick);' }],
    red: { b6: ['assignAllowed', 'coversAll', 'hash'] } },
  { id: 'c7', why: 'a new source of the value inside the block: `avatar = friend.nickname;` between the conversion and avatarForRow',
    edits: [{ file: CS, find: 'avatar = Utils.imageToDataUri(avatar);\n                avatar = avatarForRow(avatar, resolvedSender);',
      replace: 'avatar = Utils.imageToDataUri(avatar);\n                avatar = friend.nickname;\n                avatar = avatarForRow(avatar, resolvedSender);' }],
    red: { b6: ['assignAllowed', 'hash'] } },
  { id: 'c8', why: 'the once-per-load 1:1 avatar is read for another key (`getAvatarPath(nick)` inside rowOnce)',
    edits: [{ file: CS, find: 'PhotoOpenRules.oneToOneRowAvatar(IxianHandler.localStorage.getAvatarPath(avatarKey), Utils.imageToDataUri)',
      replace: 'PhotoOpenRules.oneToOneRowAvatar(IxianHandler.localStorage.getAvatarPath(nick), Utils.imageToDataUri)' }],
    red: { b6: ['assignAllowed', 'coversAll', 'hash'] } },
  { id: 'c9', why: 'avatarKey is made from the nick',
    edits: [{ file: CS, find: 'string avatarKey = resolvedSender != null ? resolvedSender.ToString() : friend.walletAddress.ToString();',
      replace: 'string avatarKey = resolvedSender != null ? resolvedSender.ToString() : nick;' }],
    red: { b6: ['hash', 'keyDef'] } },
  { id: 'c10', why: 'the start anchor of the block stands twice (the extraction must fail, never pass on an empty extract)',
    edits: [{ file: CS, find: 'prefix = "addThem";', replace: 'prefix = "addThem";\n                prefix = "addThem";' }],
    red: { b6: ['anchors', 'assignAllowed', 'beforeBlock', 'coversAll', 'hash', 'keyDef', 'noOutRef'] } },
  { id: 'c11', why: 'an assignment to `avatar` between its declaration and the block (outside the hashed text)',
    edits: [{ file: CS, find: 'string avatar = "";', replace: 'string avatar = ""; avatar = friend.nickname;' }],
    red: { b6: ['beforeBlock'] } },
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks-b: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + BREAKS.map((b) => b.id).join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'pushoff-b-break-'));
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const copy = join(top, 'spixi');
mkdirSync(copy);
{
  const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
  if (list.status !== 0) { console.error('git ls-files failed: ' + list.stderr); process.exit(2); }
  for (const rel of list.stdout.toString('utf8').split('\0').filter(Boolean)) {
    if (rel === 'node_modules' || rel.startsWith('node_modules/')) continue;
    const src = join(tree, rel);
    if (!existsSync(src)) continue;
    mkdirSync(dirname(join(copy, rel)), { recursive: true });
    copyFileSync(src, join(copy, rel));
  }
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
}
const run = (args) => spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));

/* every file of a directory of the copy as bytes (the build of a shell may write more than the one file) */
const snap = (dir) => {
  const m = new Map();
  const walk = (d) => { for (const e of readdirSync(join(copy, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) walk(p); else m.set(p, readFileSync(join(copy, p))); } };
  walk(dir);
  return m;
};
const restore = (dir, before) => {
  const now = snap(dir);
  for (const p of now.keys()) if (!before.has(p)) rmSync(join(copy, p), { force: true });
  for (const [p, bytes] of before) if (!now.has(p) || !now.get(p).equals(bytes)) writeFileSync(join(copy, p), bytes);
};

/* → { '<row id>': [failing keys, sorted] } of the red rows; throws when the run printed no RESULT line */
function runPins() {
  const r = run(['scripts/run-pins.mjs', '--root', copy, ...PIN]);
  const out = String(r.stdout || '');
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  const red = {};
  let rows = 0;
  for (const m of out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)) {
    rows += 1;
    if (m[1] === '✓') continue;
    const id = (/^★ pushoff (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
    let keys = ['<no key list>'];
    try { keys = JSON.parse((/failing: (\[[^\]]*\])/.exec(m[2]) || [])[1]); } catch (e) { /* keeps the marker */ }
    red[id] = keys.slice().sort();
  }
  return { red, rows };
}

let controlOk = true;
{
  let note;
  try { const c = runPins(); note = PIN[0] + ': ' + c.rows + ' rows, ' + Object.keys(c.red).length + ' red'; if (Object.keys(c.red).length || !c.rows) controlOk = false; }
  catch (e) { controlOk = false; note = 'ERROR ' + e.message; }
  console.log((controlOk ? 'CONTROL: ' : 'CONTROL FAILED: ') + note);
}

let good = 0;
for (const b of selected) {
  const saved = [];
  const htmlBefore = b.build ? snap(HTML_DIR) : null;
  let verdict, pass = false;
  try {
    for (const e of b.edits) {
      const file = join(copy, e.file);
      const text = readFileSync(file, 'utf8');
      const n = text.split(e.find).length - 1;
      if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + e.file + ' (must be exactly once)');
      saved.push([file, text]);
      writeFileSync(file, text.split(e.find).join(e.replace));
    }
    if (b.build) {
      const r = run(['scripts/build-shells.mjs', b.build]);
      if (r.status !== 0) throw new Error('build-shells ' + b.build + ' failed (exit ' + r.status + '): ' + (String(r.stderr) + String(r.stdout)).slice(-600));
    }
    const got = sortRed(runPins().red), plan = sortRed(b.red);
    pass = same(got, plan);
    verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(plan)) + ' — red ' + JSON.stringify(got);
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally {
    for (const [file, text] of saved.reverse()) writeFileSync(file, text);
    if (htmlBefore) restore(HTML_DIR, htmlBefore);
  }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);

/* equal-run — the shared helpers of the chat page against the blocks of a base tree, RUN side by side.
 * usage: node scripts/pins-lean2/equal-run.mjs --base <rev> [--breaks]      (a .NET 8+ SDK on the PATH; not a smoke pin)
 *
 * It takes the real text of each member out of <rev> and out of the working tree, puts both into one console program with
 * the same small stubs (a transfer list, a file delete, a log, a recorder), runs both on every case and compares the
 * answer, the effects in their order, the state that stays and the log lines:
 *   withdraw  a send that failed: file, voice, photo × stage 0-1 × transfer or none × stream or none × a throw
 *   delete    deleteMessage of the page: no row / each kind × mine or not × completed or not × transfer held or not
 *   row       the row that a payment verb names: ids that are held, not held, no hex, null; a list that is null
 *   voice     the state pushed after a start: recording at 0 and more, a kept clip, nothing
 *   hex       the two id grammars: 60,000 texts by a fixed seed, and each length 0 to 140
 *   index     the first and the last place of an id: 20,000 lists, with null ids, short ids and doubles
 *   head      the first 16 bytes of files of 0 to 40 bytes
 *   pane      "the rail pane": wide or not × each platform
 * The one difference that is expected and printed: a photo whose transfer cannot be removed writes the log line that the
 * other two routes write.
 * The old photo block leaves the two fields of the stage as they are, the new one clears them: the program clears them after the old one, as the
 * loop of the page does before its next read.
 * --breaks edits one member of the working tree's text at a time; each edit must make its table differ.
 * LIMIT: the stubs stand for Core and MAUI; the program shows the members, not their callers. */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2);
const base = argv[argv.indexOf('--base') + 1];
if (!argv.includes('--base') || !base) { console.error('usage: equal-run.mjs --base <rev> [--breaks]'); process.exit(2); }
const oldOf = (f) => execFileSync('git', ['show', base + ':' + f], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 27 });
const newOf = (f) => readFileSync(join(root, f), 'utf8');
const SCP = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', HP = 'Spixi/Pages/Home/HomePage.xaml.cs';
const HEAL = 'Spixi/Utils/ChatHeal.cs', FIX = 'Spixi/Utils/S10FixRules.cs', SET = 'Spixi/Utils/ReactionSet.cs', SI = 'Spixi/Utils/SharedItems.cs';

const once = (t, s) => { if (t.split(s).length !== 2) throw new Error('not one time in the text: ' + s); return t.indexOf(s); };
/* a member or a block: from `from` to the brace that closes the first one opened after it (strings, chars, comments skipped) */
function block(t, from) {
  const a = once(t, from); let d = 0;
  for (let k = a + from.length - (from.endsWith('{') ? 1 : 0); k < t.length; k++) {
    const c = t[k];
    if (c === '/' && t[k + 1] === '/') { k = t.indexOf('\n', k); continue; }
    if (c === '/' && t[k + 1] === '*') { k = t.indexOf('*/', k) + 1; continue; }
    if (c === '"' || c === "'") { for (k++; t[k] !== c; k++) if (t[k] === '\\') k++; continue; }
    if (c === '{') d++; else if (c === '}' && --d === 0) return t.slice(a, k + 1);
  }
  throw new Error('no end: ' + from);
}
const between = (t, a, b) => { const i = once(t, a), j = t.indexOf(b, i); if (j < 0) throw new Error('no end: ' + b); return t.slice(i, j); };

function sides(edit = (x) => x) {
  const o = Object.fromEntries([SCP, HP, HEAL, FIX, SET, SI].map((f) => [f, oldOf(f)]));
  const n = edit(Object.fromEntries([SCP, HP, HEAL, FIX, SET, SI].map((f) => [f, newOf(f)])));
  const del = (t) => { const s = between(t, 'case "deleteMessage":', 'sendSilentMsgDelete(friend, msg_id, selectedChannel);').replace(/\/\/[^\n]*/g, ''); return s.slice(s.indexOf('{')); };
  const stub = readFileSync(join(root, 'scripts/pins-lean2/equal-run.stub.cs'), 'utf8');
  const wrap = (cls, m) => `public class ${cls} : Stubs, ISide {\n${m.join('\n')}\n}\n`;
  const oldRow = (verb) => { const b = block(o[SCP], verb); return between(b, 'FriendMessage? msg = null;', verb.includes('View') ? 'if (msg == null)' : 'SPayments.'); };
  const oldPhoto = between(o[SCP], 'sent++;   // Core holds the message — the file serves the peer', 'fm = null;');
  const oldVoice = between(block(o[SCP], 'private void onVoiceRecStart()'), 'case VoiceRecStart.Started:', 'break;').replace('case VoiceRecStart.Started:', '');
  const newVoice = between(block(n[SCP], 'private void onVoiceRecStart()'), 'case VoiceRecStart.Started:', 'break;').replace('case VoiceRecStart.Started:', '');
  const call = (from, to) => between(n[SCP], from, to).split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');
  const pane = (t, k) => { const all = [...t.matchAll(/bool railPane = ([^;]+);/g)]; if (all.length !== 2) throw new Error('railPane'); return all[k][1]; };
  const oldNow = /bool railPaneNow = ([^;]+);/.exec(o[HP])[1];
  const O = wrap('Old', [
    block(o[SCP], 'private void withdrawSendFile(Stream? stream, string? copyPath)'), block(o[SCP], 'private void withdrawVoiceFile(Stream? stream, string path)'),
    'public void failFile(Stream? stream, string p) { withdrawSendFile(stream, p); }', 'public void failVoice(Stream? stream, string p) { withdrawVoiceFile(stream, p); }',
    'public void failPhoto(Stream? stream, string p) { ' + oldPhoto.slice(oldPhoto.indexOf('try')) + ' sendPreparedStage = 0; sendPreparedUid = null; }',
    'public void del(byte[] msg_id) ' + del(o[SCP]),
    'public FriendMessage? row(string msg_id, int v) { if (v == 0) { ' + oldRow('private void onDeclineRequest(string msg_id)') + ' return msg; } else if (v == 1) { ' + oldRow('private void onPayRequest(string msg_id)') + ' return msg; } else { ' + oldRow('public void onViewPayment(string msg_id)') + ' return msg; } }',
    'public void voiceStarted() { ' + oldVoice + ' }',
    'private const int ViewImageIdMaxHex = 128;', block(o[SCP], 'private static bool isHexMsgId(string? s)'), block(o[SCP], 'private static bool isVoiceIdHex(string? s)'),
    'public bool hexId(string? s) => isHexMsgId(s); public bool voiceId(string? s) => isVoiceIdHex(s);',
    block(o[HEAL], 'public static int indexOfId<T>(IList<T>? list, byte[]? id, Func<T, byte[]?> idOf) where T : class'), block(o[FIX], 'public static int lastIndexOfId<T>(IList<T>? list, byte[]? id, Func<T, byte[]?> idOf)'),
    'public int first(List<FriendMessage>? l, byte[]? id) => indexOfId(l, id, m => m.id); public int last(List<FriendMessage>? l, byte[]? id) => lastIndexOfId(l, id, m => m.id);',
    block(o[SCP], 'private static byte[] readHead16(string path)'), 'public byte[] head(string p) => readHead16(p);',
    'public string pane(bool vis, string plat) { rightContent.IsVisible = vis; DeviceInfo.Platform = plat; bool wide = rightContent.IsVisible; return $"{' + pane(o[HP], 0) + '} {' + oldNow + '} {' + pane(o[HP], 1) + '}"; }',
  ].map((x) => x.replace(/\{(wide && \([\s\S]*?\))\}/g, '{($1)}')));
  const N = wrap('New', [
    block(n[SCP], 'private void withdrawTransfer(Stream? stream, string what)'),
    'public void failFile(Stream? stream, string p) { var copy = (path: p, x: 0); ' + call('withdrawTransfer(stream, "Send file");', '}') + ' }',
    'public void failVoice(Stream? stream, string path) { ' + call('withdrawTransfer(stream, "Voice");', 'throw;') + ' }',
    'public void failPhoto(Stream? stream, string p) { ' + call('withdrawTransfer(stream, "Media");', 'fm = null;') + ' }',
    'public void del(byte[] msg_id) ' + del(n[SCP]),
    block(n[SCP], 'private FriendMessage? rowOfHex(string msg_id, string verb)'),
    'public FriendMessage? row(string msg_id, int v) => ' + ['private void onDeclineRequest(string msg_id)', 'private void onPayRequest(string msg_id)', 'public void onViewPayment(string msg_id)'].map((s, i) => `v == ${i} ? ` + /rowOfHex\(msg_id, "\w+"\)/.exec(block(n[SCP], s))[0]).join(' : ') + ' : null;',
    'public void voiceStarted() { ' + newVoice + ' }', block(n[SCP], 'internal void pushVoiceRecAsItIs()'),
    block(n[SCP], 'private static bool isVoiceIdHex(string? s)'), 'public static class ReactionSet { ' + /public const int MaxIdHexChars = \d+;/.exec(n[SET])[0] + ' ' + block(n[SET], 'public static bool isHexId(string? s)') + ' }',
    'public bool hexId(string? s) => ' + /if \(!(ReactionSet\.isHexId)\(hexId\)\)/.exec(block(n[SCP], 'private void onViewImage(string hexId)'))[1] + '(s); public bool voiceId(string? s) => isVoiceIdHex(s);',
    'public static class ChatHeal { ' + block(n[HEAL], 'internal static bool sameId(byte[] a, byte[] b)') + block(n[HEAL], 'public static int indexOfId<T>(IList<T>? list, byte[]? id, Func<T, byte[]?> idOf) where T : class') + ' }', block(n[FIX], 'public static int lastIndexOfId<T>(IList<T>? list, byte[]? id, Func<T, byte[]?> idOf)'),
    'public int first(List<FriendMessage>? l, byte[]? id) => ChatHeal.indexOfId(l, id, m => m.id); public int last(List<FriendMessage>? l, byte[]? id) => lastIndexOfId(l, id, m => m.id);',
    block(n[SI], 'internal static byte[] readHead(string path)'), 'public byte[] head(string p) => readHead(p);',
    block(n[HP], 'private static bool isDesktopPlatform()'),
    'public string pane(bool vis, string plat) { rightContent.IsVisible = vis; DeviceInfo.Platform = plat; return $"{' + pane(n[HP], 0) + '} {' + pane(n[HP], 0) + '} {' + pane(n[HP], 1) + '}"; }',
  ]);
  return stub + O + N;
}

const dir = mkdtempSync(join(tmpdir(), 'lean2-'));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
const tfm = 'net' + execFileSync('dotnet', ['--version'], { encoding: 'utf8' }).trim().split('.').slice(0, 2).join('.');
writeFileSync(join(dir, 'e.csproj'), `<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>${tfm}</TargetFramework><Nullable>enable</Nullable><NoWarn>$(NoWarn);CS8602;CS8604;CS8600;CS8603;CS0162;CS0649</NoWarn><ImplicitUsings>disable</ImplicitUsings></PropertyGroup></Project>`);
function run(src) {
  writeFileSync(join(dir, 'p.cs'), src);
  const r = spawnSync('dotnet', ['run', '--project', dir], { encoding: 'utf8', cwd: dir, maxBuffer: 1 << 27 });
  const m = /RESULT (.*)/.exec(r.stdout || '');
  if (!m) throw new Error('the program did not run\n' + (r.stdout + r.stderr).slice(-3000));
  return { out: r.stdout, differ: JSON.parse(m[1]) };
}

const now = run(sides());
console.log(now.out.trim());
let bad = Object.values(now.differ).some((d) => d !== 0);
if (argv.includes('--breaks')) {
  const E = (f, a, b) => (x) => { once(x[f], a); return { ...x, [f]: x[f].replace(a, () => b) }; };
  const BREAKS = [
    ['withdraw', 'the voice route keeps its file', E(SCP, 'deleteOwnVoiceFile(path);   // a new try', '// a new try')],
    ['withdraw', 'the stage is not cleared', (x) => { const m = block(x[SCP], 'private void withdrawTransfer(Stream? stream, string what)'); return { ...x, [SCP]: x[SCP].replace(m, () => m.replace('sendPreparedStage = 0;', '')) }; }],
    ['delete', 'the kept picture stays', E(SCP, 'ChatMediaStore.deleteMessage(friend.walletAddress, msg_id);   // never throws', '')],
    ['delete', 'a completed file keeps its transfer', E(SCP, 'del_msg.localSender)\n                        {\n                            TransferManager.removeOutgoingTransfer(del_msg.transferId);', 'del_msg.localSender)\n                        {\n                            if (!del_msg.completed) TransferManager.removeOutgoingTransfer(del_msg.transferId);')],
    ['row', 'the word of another verb', E(SCP, 'rowOfHex(msg_id, "onPayRequest")', 'rowOfHex(msg_id, "onDeclineRequest")')],
    ['voice', 'a recording at 0 ms is "idle"', E(SCP, 'if (recNow >= 0)', 'if (recNow > 0)')],
    ['hex', 'the voice id has no limit of its own', E(SCP, 'ReactionSet.isHexId(s) && s!.Length <= 2 * CoreConfig.maxMessageIdSize', 'ReactionSet.isHexId(s)')],
    ['hex', 'a longer id from the page', E(SET, 'MaxIdHexChars = 128;', 'MaxIdHexChars = 130;')],
    ['index', 'an id that starts the same is the same', E(HEAL, 'if (a.Length != b.Length)', 'if (a.Length < b.Length)')],
    ['head', '15 bytes', E(SI, 'byte[] head = new byte[16];', 'byte[] head = new byte[15];')],
    ['pane', 'each platform has the rail', (x) => ({ ...x, [HP]: x[HP].replace(/bool railPane = rightContent\.IsVisible && isDesktopPlatform\(\);/, 'bool railPane = rightContent.IsVisible;') })],
  ];
  for (const [table, what, edit] of BREAKS) {
    const d = run(sides(edit)).differ, red = Object.keys(d).filter((k) => d[k] !== 0), good = red.length === 1 && red[0] === table;
    console.log(`${good ? 'red ' : 'WRONG'} ${table}: ${what} → ${JSON.stringify(red)}`); if (!good) bad = true;
  }
}
process.exitCode = bad ? 1 : 0;

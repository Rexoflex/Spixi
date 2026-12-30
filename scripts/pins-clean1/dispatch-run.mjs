/* clean1 — the proof that a page's onNavigating takes the same addresses and does the same work after the work of its words moved out of the else-if
 * chain into named methods (the chain, its tests and their order stay). BY HAND, not a pin and not part of the smoke (it needs the .NET SDK with ICU,
 * and git):
 *   node scripts/pins-clean1/dispatch-run.mjs --old <rev> [--file Spixi/Pages/Contacts/ContactDetails.xaml.cs] [--class ContactDetails] [--breaks] [--table]
 * Two parts, both with the compiler's own parser (the Roslyn of the installed SDK, as scripts/quality/tokeq):
 * 1. THE WORK (dispatch/gen → "BODIES EQUAL"): branch n of now has the test of branch n of <rev>, and its body is either the body of before or ONE
 *    call of a new void method of the page whose body has the tokens of the body of before (comments and white space do not count). The call has no
 *    argument, or current_url, or what the FIRST statement of before made from it (`string token = current_url.Substring(…);`, or for SettingsPage
 *    `string file_name = downloadNameFromUrl(e.Url, current_url, "<word>");`): that
 *    statement is then the parameter, and the body of before names current_url nowhere else. Where that statement stood inside a `try` (one
 *    word of ContactDetails, ixian:openChat:), it is passed only as `current_url.Substring("<word>".Length)`, with or without `.Trim()`, behind the test
 *    `current_url.StartsWith("<word>", StringComparison.Ordinal)`: that cut cannot throw, so the try caught nothing from it. The only other change that is passed, and counted, is a
 *    dropped `e.Cancel = true;` as a whole statement directly before a `return;`. "Behind the chain" says what a `return` of a moved body now goes
 *    on to, and that it changes nothing (Cancel is true from the 2nd statement of onNavigating on; only the tail, which never moves, sets it false). The rest of onNavigating, every other member of the class and the file outside the class have the
 *    same tokens as in <rev>; a new member must be such a method, used by one branch. No symbol is defined in this parse, so the code under an #if is
 *    text to it: that text (as tokens) and every directive are compared too, in their order.
 * 2. THE ADDRESSES (dispatch/run → "DISPATCH EQUAL"): the REAL onNavigating of <rev> and of the work tree are compiled, with the work of each word
 *    replaced by a call that records the number of the word, and run on some 2,900 addresses (ContactDetails; 7,083 for SettingsPage): every word whole, with and without its colon, with a tail,
 *    one sign shorter, in capitals, behind other text, with signs that a comparison by culture passes over, encoded as a WebView can send it, two
 *    words in one address, file: addresses, unknown words; in 7 cultures; with the shared verbs (onNavigatingGlobal) taking none, all, some, and with
 *    the work of the word throwing. Each row: which word ran, cancelled or not, what the shared verbs were asked. --table prints the rows of the
 *    invariant culture.
 * --breaks: each change below, made in a copy of the work tree's file, must make part 1 or part 2 fail.
 * LIMITS: the stand-ins of dispatch/run/Harness.cs take the place of the page (WebNavigatingEventArgs, onNavigatingGlobal, SAgentChat.onVerb as its own
 * first statement); a rule class that a test calls is the real file (REAL below: S17Rules for SettingsPage), and a branch under an #if is not run; the work itself is not run, it is compared as tokens. A statement in a moved body means the same in its method only if it names no
 * local of onNavigating but current_url and does not use `e`: the compile of the app is the proof of that (the cloud does not compile the pages).
 * NOT SEEN, each a change that this proof calls equal: a new method with a name that the class, a partial file of it or its base class already has (the call
 * of another word can then bind to it; the a-chain pin of the page counts the calls in the main file) · the PLACE of an #if block among the statements around it (the
 * text under each #if and the order of the blocks are compared, not where a block stands). An attribute on a new method is refused. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '..', '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const old = arg('--old', null), file = arg('--file', 'Spixi/Pages/Contacts/ContactDetails.xaml.cs'), cls = arg('--class', 'ContactDetails');
if (!old) { console.error('usage: node scripts/pins-clean1/dispatch-run.mjs --old <rev> [--file <page .cs>] [--class <name>] [--breaks] [--table]'); process.exit(2); }
const CONSTS = ['Spixi/Utils/AgentChatRules.cs'];   // files whose text constants a row can name
const REAL = { SettingsPage: ['Spixi/Utils/S17Rules.cs'] };   // rule files that a test of the page calls: the run compiles the real file
const BREAKS = { 'Spixi/Pages/Contacts/ContactDetails.xaml.cs': [
  ['else if (current_url.StartsWith("ixian:kick:"))', 'else if (current_url.StartsWith("ixian:kick:", StringComparison.Ordinal))', 'an inherited loose test becomes exact', 'BOTH'],
  ['else if (current_url.Equals("ixian:leave", StringComparison.Ordinal))', 'else if (current_url.StartsWith("ixian:leave", StringComparison.Ordinal))', 'a whole word becomes a start', 'BOTH'],
  ['                askKick(current_url.Substring("ixian:kick:".Length));', '                askBan(current_url.Substring("ixian:kick:".Length));', 'a branch calls the method of another word', 'BODIES'],
  ['askBan(current_url.Substring("ixian:ban:".Length));', 'askBan(current_url.Substring("ixian:kick:".Length));', 'the argument of a word is cut by the length of another word', 'BODIES'],
  ['openSharedGroupChat(current_url.Substring("ixian:openChat:".Length).Trim());', 'openSharedGroupChat(current_url.Substring("ixian:openChat:".Length));', 'the argument of a word is not what the work read before', 'BODIES'],
  ['else if (current_url.StartsWith("ixian:openChat:", StringComparison.Ordinal))', 'else if (current_url.StartsWith("ixian:openChat:"))', 'the test of the word whose cut left a try is no longer ordinal', 'BOTH'],
  ['            friend.setUserDefinedNick(nick);', '            friend.setUserDefinedNick(nick.Trim());', 'the work of a word changes', 'BODIES'],
  ['                askLeave();\n', '                askLeave();\n                return;\n', 'a statement more in a branch', 'BODIES'],
  ['            e.Cancel = true;\n\n            if (onNavigatingGlobal(current_url))', '            if (onNavigatingGlobal(current_url))', 'a word whose work throws is not cancelled', 'BOTH'],
  ['                e.Cancel = false;\n                return;', '                return;', 'the page\'s own file: load is cancelled', 'BOTH'],
  ['        private void askLeave()\n', '        private async void askLeave()\n', 'the method of a word is async', 'BODIES'],
], 'Spixi/Pages/Settings/SettingsPage.xaml.cs': [
  ['else if (current_url.Equals("ixian:dev", StringComparison.Ordinal))', 'else if (current_url.StartsWith("ixian:dev", StringComparison.Ordinal))', 'a whole word becomes a start', 'BOTH'],
  ['else if (current_url.StartsWith("ixian:apply:", StringComparison.Ordinal))', 'else if (current_url.StartsWith("ixian:appl", StringComparison.Ordinal))', 'the start that a word is known by gets shorter', 'BOTH'],
  ['                openStorePage();\n', '                openDevPage();\n', 'a branch calls the method of another word', 'BODIES'],
  ['openDownload(downloadNameFromUrl(e.Url, current_url, "ixian:openDownload:"));', 'openDownload(downloadNameFromUrl(e.Url, current_url, "ixian:deleteDownload:"));', 'the file name of a word is cut by the length of another word', 'BODIES'],
  ['switchPaymentAuth(current_url.Substring("ixian:paymentAuth:".Length));', 'switchPaymentAuth(current_url.Substring("ixian:paymentAuth:".Length).Trim());', 'the argument of a word is not what the work read before', 'BODIES'],
  ['SFileOperations.open(path);', 'SFileOperations.open(path.Trim());', 'the work of a word changes', 'BODIES'],
  ['if (split_url.Length == 3 && split_url[2].Length >= 10)', 'if (split_url.Length == 3 && split_url[2].Length >= 1)', 'the work of a word that did not move changes', 'BODIES'],
  ['if (MacShareFlags.NoItemsHandler)', 'if (!MacShareFlags.NoItemsHandler)', 'a token under an #if changes', 'BODIES'],
  ['                landOnTabThenExit(current_url);\n', '                landOnTabThenExit(current_url);\n                return;\n', 'a statement more in a branch', 'BODIES'],
  ['            e.Cancel = true;\n\n            if (onNavigatingGlobal(current_url))', '            if (onNavigatingGlobal(current_url))', 'a word whose work throws is not cancelled', 'BOTH'],
  ['                e.Cancel = false;\n                return;', '                return;', 'the page\'s own file: load is cancelled', 'BOTH'],
  ['        private void openDevPage()\n', '        private async void openDevPage()\n', 'the method of a word is async', 'BODIES'],
  ['        private void openStorePage()\n', '        [System.Diagnostics.Conditional("NEVER")]\n        private void openStorePage()\n', 'the method of a word has an attribute that compiles its call away', 'BODIES'],
] };
const work = mkdtempSync(join(tmpdir(), 'dispatch-'));
process.on('exit', () => { try { rmSync(work, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const stop = (m) => { console.error('dispatch: ' + m); process.exit(2); };
const sh = (cmd, a) => { const r = spawnSync(cmd, a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }); return { code: r.status, out: (r.stdout || '') + (r.stderr || '') }; };
const show = sh('git', ['show', old + ':' + file]);
if (show.code !== 0) stop('git show ' + old + ':' + file + ' failed');
writeFileSync(join(work, 'old.cs'), show.out);
cpSync(join(here, 'dispatch', 'gen'), join(work, 'gen'), { recursive: true });
const mk = sh('dotnet', ['build', join(work, 'gen'), '-v', 'q', '-nologo', '-o', join(work, 'bin-gen')]);
if (mk.code !== 0) stop('the build of gen failed\n' + mk.out.slice(-1500));

function prove(name, text, table) {
  writeFileSync(join(work, name + '.cs'), text);
  const g = sh('dotnet', [join(work, 'bin-gen', 'gen.dll'), join(work, 'old.cs'), join(work, name + '.cs'), cls, join(work, 'gen-' + name), ...CONSTS.map((c) => join(root, c)), '--words', ...(REAL[cls] || []).map((c) => join(root, c))]);
  if (g.code !== 0 && g.code !== 1) return { bodies: false, dispatch: false, text: 'gen failed: ' + g.out.slice(-600) };
  cpSync(join(here, 'dispatch', 'run'), join(work, 'run-' + name), { recursive: true });
  mkdirSync(join(work, 'gen-' + name, 'real'), { recursive: true });
  for (const f of REAL[cls] || []) cpSync(join(root, f), join(work, 'gen-' + name, 'real', basename(f)));
  const b = sh('dotnet', ['build', join(work, 'run-' + name), '-v', 'q', '-nologo', '-o', join(work, 'bin-' + name), '-p:Gen=' + join(work, 'gen-' + name)]);
  if (b.code !== 0) return { bodies: g.code === 0, dispatch: false, text: g.out + '\nthe run does not compile:\n' + b.out.split('\n').filter((l) => / error /.test(l)).slice(0, 3).join('\n') };
  const r = sh('dotnet', [join(work, 'bin-' + name, 'run.dll'), ...(table ? ['--table'] : [])]);
  return { bodies: g.code === 0, dispatch: r.code === 0, text: g.out + r.out };
}
const now = readFileSync(join(root, file), 'utf8');
const res = prove('new', now, process.argv.includes('--table'));
console.log(res.text.trimEnd());
let bad = res.bodies && res.dispatch ? 0 : 1;
if (process.argv.includes('--breaks') && !bad) {
  for (const [find, put, why, part] of BREAKS[file] || stop('no breaks are written for ' + file)) {
    if (now.split(find).length !== 2) stop('"' + find.slice(0, 60) + '" stands ' + (now.split(find).length - 1) + ' times');
    const r = prove('break' + BREAKS[file].findIndex((x) => x[2] === why), now.replace(find, () => put), false);
    const red = part === 'BODIES' ? !r.bodies : !r.bodies && !r.dispatch;
    console.log((red ? '✓ ' : '✗ ') + why + ' → ' + (r.bodies ? '' : 'BODIES NOT EQUAL ') + (r.dispatch ? '' : 'DISPATCH NOT EQUAL'));
    if (!red) bad = 1;
  }
}
console.log(bad ? 'dispatch: NOT PROVED' : 'dispatch: PROVED' + (process.argv.includes('--breaks') ? ', every break is seen' : ''));
process.exit(bad);

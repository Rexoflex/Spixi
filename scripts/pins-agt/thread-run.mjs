/* agt — a message in each channel of a 1:1 contact, with the REAL Ixian-Core (friend list, message files, reactions, deletes) and the app's real text: Node.addMessageWithType,
 * StreamProcessor.resolveMessageChannel, UIHelpers.deleteMessage, the read marks of SingleChatPage (its .Seen.cs whole, two methods and one block cut out), SpixiPendingMessageProcessor.cs,
 * SpixiLocalStorageCallbacks.cs, CoreMessageWriter.cs, SThreads.cs, SLastMessage.cs. By hand:
 *   node scripts/pins-agt/thread-run.mjs [--root <tree>] [--libs <folder>]       one line for each case; exit 1 when a case is not as it must be. A tree from before the batch
 *                                                                              builds too: there the cases of the conditions are WRONG and the controls are ok
 *   --libs as in ../pins-revfix13/pay-run.mjs · --cases <folder>: the cases of another batch over the same model (../pins-ag4/work-run.mjs)
 * LIMITS: the page is a stand-in that holds those cuts: "opens" gives it the channel by the app's own expression, runs the block of loadMessages that empties the count, and marks the
 * rows; no WebView, no phone. The notification, the sound, the transfer list and the network are recorders. */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? resolve(args.splice(i, 2)[1]) : ''; };
const root = opt('--root') || resolve(here, '..', '..'), libs = opt('--libs'), cases = opt('--cases'), core = resolve(root, '..', 'Ixian-Core'), work = mkdtempSync(join(tmpdir(), 'threadrun-'));
process.on('exit', () => rmSync(work, { recursive: true, force: true }));
const text = (f) => readFileSync(join(root, f), 'utf8').replace(/^\ufeff/, '').replace(/\r\n/g, '\n');
const cut = (t, sig, indent = '        ') => { const i = t.indexOf(sig); if (i < 0 || t.indexOf(sig, i + 1) >= 0) throw new Error('not one time: ' + sig); return t.slice(i, t.indexOf('\n' + indent + '}\n', i) + indent.length + 3); };
mkdirSync(join(work, 'src', 'gen'), { recursive: true });
cpSync(join(here, 'run'), join(work, 'src'), { recursive: true });
if (cases) cpSync(cases, join(work, 'src'), { recursive: true });
const page = text('Spixi/Pages/Chat/SingleChatPage.xaml.cs'), ui = text('Spixi/Utils/UIHelpers.cs'), sp = text('Spixi/Network/StreamProcessor.cs');
const now = existsSync(join(root, 'Spixi/Meta/SThreads.cs'));
const using = 'using System; using System.Collections.Generic; using System.Linq; using System.Threading.Tasks; using IXICore; using IXICore.Meta; using IXICore.Streaming; using IXICore.Streaming.Models; using IXICore.Utils; using IXICore.SpixiBot; using SPIXI.Meta; using SPIXI.Lang; using Spixi;\n';
const gen = (f, t) => writeFileSync(join(work, 'src', 'gen', f), using + t);
gen('Node.cs', 'namespace SPIXI.Meta { partial class Node {\n' + cut(text('Spixi/Meta/Node.cs'), 'public static FriendMessage? addMessageWithType(FriendMessageType type,') + '} }\n');
gen('StreamProcessor.cs', 'namespace SPIXI { static partial class StreamProcessor {\n' + cut(sp, 'internal static int resolveChannelForMessage(') + cut(sp, 'private static int resolveMessageChannel(')
  + (cases ? 'public static bool takes(Friend? friend, SpixiMessage spixi_message, Address? group_sender_address) { ' + sp.match(/\n {24}if \(!(SAgentWork\.receive\([^\n]*?\))\) handleAppProtocolData\(/)[1].replace(/^/, 'return ') + '; }\n' : '') + '} }\n');
gen('UIHelpers.cs', 'namespace SPIXI { static partial class UIHelpers {\n' + cut(ui, 'public static void deleteMessage(') + cut(ui, 'public static bool isChatScreenDisplayed(') + (now ? ui.match(/public static bool isMessageSeenNow\([^\n]*\n/)[0] : '') + '} }\n');
const opens = [...page.matchAll(/^ {12}(selectedChannel = [^\n]*;)$/gm)].map((m) => m[1]).filter((l) => /openOn|lastMessageChannel/.test(l));
if (opens.length !== 2 || opens[0] !== opens[1]) throw new Error('the two places that give the page its channel: ' + JSON.stringify(opens));
const zero = page.match(/\n( {16}if \(!prepend && !entersLater && [^\n]*> 0\)[^\n]*\n {16}\{\n[\s\S]*?\n {16}\}\n)/)[1];
gen('Page.cs', 'namespace SPIXI { public partial class SingleChatPage {\n' + cut(page, 'private void updateMessageReadStatus(') + cut(page, 'public void updateMessagesReadStatus()')
  + 'private void give() { ' + opens[0] + ' }\n'
  + 'private void enter() { int readChannel = selectedChannel; bool prepend = false, zeroedUnread = false; bool entersLater = !prepend && enterWaits();\n' + zero + '}\n'
  + (now ? '' : 'internal void rowElsewhere(FriendMessage m, int channel) { }\n') + '} }\n');
const b = spawnSync('dotnet', ['build', join(work, 'src'), '-c', 'Release', '-v', 'q', '-o', join(work, 'bin'), '-p:SpixiRoot=' + root, '-p:CoreRoot=' + core, '-p:LibDir=' + libs, '-p:Threads=' + now, '-p:Cases=' + !!cases], { encoding: 'utf8', cwd: work });
if (b.status !== 0) { console.log('THREADRUN build failed\n' + [...new Set((b.stdout + b.stderr).split('\n').filter((l) => /error/.test(l)))].slice(0, 30).join('\n')); process.exit(2); }
const r = spawnSync('dotnet', [join(work, 'bin', 'run.dll')], { encoding: 'utf8', cwd: work, timeout: 600000 });
console.log((r.stdout || '').trim() + (r.status > 1 ? '\n' + (r.stderr || '').slice(-1500) : ''));
process.exit(r.status === 0 ? 0 : 1);

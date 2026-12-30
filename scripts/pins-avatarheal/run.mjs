/* avatarheal — the feature with the REAL Ixian-Core, by hand (it needs the .NET 10 SDK; the pins of the smoke are a-cs.mjs, the rules run in scripts/csh):
 *   node scripts/pins-avatarheal/run.mjs [--libs <folder>]
 *   --libs: BouncyCastle.Cryptography, Mono.Nat, Newtonsoft.Json and RocksDbSharp as .dll, for a computer that cannot reach nuget.org
 * names    — the message "createGroup" from one app to another: Core packs it, reads it and makes the group; then the bodies of SingleChatPage.resolveNick and HomePage.resolveExcerptSender, cut out
 *            of the app, name the member. The same again with the bodies as they were (each SMemberName.of(friend, x) back to Core's getNick), so the fault is seen too.
 * pictures — SAvatarHeal.cs with Core's friend list, wallet, messages and queue: what a round and an open chat put into the queue, and what Core answers to the question.
 * Exit 0 = every line is ok.
 * LIMITS: of the places that show a name only these two bodies run, and what a creator sends is the rule itself, not the line of the page (a-cs n1, n3 hold the rest as text). No network: "connected" is a value of the run, and the queue is read before Core sends. What a phone shows is for the walk. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), l = args.indexOf('--libs'), libs = l >= 0 ? resolve(args[l + 1]) : '';
const root = resolve(here, '..', '..'), text = (f) => readFileSync(join(root, f), 'utf8').replace(/^\ufeff/, '').replace(/\r\n/g, '\n');
const once = (t, s) => { if (t.split(s).length !== 2) throw new Error('not one time: ' + s); return t; };
/* a member from its signature to the closing brace at its own indent */
const cut = (t, sig) => { once(t, sig); const i = t.indexOf(sig); return t.slice(i, t.indexOf('\n        }\n', i) + 11); };
const work = mkdtempSync(join(tmpdir(), 'avatarheal-'));
process.on('exit', () => { try { rmSync(work, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
cpSync(join(here, 'run'), work, { recursive: true });
mkdirSync(join(work, 'gen'));
const bubble = cut(text('Spixi/Pages/Chat/SingleChatPage.xaml.cs'), 'public string resolveNick(string senderNick, Address senderAddress)');
const row = cut(text('Spixi/Pages/Home/HomePage.xaml.cs'), 'private static string resolveExcerptSender(Friend friend, FriendMessage msg)').replace('private static', 'public static');
const before = (t) => once(t, 'SMemberName.of(friend,').replace(/SMemberName\.of\(friend, (\w+)\)/, 'friend.users?.getUser($1)?.getNick()');
const using = 'using System; using System.Linq; using IXICore; using IXICore.Meta; using IXICore.Streaming;\n';
writeFileSync(join(work, 'gen', 'Cut.cs'), using + 'namespace SPIXI {\n  partial class Utils {\n' + cut(text('Spixi/Utils/Utils.cs'), 'public static bool hidesParticipants(Friend? friend)') + '}\n'
  + '  class Now { public Friend friend;\n' + bubble + row + '}\n  class Before { public Friend friend;\n' + before(bubble) + before(row) + '} }\n');
const net = 'NetworkClientManager.getConnectedClients(true).Length > 0';
writeFileSync(join(work, 'gen', 'SAvatarHeal.cs'), once(text('Spixi/Meta/SAvatarHeal.cs'), net).replace(net, 'Run.connected'));
const r = spawnSync('dotnet', ['run', '--project', work, '-c', 'Release', '-p:SpixiRoot=' + root, '-p:CoreRoot=' + resolve(root, '..', 'Ixian-Core'), '-p:LibDir=' + libs], { encoding: 'utf8', cwd: work, maxBuffer: 1 << 28 });
console.log([...new Set((r.stdout + r.stderr).split('\n').filter((x) => /(?:^(?:ok|RED|RESULT)\b)|(?:error)|(?:Unhandled)/.test(x)))].slice(0, 60).join('\n'));
process.exitCode = r.status === 0 && /RESULT .* red=0/.test(r.stdout) ? 0 : 1;

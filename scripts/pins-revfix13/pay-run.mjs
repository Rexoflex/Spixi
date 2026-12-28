/* revfix13 — a payment request and a wallet send, with the REAL Ixian-Core (friend list, message files, activity storage, queue), the REAL SPayments.cs, ArrivalGuard.cs and
 * CoreMessageWriter.cs, and the bodies of Node.cs that build and queue a payment. By hand:
 *   node scripts/pins-revfix13/pay-run.mjs [--root <tree>] [--libs <folder>]        builds, runs each case, one line for each; exit 1 when a case is not as it must be
 *   --libs: BouncyCastle.Cryptography, Mono.Nat, Newtonsoft.Json and RocksDbSharp as .dll and a librocksdb.so, for a computer that cannot reach nuget.org
 * LIMITS: two calls are recorders: CoreStreamProcessor.sendMessage (SPayments) and CoreStreamProcessor.transactionSend (Node; a case can let it throw). The page, the native dialog and
 * the phone's auth step are stand-ins. "Load" is the call order of SingleChatPage.loadMessages (pins-s5/p0 holds that order in the app). No relay is connected. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? resolve(args.splice(i, 2)[1]) : ''; };
const root = opt('--root') || resolve(here, '..', '..'), libs = opt('--libs'), core = resolve(root, '..', 'Ixian-Core'), work = join(tmpdir(), 'payrun-' + root.replace(/\W+/g, '_'));
const text = (f) => readFileSync(join(root, f), 'utf8').replace(/^\ufeff/, '').replace(/\r\n/g, '\n');
/* the text of a member from its signature to the closing brace at its own indent */
const cut = (t, sig) => { const i = t.indexOf(sig); if (i < 0 || t.indexOf(sig, i + 1) >= 0) throw new Error('not one time: ' + sig); return t.slice(i, t.indexOf('\n        }\n', i) + 11); };
const swap = (t, a, b, n) => { if (t.split(a).length !== n + 1) throw new Error(a + ' stands ' + (t.split(a).length - 1) + ' times, not ' + n); return t.replaceAll(a, b); };
rmSync(work, { recursive: true, force: true }); mkdirSync(join(work, 'src', 'gen'), { recursive: true });
cpSync(join(here, 'run'), join(work, 'src'), { recursive: true });
const nd = text('Spixi/Meta/Node.cs'), sp = text('Spixi/Utils/SPayments.cs'), sends = sp.split('CoreStreamProcessor.sendMessage(').length - 1;
const using = 'using System; using System.Collections.Generic; using System.Linq; using IXICore; using IXICore.Activity; using IXICore.Meta; using IXICore.Network; using IXICore.Streaming; using IXICore.Utils; using SPIXI; using static IXICore.Transaction;\n';
writeFileSync(join(work, 'src', 'gen', 'Node.cs'), using + 'namespace SPIXI.Meta { partial class Node {\n' + [
  swap(cut(nd, 'public override bool addTransaction(Transaction tx, List<Address> relayNodeAddresses'), 'CoreStreamProcessor.transactionSend(', 'Bench.transactionSend(', 1),
  cut(nd, 'public static IxiNumber getAvailableBalance()'), cut(nd, 'static public IxiNumber calculateTransactionFeeFromAvailableBalance('), cut(nd, 'static public IxiNumber calculateTransactionFee('),
  cut(nd, 'static public (Transaction? transaction, List<Address>? relayNodeAddresses, List<ExtendedAddress>? extendedAddresses) prepareTransactionFrom('), cut(nd, 'static public Transaction sendTransactionFrom('),
].join('\n') + '} }\n');
writeFileSync(join(work, 'src', 'gen', 'SPayments.cs'), swap(sp, 'CoreStreamProcessor.sendMessage(', 'Bench.sendMessage(', sends));
writeFileSync(join(work, 'src', 'gen', 'texts.txt'), text('Spixi/Resources/Raw/lang/en-us.txt'));
const b = spawnSync('dotnet', ['build', join(work, 'src'), '-c', 'Release', '-v', 'q', '-o', join(work, 'bin'), '-p:SpixiRoot=' + root, '-p:CoreRoot=' + core, '-p:LibDir=' + libs], { encoding: 'utf8', cwd: work });
if (b.status !== 0) { console.log('PAYRUN build failed\n' + (b.stdout + b.stderr).split('\n').filter((l) => /error/.test(l)).slice(0, 20).join('\n')); process.exit(2); }
const r = spawnSync('dotnet', [join(work, 'bin', 'run.dll'), join(work, 'src', 'gen', 'texts.txt')], { encoding: 'utf8', cwd: work, timeout: 600000 });
console.log((r.stdout || '').trim() + (r.status > 1 ? '\n' + (r.stderr || '').slice(-1500) : ''));
process.exit(r.status === 0 ? 0 : 1);

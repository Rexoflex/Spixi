/* syncfix — a sync against a stand-in node, with the REAL Ixian-Core (NetworkClient over TCP, NetworkQueue, TransactionInclusion, both storages), the REAL ProofStart.cs and the
 * bodies cut out of the app's files: handleTransactionsChunk3, handleBlockHeaders4 and the case pitData2 (NetworkProtocol.cs), addIncomingTransaction and stop (Node.cs). By hand:
 *   node scripts/pins-syncfix/sync-run.mjs [--root <tree>] build [--libs <folder>] | <name>=<value> …        one run, one line `RESULT {…}`
 *   --libs: BouncyCastle.Cryptography, Mono.Nat, Newtonsoft.Json and RocksDbSharp as .dll and a librocksdb.so, for a computer that cannot reach nuget.org
 * on=1|0 the switch · blocks=3000 the chain · own=<n> how many blocks hold an own transaction (one each) · made=1 at most so many blocks before its block it was made ·
 * secs=60 the end · delay=200 ms of the node, work=0 ms more for an answer with headers (a real node reads 250 blocks for it) · read=0.12 / write=0 extra ms for a header read / write ·
 * name=honest|zero|low|high|end|future|max|random|half|turn the number that the packet names (turn: wrong for one answer after two good ones) · lose=none|headers|all|gap|proof (the first header packet of one answer in three; that
 * answer whole; one header in its middle; the first answer for each proof) · close=<n> Node.stop() at n headers, wait=<ms> later, gap=<ms> what TransferManager.stop costs.
 * relay=1 the proofs of an answer come before its transactions, as over a relay on a slow line · fake=1 the proof that comes with an answer fits the named
 * number and no header · press=1 one more thread runs the pass of Core all the time · rest=20 s to wait after the last header · log=0 no log file.
 * Result: headers and headers a minute; of the own transactions whose header is stored: final, in the wrong block, pending, expired, unknown, missing in the
 * wallet list; how many proofs the app asked for.
 * LIMITS: one node on the same machine that answers in the order of the public node code; blocks of version 12 without signatures; no wallet list on a screen; the numbers of a
 * computer: the ratio of two runs is the result. */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), r = args.indexOf('--root'), top = r >= 0 ? args.splice(r, 2)[1] : join(here, '..', '..');
const l = args.indexOf('--libs'), libs = l >= 0 ? resolve(args.splice(l, 2)[1]) : '';
const root = resolve(top), core = resolve(root, '..', 'Ixian-Core'), work = join(tmpdir(), 'syncrun-' + root.replace(/\W+/g, '_'));
const text = (f) => readFileSync(join(root, f), 'utf8').replace(/^\ufeff/, '').replace(/\r\n/g, '\n');
/* the text of a member from its signature to the closing brace at its own indent */
const cut = (t, sig) => { const i = t.indexOf(sig); if (i < 0 || t.indexOf(sig, i + 1) >= 0) throw new Error('not one time: ' + sig); return t.slice(i, t.indexOf('\n        }\n', i) + 11); };
/* the block of `case ProtocolMessageCode.pitData2:` */
const pit = (t) => { const i = t.indexOf('case ProtocolMessageCode.pitData2:'); return t.slice(t.indexOf('{', i), t.indexOf('\n                        }\n', i) + 27); };
if (args[0] === 'build') {
  rmSync(work, { recursive: true, force: true }); mkdirSync(join(work, 'src', 'gen'), { recursive: true });
  cpSync(join(here, 'run'), join(work, 'src'), { recursive: true });
  const np = text('Spixi/Network/NetworkProtocol.cs'), nd = text('Spixi/Meta/Node.cs'), using = 'using System; using System.Collections.Generic; using System.IO; using System.Linq; using System.Threading; using System.Threading.Tasks; using IXICore; using IXICore.Activity; using IXICore.Meta; using IXICore.Network; using IXICore.Utils; using SPIXI.Meta;\n';
  writeFileSync(join(work, 'src', 'gen', 'Cut.cs'), using + 'namespace SPIXI.Network { public class ProtocolMessage {\n' + cut(np, 'public static void handleTransactionsChunk3(') + cut(np, 'private static void handleBlockHeaders4(').replace('private', 'public') + 'public static void pitData2(byte[] data, RemoteEndpoint endpoint) ' + pit(np) + '} }\n'
    + 'namespace SPIXI.Meta { partial class Node {\n' + cut(nd, 'static private void stop()') + cut(nd, 'public override bool addIncomingTransaction(Transaction tx)') + '} }\n');
  const b = spawnSync('dotnet', ['build', join(work, 'src'), '-c', 'Release', '-v', 'q', '-o', join(work, 'bin'), '-p:SpixiRoot=' + root, '-p:CoreRoot=' + core, '-p:LibDir=' + libs], { encoding: 'utf8', cwd: work });
  if (b.status !== 0) { console.log('SYNCRUN build failed\n' + (b.stdout + b.stderr).split('\n').filter((l) => /error/.test(l)).slice(0, 20).join('\n')); process.exit(1); }
  console.log('SYNCRUN built ' + work);
} else {
  if (!existsSync(join(work, 'bin', 'run.dll'))) { console.log('SYNCRUN: build first'); process.exit(3); }
  const dir = mkdtempSync(join(tmpdir(), 'syncrun-data-'));
  const p = spawnSync('dotnet', [join(work, 'bin', 'run.dll'), ...args, 'dir=' + dir], { encoding: 'utf8' });
  console.log(args.join(' ') + ' → ' + (p.stdout.split('\n').filter((l) => /^(RESULT|ERROR)/.test(l)).join('\n  ') || 'no result ' + (p.stdout + p.stderr).slice(-1500)));
  if (process.env.SYNCRUN_KEEP) console.log(dir); else rmSync(dir, { recursive: true, force: true });
}

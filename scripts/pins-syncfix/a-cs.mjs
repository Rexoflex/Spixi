/* ==== syncfix a-cs (P175) — the search for a payment's proof starts at the block that the packet names; the app closes in an order that loses no packet
 * SOURCE TEXT, comment-stripped. The rules of the start run in the C# harness (scripts/csh/ProofStartTests.cs) and, with the real Ixian-Core and the bodies cut out of
 * NetworkProtocol.cs and Node.cs, in scripts/pins-syncfix/sync-run.mjs, by hand. This module holds what the cloud gates cannot compile:
 *   n1 calls    — the four calls of ProofStart, each once in the app, each behind the switch, each at its place: the offer only for a payment that is new; the proof after Core
 *                 had it; the headers before Core reads them, the check after it.
 *   n2 off      — without those four statements, and without the look at the shape that stands before both readers (pins-small1/a-cs g1: it has no switch), the two handlers and the
 *                 case pitData2 are the text of the base (SHA-256): the switch OFF is the old path.
 *   n3 only     — ProofStart.cs writes no `applied`, takes no lock but the one of the list, stores nothing and calls nothing of Core but reads.
 *   f1 switch   — ProofStartFlags: its own key, once; default ON; a stored 0 acts only in dev mode; read by SpixiFlags.init.
 *   o1 order    — Node.stop(): the chat storage and the stream processor, then the queue and the header check with 2 s at most, the header storage, the wallet list, the rest
 *                 of that wait, and only then everything that can wait: transfers, peers, network. pause() is the last call.
 *   o2 callers  — who ends the node: the four callers of IxianHandler.shutdown, and Node.stop only through Node.shutdown.
 * LIMITS (#1735): how the ids of a proof are looked up is not held here (the test many_payments… sees only a call into the tree under the lock, not a slow search). Text, not compiled code: an alias, a helper with another name, reflection or a second partial is not seen. n2 hashes three bodies: a change there needs a look
 * at the diff, then a new hash. Deliberate breaks (#802): scripts/pins-syncfix/breaks.mjs. */
import { createHash } from 'node:crypto';
import { readdirSync as list } from 'node:fs';

const BASE = { chunk: 'b51536f54fe0f186073b41f0d19dfaa2549f52c4cd56b9bdca52d2c1781e176e', heads: '22be96111383f93c5c6a5164276c06d6f881f34145ee0114702aa4c3e8b2ab9b', pit: '00eb025c2be812586f2a9e221ad60fdc3a827996ca19ad24d9333d018692ee25' };   // of work/pushfreeze @ 03c70198

export default async function (h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const norm = (t) => t.replace(/\s+/g, ' ').trim(), sha = (t) => createHash('sha256').update(t, 'utf8').digest('hex'), count = (t, s) => t.split(s).length - 1;
  const rd = (f) => norm(stripCode(readFileSync(join(root, f), 'utf8')));
  const row = (id, text, keys) => { const bad = Object.entries(keys).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, '★ syncfix ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  /* the text from the signature to its closing brace; string and char literals are skipped */
  const block = (t, sig) => {
    const i = t.indexOf(sig); if (i < 0 || count(t, sig) !== 1) return '';
    let d = 0;
    for (let k = t.indexOf('{', i); k > 0 && k < t.length; k++) {
      const c = t[k];
      if (c === '"' || c === "'") { k++; while (k < t.length && t[k] !== c) { if (t[k] === '\\') k++; k++; } continue; }
      if (c === '{') d++; else if (c === '}' && --d === 0) return t.slice(i, k + 1);
    }
    return '';
  };
  const cs = (d) => list(join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (/^(obj|bin|node_modules)$/.test(e.name) ? [] : cs(d + '/' + e.name)) : /\.cs$/i.test(e.name) ? [d + '/' + e.name] : []));
  const ALL = cs('Spixi').map((f) => [f, rd(f)]), of = (re) => ALL.filter(([, t]) => re.test(t)).map(([f]) => f).sort().join();

  const NP = rd('Spixi/Network/NetworkProtocol.cs'), PS = rd('Spixi/Utils/ProofStart.cs');
  const on = 'if (ProofStartFlags.On) ProofStart.', H = 'IxianHandler.getLastBlockHeight()', N = 'Node.tiv.blockHeadersToRequestInChunk';
  const OFFER = on + `offer(tx, tx_bytes, ${H}, ${N}, ConsensusConfig.getRedactedWindowSize());`, PROOF = on + `proof(data, tree, ${H}, ${N});`, SHAPE = 'int tree = ProofStart.treeAt(data); if (tree < 0) { Logging.warn("Received pit data with a wrong shape from {0}. Ignoring.", endpoint.getFullAddress()); return; }', HEADS = on + 'headers(headersBytes);', CHECK = on + `check(from, ${H});`;
  const chunk = block(NP, 'public static void handleTransactionsChunk3('), heads = block(NP, 'private static void handleBlockHeaders4('), pit = block(NP, 'case ProtocolMessageCode.pitData2:');
  row('n1', 'the four calls stand behind the switch, each at its place', {
    offer: chunk.includes('if (IxianHandler.addIncomingTransaction(tx)) { processedTxCount++; ' + OFFER + ' }') && chunk.includes('Transaction tx = new Transaction(tx_bytes, false, true);'),
    proof: pit.includes('Node.tiv.receivedPIT2(data, endpoint); ' + PROOF + ' }'),
    headers: heads.includes(HEADS + ' Node.tiv.receivedBlockHeaders3(headersBytes, endpoint); ' + CHECK + ' }'),
    once: count(NP, 'ProofStart.') === 5 && of(/\bProofStart\./) === 'Spixi/Network/NetworkProtocol.cs',
  });
  const off = (t, ...cuts) => sha(norm(cuts.reduce((a, c) => a.replace(c + ' ', ''), t)));
  row('n2', 'the switch OFF is the old text', { chunk: off(chunk, OFFER) === BASE.chunk, heads: off(heads, HEADS, CHECK) === BASE.heads, pit: off(pit, SHAPE, PROOF) === BASE.pit });
  row('n3', 'ProofStart.cs changes only which object an entry holds', {
    applied: !/applied\s*(=[^=]|\+\+|--|\+=|-=)|(\+\+|--)[\w.]*applied|(Volatile\.Write|Interlocked\.(?!Read\b)\w+)\s*\(/.test(PS) && count(PS, 'Interlocked.Read(ref s.named.applied)') === 1,
    held: (PS.match(/entry!\.\w+ = [^;]+;/g) || []).join() === 'entry!.transaction = s.named;,entry!.transaction = s.first;',
    lock: count(PS, 'lock (') === count(PS, 'lock (PendingTransactions.pendingTransactions)') && count(PS, 'lock (') === 6 && !/Monitor\.|SemaphoreSlim|\.Wait\(|Thread\.Sleep/.test(PS),
    list: !/pendingTransactions\.(Remove|Clear|Add|TryAdd)\(|pendingTransactions\[|PendingTransactions\.(remove|clear|add\w+)\(/.test(PS),
    stores: !/Preferences|activityStorage|\bstorage\b|IStorage|\bFile\b|Node\.|IxianHandler/.test(PS),
  });

  const FL = rd('Spixi/Utils/SpixiFlags.cs'), flag = block(FL, 'public static class ProofStartFlags');
  row('f1', 'the switch is its own, ON, and read at the start', {
    key: count(FL, '"flagProofStart"') === 1 && of(/"flagProofStart"/) === 'Spixi/Utils/SpixiFlags.cs',
    on: flag.includes('public static bool On { get; private set; } = true;'),
    read: flag.includes('try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1)); } catch (Exception) { On = true; }'),
    init: count(FL, 'ProofStartFlags.read();') === 1 && block(FL, 'public static void init()').includes('ProofStartFlags.read();'),
  });

  const ND = rd('Spixi/Meta/Node.cs'), stop = block(ND, 'static private void stop()');
  const ORDER = ['if (!running) { return; }', 'running = false;', 'IxianHandler.localStorage.stop();', 'streamProcessor.stop();', 'MiniAppManager.stop();',
    'Task packets = Task.Run(() => { try { NetworkQueue.stop(); } finally { tiv.stop(); } });', 'try { packets.Wait(2000); } catch (Exception) { }',
    'try { storage.stopStorage(); } finally { activityStorage.stopStorage(); }', 'try { packets.Wait(); } catch (Exception e) {', 'TransferManager.stop();', 'PeerStorage.savePeersFile(true);',
    'PresenceList.stopKeepAlive();', 'NetworkClientManager.stop();', 'StreamClientManager.stop();', 'UpdateVerify.stop();', 'pause();'];
  const at = ORDER.map((s) => (count(stop, s) === 1 ? stop.indexOf(s) : -1));
  row('o1', 'Node.stop() ends the packets, then closes the headers, then the wallet list', {
    each: at.every((i) => i >= 0), order: at.every((i, k) => k === 0 || i > at[k - 1]),
    once: count(stop, 'NetworkQueue.') === 1 && count(stop, 'tiv.') === 1 && (stop.match(/(?<!\w)storage\./g) || []).length === 1 && count(stop, 'activityStorage.') === 1,
  });
  row('o2', 'who ends the node', {
    callers: of(/IxianHandler\.shutdown\(\)/) === ['Spixi/App.xaml.cs', 'Spixi/Pages/Settings/SettingsPage.xaml.cs', 'Spixi/Platforms/MacCatalyst/AppDelegate.cs', 'Spixi/Platforms/iOS/AppDelegate.cs'].join(),
    shutdown: block(ND, 'public override void shutdown()').endsWith('HomePage.InstanceOrNull()?.stop(); stop(); }') && (ND.match(/(?<![\w.?])stop\(\);/g) || []).length === 1,
    wipe: (() => { const w = block(rd('Spixi/Pages/Settings/SettingsPage.xaml.cs'), 'private void wipeEverything()'), a = w.indexOf('IxianHandler.shutdown();'), b = w.indexOf('Node.storage.deleteData();'), c = w.indexOf('Node.activityStorage.deleteData();'); return a > 0 && b > a && c > a; })(),
  });
}

/* ==== memlean L5: InvSkipBlock (MemoryFlags.InvSkipBlock, P131) — an announced block above the last accepted height and
 * above the network height is not put into Core's InventoryCache (in the cache it would stay pending, unrequested, holding its
 * endpoint, until it is marked processed — by a header with its checksum, a re-announce at or below the last accepted
 * height, or Core's processInventoryItem at or below the last height). A re-announce above the last accepted height and at
 * or below the network height is added and handed to the request path (a header request only for the last height + 1); it
 * then stays pending until its header arrives. The pure rule runs in csh (InvSkipTests.cs: the edges, the network
 * height read only above the last accepted height, and a grid equal to the old pending branch); the switch and the type
 * gate are in the caller and held here by c2 only.
 * SOURCE PIN (#1735) — LIMITS: NetworkProtocol.cs is MAUI- and Core-bound and UNCOMPILED here (only the Windows compile of
 * CI and Damir's builds compile it). c1 / c2 hold the comment-stripped TEXT with whitespace collapsed, not bindings: a
 * shadow type named MemoryFlags or InvSkipRules, a `using` alias, a `#define` or a csproj `Compile Remove` is not seen (the
 * diff review and the build hold those). c3 holds the file minus the new block by SHA-256 of the base text (BOM stripped,
 * LF) of `work/memlean` @ 97fd1459: ANY other change to NetworkProtocol.cs — a re-base or a merge too — turns c3 red, and
 * then the diff needs a look before BASE_SHA is set again (never re-hash without reading the diff). c5 can check the
 * Spixi side only: that no file under ../Ixian-Core changed is not visible to a pin (no git here); the review of the
 * batch's file list holds it. What the network does with the requests is the device's; the walk proves it.
 *   c1 place      — inside the item loop of handleInventory2 the new `if` stands directly after the endpoint-height
 *                   `switch (item.type)` and its block is directly followed by
 *                   `PendingInventoryItem? pii = InventoryCache.Instance.add(item, endpoint, false);`; InvSkipRules is
 *                   called once in the file.
 *   c2 c-off      — the `if` is `item.type == InventoryItemTypes.block && MemoryFlags.InvSkipBlock && InvSkipRules.
 *                   skipBeforeAdd(((InventoryItemBlock)item).blockNum, last_accepted_block_height,
 *                   CoreProtocolMessage.determineHighestNetworkBlockNum)` (short-circuit: with the switch OFF only the type
 *                   test and the switch read run; the network height goes in as the method, not its value, so the rule
 *                   reads it only above the last accepted height) and its body is only `continue;`; the switch is read
 *                   once in the file.
 *   c3 rest       — NetworkProtocol.cs minus the new block (the comment line, the `if`, its block, the blank line after
 *                   it) is byte for byte the base: SHA-256 = BASE_SHA.
 *   c4 harness    — csh.csproj compiles the REAL InvSkipRules.cs; it has no `using` (no MAUI type, no Core type);
 *                   InvSkipTests.cs holds ≥ 4 tests.
 *   c5 Core       — the Spixi side calls InventoryCache, never subclasses it: no class in Spixi/**.cs derives from
 *                   InventoryCache, InventoryCacheClient or PendingInventoryItem; InventoryCache.init is called once,
 *                   with `new InventoryCacheClient(tiv)`; neither Spixi.csproj nor csh.csproj names an Ixian-Core
 *                   Inventory file; the new block names no InventoryCache member.
 * DELIBERATE BREAKS (#802; each in a full copy, `node scripts/run-pins.mjs --root <copy> pins-memlean/c-invskip`; each
 * gives `RESULT pass=4 fail=1` with only its own row red):
 *   c1 the new block (comment line to the blank line after it) moved, verbatim, to just before
 *      `if (!pii.processed && pii.lastRequested == 0)` · c2 `block && MemoryFlags.InvSkipBlock` →
 *      `block & MemoryFlags.InvSkipBlock` · c3 the old branch's `if (iib.blockNum > netBlockNum)` →
 *      `if (iib.blockNum >= netBlockNum)` · c4 the InvSkipRules.cs `Compile Include` line of csh.csproj deleted ·
 *      c5 a file `Spixi/Utils/InvShadow.cs` = `namespace SPIXI; internal abstract class InvShadow : IXICore.Inventory.InventoryCache { }`
 *      added. */
import { createHash } from 'node:crypto';

const NP_F = 'Spixi/Network/NetworkProtocol.cs';
const RULE_F = 'Spixi/Utils/InvSkipRules.cs';
const TESTS_F = 'scripts/csh/InvSkipTests.cs';
const BASE_SHA = '14e53e840e0bd78a5e8bda95bf89692965566f83d1b03f6f553b7e3d720850c2';   // re-based by small1 (P177) after its diff: the look at the shape in the case pitData2 (pins-small1 g1), nothing else; before it 161486fa6a95…, re-based by syncfix (P175) after its diff: the four calls of ProofStart, each behind its switch (pins-syncfix n1, n2), nothing else; before it 198d18bd3146…
const NEW_RE = /^ {24}\/\/ A block above[^\n]*\n {24}if \(item\.type == InventoryItemTypes\.block[\s\S]*?\n {24}\}\n\n/m;

const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
const norm = (t) => t.replace(/\s+/g, ' ').trim();
const blockAt = (t, from) => {
  const o = t.indexOf('{', from);
  if (o < 0) return '';
  let d = 0;
  for (let k = o; k < t.length; k++) {
    const c = t[k];
    if (c === '"') { k++; while (k < t.length && t[k] !== '"') { if (t[k] === '\\') k++; k++; } continue; }
    if (c === '{') d++; else if (c === '}' && --d === 0) return t.slice(o, k + 1);
  }
  return '';
};
const bodyOf = (t, sig) => (t.split(sig).length - 1 !== 1 ? '' : blockAt(t, t.indexOf(sig) + sig.length));

export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, existsSync, join } = h;
  const raw = (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8').replace(/^﻿/, '') : '');
  const count = (t, s) => t.split(s).length - 1;
  const npRaw = raw(NP_F);
  const np = norm(stripCode(npRaw));

  /* c1 — the place: directly after the endpoint-height switch, directly before the add, inside the item loop */
  const hi = norm(bodyOf(stripCode(npRaw), 'static void handleInventory2(byte[] data, RemoteEndpoint endpoint)'));
  const loopAt = hi.indexOf('for (ulong i = 0; i < item_count; i++)');
  const L = loopAt < 0 ? '' : blockAt(hi, loopAt);
  const sw = L.indexOf('switch (item.type)');
  const swEnd = sw < 0 ? -1 : L.indexOf(blockAt(L, sw), sw) + blockAt(L, sw).length;
  const call = L.indexOf('InvSkipRules.skipBeforeAdd(');
  const ifAt = call < 0 ? -1 : L.lastIndexOf('if (', call);
  const ifBlock = call < 0 ? '' : blockAt(L, call);
  const afterIf = call < 0 ? '' : L.slice(L.indexOf(ifBlock, call) + ifBlock.length).trim();
  ok(L !== '' && sw >= 0 && call > 0 && L.slice(swEnd, ifAt).trim() === '' && ifBlock !== ''
    && afterIf.startsWith('PendingInventoryItem? pii = InventoryCache.Instance.add(item, endpoint, false);')
    && count(np, 'InvSkipRules.') === 1,
    'memlean c1: inside the item loop of handleInventory2 the InvSkipBlock `if` stands directly after the endpoint-height switch and directly before `InventoryCache.Instance.add(item, endpoint, false)`; InvSkipRules is called once in the file');

  /* c2 — switch OFF = the old path: the type test, then the switch read (short-circuit), then the rule; the body only `continue;` */
  const IF = 'if (item.type == InventoryItemTypes.block && MemoryFlags.InvSkipBlock && InvSkipRules.skipBeforeAdd(((InventoryItemBlock)item).blockNum, last_accepted_block_height, CoreProtocolMessage.determineHighestNetworkBlockNum)) { continue; }';
  ok(count(np, IF) === 1 && count(np, 'MemoryFlags.') === 1,
    'memlean c2 (c-off): the `if` is `item.type == block && MemoryFlags.InvSkipBlock && InvSkipRules.skipBeforeAdd(blockNum, last_accepted_block_height, CoreProtocolMessage.determineHighestNetworkBlockNum)` (short-circuit: switch OFF runs only the type test and the switch read; the network height is passed as the method) and its body is only `continue;`; the switch is read once in the file');

  /* c3 — the rest of the file is the base, byte for byte */
  const m = npRaw.match(new RegExp(NEW_RE.source, 'gm')) || [];
  const rest = npRaw.replace(NEW_RE, '');
  ok(m.length === 1 && sha(rest) === BASE_SHA,
    'memlean c3: NetworkProtocol.cs minus the new block is byte for byte the base (SHA-256 ' + BASE_SHA.slice(0, 12) + '…; a re-base needs a look at the diff before the hash is set again)' + (m.length !== 1 ? ' — new block found ' + m.length + ' times' : ''));

  /* c4 — the harness runs the real rule */
  const csproj = raw('scripts/csh/csh.csproj');
  const rule = stripCode(raw(RULE_F));
  const tests = count(raw(TESTS_F), '[TestMethod]');
  ok(csproj.includes('<Compile Include="../../Spixi/Utils/InvSkipRules.cs" />') && rule.includes('internal static bool skipBeforeAdd(ulong blockNum, ulong lastAccepted, System.Func<ulong> netBlockNum)')
    && !/^\s*using\s/m.test(rule) && tests >= 4,
    'memlean c4: csh compiles the REAL InvSkipRules.cs (no `using`: no MAUI type, no Core type); InvSkipTests.cs holds ' + tests + ' tests (≥ 4)');

  /* c5 — InventoryCache is called, never subclassed or changed (the Spixi side only) */
  const csFiles = [];
  const walk = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'bin' && e.name !== 'obj') walk(p); } else if (e.name.endsWith('.cs')) csFiles.push(p); } };
  walk('Spixi');
  const sub = /\bclass\s+\w+(?:<[^>{]*>)?\s*:[^{;]*\b(?:InventoryCache|InventoryCacheClient|PendingInventoryItem)\b/;
  const subs = csFiles.filter((f) => sub.test(stripCode(raw(f))));
  const inits = csFiles.reduce((n, f) => n + count(stripCode(raw(f)), 'InventoryCache.init('), 0);
  const projs = raw('Spixi/Spixi.csproj') + raw('scripts/csh/csh.csproj');
  const newBlock = m.length === 1 ? m[0] : '';
  ok(subs.length === 0 && inits === 1 && stripCode(raw('Spixi/Meta/Node.cs')).includes('InventoryCache.init(new InventoryCacheClient(tiv));')
    && !/Ixian-Core[\\/]+Inventory/i.test(projs) && newBlock !== '' && !newBlock.includes('InventoryCache'),
    'memlean c5: Spixi/**.cs calls InventoryCache and never subclasses it (InventoryCache.init once, with the Core client); no project compiles an Ixian-Core Inventory file; the new block names no InventoryCache member (the Ixian-Core tree itself is outside what a pin sees)' + (subs.length ? ' — ' + subs.join(', ') : ''));
}

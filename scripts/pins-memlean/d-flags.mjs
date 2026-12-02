/* ==== memlean: the three switches (MemoryFlags, the last block of Spixi/Utils/SpixiFlags.cs). The behaviour (absent = ON,
 * a stored 0 acts only in dev mode, the state line) RUNS in csh MemoryFlagsTests; this pin holds the shape around it.
 * SOURCE PIN (#1735) — LIMITS: the comment-stripped TEXT of SpixiFlags.cs with whitespace collapsed, not bindings: a shadow
 * type, an alias or a `#define` is not seen (the diff review and the build hold those). The other bytes of the file are
 * held by FLAGS_FROZEN of pins-fixb1/g-sparekeep (SHA-256 of the whole file).
 *   d1 one block   — exactly one `class MemoryFlags` in Spixi/**.cs, the last type of SpixiFlags.cs; its three keys
 *                    `flagMemCollect` / `flagCacheTrim` / `flagInvSkipBlock` are named nowhere else in Spixi/**.cs as a
 *                    string (no other switch shares a key).
 *   d2 dev line    — the block's only log is the call `MemoryFlagsLine.state(b);` inside `#if SPIXI_DEV_COEXIST … #endif`; no
 *                    `Logging.` / `P1Perf.` in the block (no new store log line); Spixi/Utils/MemoryFlagsLine.cs is wholly inside
 *                    one `#if SPIXI_DEV_COEXIST … #endif` and its one statement is `P1Perf.line(MemoryFlags.flagsBody(b))`.
 *   d3 each read   — each key is read with the default 1 and goes through `S16PassRules.effectiveFlag(dev, …)`; a throw of
 *                    the store reads dev = false (all ON).
 *   d4 harness     — csh.csproj compiles the real SpixiFlags.cs; MemoryFlagsTests.cs holds ≥ 4 tests.
 * DELIBERATE BREAKS (#802; each one edit of a full copy, `node scripts/run-pins.mjs --root <copy> pins-memlean/d-flags`,
 * only its row red; run 2026-12-02): d1 `"flagCacheTrim"` → `"flagTrimHook"` · d2 the `#if SPIXI_DEV_COEXIST` line before
 * `MemoryFlagsLine.state` deleted (with its `#endif`) · d3 `S16PassRules.effectiveFlag(dev, t)` → `(t != 0)` · d4 one `[TestMethod]` of
 * MemoryFlagsTests.cs deleted. */

const FLAGS_F = 'Spixi/Utils/SpixiFlags.cs';
const KEYS = ['flagMemCollect', 'flagCacheTrim', 'flagInvSkipBlock'];

export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, existsSync, join } = h;
  const raw = (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8').replace(/^﻿/, '') : '');
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const files = [];
  const walk = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'bin' && e.name !== 'obj') walk(p); } else if (e.name.endsWith('.cs')) files.push(p); } };
  walk('Spixi');
  const flagsRaw = raw(FLAGS_F);
  const at = flagsRaw.indexOf('public static class MemoryFlags');
  const block = at < 0 ? '' : flagsRaw.slice(at);
  const B = norm(stripCode(block));
  const classes = files.reduce((n, f) => n + (stripCode(raw(f)).match(/\bclass\s+MemoryFlags\b/g) || []).length, 0);
  const otherKeyUse = files.filter((f) => f !== FLAGS_F && KEYS.some((k) => raw(f).includes('"' + k + '"')));
  const keyCount = KEYS.map((k) => (flagsRaw.split('"' + k + '"').length - 1));
  const last = /\n {4}\}\n\}\n$/.test(block) && (block.match(/\bclass\s+\w+/g) || []).length === 1;
  ok(classes === 1 && last && keyCount.every((c) => c === 1) && otherKeyUse.length === 0,
    'memlean d1: one MemoryFlags block, the last type of SpixiFlags.cs; each of its three keys is declared once and named in no other file (' + keyCount.join('/') + (otherKeyUse.length ? ' — ' + otherKeyUse.join(', ') : '') + ')');

  const dev = [...block.matchAll(/#if SPIXI_DEV_COEXIST([\s\S]*?)#endif/g)].map((m) => m[1]);
  const outside = stripCode(block.replace(/#if SPIXI_DEV_COEXIST[\s\S]*?#endif/g, ''));
  const lineF = raw('Spixi/Utils/MemoryFlagsLine.cs');
  const lineCode = norm(stripCode(lineF));
  const fenced = /^#if SPIXI_DEV_COEXIST [\s\S]* #endif$/.test(lineCode) && (lineCode.match(/#if /g) || []).length === 1;
  ok(dev.length === 1 && norm(stripCode(dev[0])) === 'MemoryFlagsLine.state(b);' && !/P1Perf\.|Logging\.|MemoryFlagsLine/.test(outside)
    && fenced && lineCode.includes('internal static void state(int b) => P1Perf.line(MemoryFlags.flagsBody(b));') && (lineCode.match(/P1Perf|Logging/g) || []).length === 1,
  'memlean d2: the state line is dev-build only — the one MemoryFlagsLine.state(b) sits inside #if SPIXI_DEV_COEXIST; no log call in the block; MemoryFlagsLine.cs is wholly fenced and only calls P1Perf.line(MemoryFlags.flagsBody(b))');

  const reads = ['MemCollectKey', 'CacheTrimKey', 'InvSkipBlockKey'].map((k) => B.includes('Preferences.Default.Get(' + k + ', 1)'));
  const eff = ['c', 't', 's'].map((v) => B.includes('S16PassRules.effectiveFlag(dev, ' + v + ')'));
  ok(reads.every(Boolean) && eff.every(Boolean) && B.includes('int c = 1, t = 1, s = 1;') && B.includes('catch (Exception) { dev = false; }'),
    'memlean d3: each key is read with the default 1 and through S16PassRules.effectiveFlag(dev, …); a store that throws keeps all ON');

  const csproj = raw('scripts/csh/csh.csproj');
  const tests = (raw('scripts/csh/MemoryFlagsTests.cs').match(/\[TestMethod\]/g) || []).length;
  ok(csproj.includes('<Compile Include="../../Spixi/Utils/SpixiFlags.cs" />') && tests >= 4,
    'memlean d4: csh compiles the real SpixiFlags.cs and MemoryFlagsTests.cs holds ' + tests + ' tests (≥ 4)');
}

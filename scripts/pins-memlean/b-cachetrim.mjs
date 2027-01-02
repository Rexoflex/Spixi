/* ==== memlean L2 · CacheTrim (switch MemoryFlags.CacheTrim, packet P130). The pure rule runs in csh (CacheTrimTests.cs:
 * the levels, the switch, the shell keep list).
 * SOURCE PIN (#1735) — LIMITS: SharedItems.cs (Core types), SpixiContentPage.Life.cs, SingleChatPage.Trim.cs and Utils.cs
 * (MAUI-bound) are UNCOMPILED here (Android by nobody before Damir's build; Windows by CI's compile). The keys hold the
 * comment-stripped TEXT with whitespace collapsed, not bindings: a shadow type or field of the same name, an alias, a
 * `#define`, a csproj `Compile Remove` or reflection is not seen (the diff review and the build hold those). b3 reads the
 * declarations of the caches as text: that the lock a reader takes is the same object is read from the owners' source, not
 * proven at run time. b5 holds that the new code sits outside the three big files by its names only (the size step of CI,
 * R6, holds the line count). What Android frees after a trim, and whether a refill is felt, is the walk's.
 *   b1 the cap       — SharedItems.remember stores `items.Select(x => x.withoutThumb()).ToList()` (assigned to `items` before
 *                      the one `lock (cacheLock) { lastScan[key] = items; }`); withoutThumb = MemberwiseClone with `thumb` null
 *                      and nothing else; withoutThumb has no other caller; scan's own write is unchanged; `lastScan` is named
 *                      only in SharedItems.cs, 4 times, and never cleared, removed from or capped.
 *   b-off OFF = old  — the copy statement sits inside `if (MemoryFlags.CacheTrim) { … }`, and remember with that block cut
 *                      is the base body word for word (the store of `items` itself).
 *   b2 trim gate     — SpixiContentPage.cacheTrim (inside `#if ANDROID`) starts with
 *                      `if (!CacheTrimRules.drops(MemoryFlags.CacheTrim, level)) return 0;` — nothing runs before it.
 *   b3 each drop under its owner — SharedItems.dropThumbs = `lock (thumbLock) { thumbCache.Clear(); }`; SingleChatPage.dropThumbs
 *                      = the two LRUs' `clear()` and `chatThumbCache.Clear(); chatThumbOrder.Clear();` inside ONE
 *                      `lock (chatThumbLock)`; Utils.dropImageUris = `imageUriCache.Clear()`; the html drop is TryRemove over
 *                      `localizedHtmlCache.Keys`; the two maps are ConcurrentDictionary, the two LRUs ChatMediaLru (whose
 *                      clear() takes its own lock); each drop in its own `try { …; ran++; } catch (Exception) { }`.
 *   b4 html keep list — the removal loop asks `CacheTrimRules.keepShell(key)` for the key it removes.
 *   b5 no store log  — no `Logging.` / `P1Perf.` in the new members outside `#if SPIXI_DEV_COEXIST … #endif`; the one dev line is
 *                      `P1Perf.line("cachetrim level=" + level + " drops=" + ran)`; SpixiContentPage.cs, SingleChatPage.xaml.cs
 *                      and ContactDetails.xaml.cs name none of the new members.
 *   b6 harness       — csh.csproj compiles the REAL CacheTrimRules.cs; the file names no MAUI or Core namespace; CacheTrimTests.cs
 *                      holds ≥ 6 tests.
 * DELIBERATE BREAKS (#802; each in a full copy, `node scripts/run-pins.mjs --root <copy> pins-memlean/b-cachetrim`; each gives
 * `RESULT pass=6 fail=1` with only its own row red):
 *   b1 withoutThumb `copy.thumb = null;` → `copy.thumb = thumb;` · b-off remember `if (MemoryFlags.CacheTrim)` →
 *   `if (!MemoryFlags.CacheTrim)` · b2 cacheTrim `if (!CacheTrimRules.drops(` → `if (CacheTrimRules.drops(`, and (r1 O2-3) the `#if ANDROID` fence's `#endif`
 *   moved to right after lifeTrim (cacheTrim outside the fence) · b3
 *   SingleChatPage.Trim.cs `lock (chatThumbLock)` → `lock (new object())` · b4 cacheTrim `keepShell(key)` → `keepShell(null)` ·
 *   b5 cacheTrim's `#if SPIXI_DEV_COEXIST` → `#if ANDROID` · b6 the CacheTrimRules.cs `Compile Include` line deleted. */

const SI_F = 'Spixi/Utils/SharedItems.cs';
const LIFE_F = 'Spixi/Utils/SpixiContentPage.Life.cs';
const TRIM_F = 'Spixi/Pages/Chat/SingleChatPage.Trim.cs';
const UT_F = 'Spixi/Utils/Utils.cs';
const SCP_F = 'Spixi/Utils/SpixiContentPage.cs';
const CHAT_F = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs';
const MO_F = 'Spixi/Pages/Chat/SingleChatPage.MediaOrigin.cs';
const CD_F = 'Spixi/Pages/Contacts/ContactDetails.xaml.cs';
const LRU_F = 'Spixi/Utils/ChatMediaStoreRules.cs';
const RULES_F = 'Spixi/Utils/CacheTrimRules.cs';

/* remember's body before this switch (the store of `items` itself) — pins-fixb3/b-delete-history k6 holds the same text */
const REMEMBER_BASE = '{ try { if (friend == null || friend.walletAddress == null || items == null) { return; } string key = friend.walletAddress.ToString(); lock (cacheLock) { lastScan[key] = items; } } catch (Exception) { } }';
const GATE = 'if (MemoryFlags.CacheTrim) { items = items.Select(x => x.withoutThumb()).ToList(); }';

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
  const rd = (f) => stripCode(raw(f));
  const count = (t, s) => t.split(s).length - 1;
  const csFiles = [];
  const walk = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'bin' && e.name !== 'obj') walk(p); } else if (e.name.endsWith('.cs')) csFiles.push(p); } };
  walk('Spixi');
  const all = csFiles.map((f) => [f, rd(f)]);
  const filesWith = (re) => all.filter(([, t]) => re.test(t)).map(([f]) => f);
  const F = (o) => { const bad = Object.keys(o).filter((k) => !o[k]); return bad.length ? ' — failing: ' + bad.join(', ') : ''; };

  const SI = rd(SI_F), LIFE = rd(LIFE_F), TRIM = rd(TRIM_F), UT = rd(UT_F);
  const REM = norm(bodyOf(SI, 'public static void remember(Friend friend, List<SharedItem> items)'));
  const WT = norm(bodyOf(SI, 'internal SharedItem withoutThumb()'));
  const CT = bodyOf(LIFE, 'internal static int cacheTrim(int level)');
  const CTN = norm(CT);

  /* b1 — the cap: the thumb-less copy, lastScan never dropped */
  const b1 = {
    copyBeforeLock: /\{ items = items\.Select\(x => x\.withoutThumb\(\)\)\.ToList\(\); \} lock \(cacheLock\) \{ lastScan\[key\] = items; \}/.test(REM)
      && count(REM, 'withoutThumb()') === 1 && count(REM, 'lastScan') === 1,
    withoutThumbOnlyThumb: WT === '{ SharedItem copy = (SharedItem)MemberwiseClone(); copy.thumb = null; return copy; }',
    oneCaller: filesWith(/\bwithoutThumb\b/).join() === SI_F && count(SI, 'withoutThumb(') === 2,
    scanWriteUnchanged: /if \(remember\)\s*\{\s*lock \(cacheLock\)\s*\{\s*lastScan\[friend\.walletAddress\.ToString\(\)\] = items;\s*\}\s*\}/.test(SI),
    lastScanKept: filesWith(/\blastScan\b/).join() === SI_F && count(SI, 'lastScan') === 5   /* re-based (revfix12, P172): + SharedItems.clear(), the wipe of every chat, the only one that empties it */
      && norm(bodyOf(SI, 'internal static void clear()')) === '{ lock (cacheLock) { lastScan.Clear(); } dropThumbs(); }' && count(SI, 'lastScan.Clear()') === 1
      && !/lastScan\s*\.\s*(Remove|TryRemove)\s*\(|lastScan\s*=[^=]|lastScan\s*\.\s*Count\b/.test(SI.replace('lastScan = new Dictionary<string, List<SharedItem>>();', '')),
  };
  ok(Object.values(b1).every(Boolean),
    'memlean b1: SharedItems.remember stores a copy of each item without its thumbnail (withoutThumb = MemberwiseClone + thumb null, called only there), assigned before the one locked write; scan\'s own write is unchanged; lastScan is never removed from or capped, and cleared only by SharedItems.clear() (every chat is gone)' + F(b1));

  /* b-off — switch OFF = the old store */
  const bOff = {
    gate: REM.includes(GATE) && count(REM, 'MemoryFlags.CacheTrim') === 1 && count(SI, 'MemoryFlags.') === 1,
    rest: REM.replace(GATE + ' ', '') === REMEMBER_BASE,
  };
  ok(Object.values(bOff).every(Boolean),
    'memlean b-off: the copy runs only inside `if (MemoryFlags.CacheTrim) { … }`; remember without that block is the base body (OFF stores the list itself)' + F(bOff));

  /* b2 — the trim gate first */
  const andAt = LIFE.indexOf('#if ANDROID'), sigAt = LIFE.indexOf('internal static int cacheTrim(int level)');
  ok(CT !== '' && CTN.startsWith('{ if (!CacheTrimRules.drops(MemoryFlags.CacheTrim, level)) return 0; int ran = 0;')
    && andAt >= 0 && sigAt > andAt && LIFE.lastIndexOf('#endif') > LIFE.indexOf(CT, sigAt) + CT.length && count(LIFE, 'MemoryFlags.') === 1
    && CTN.endsWith('return ran; }') && count(CTN, 'ran++;') === 4,
    'memlean b2: SpixiContentPage.cacheTrim (Android only) returns 0 first when CacheTrimRules.drops(MemoryFlags.CacheTrim, level) is false — switch OFF or below BACKGROUND, nothing is dropped; else it counts the four drops');

  /* b3 — each drop under its owner's lock, or on a concurrent type */
  const SCPM = rd(SCP_F), CHAT = rd(CHAT_F), MO = rd(MO_F), LRU = rd(LRU_F);
  const lruAt = LRU.indexOf('public sealed class ChatMediaLru<');
  const lruClear = lruAt < 0 ? '' : norm(blockAt(LRU, LRU.indexOf('public void clear()', lruAt) + 'public void clear()'.length));
  const b3 = {
    shared: norm(bodyOf(SI, 'internal static void dropThumbs()')) === '{ lock (thumbLock) { thumbDrops++; thumbCache.Clear(); } }'   /* re-based (revfix12, P172): a decode that began before the drop puts nothing back */
      && count(SI, 'thumbCache.Clear()') === 2 && /lock \(thumbLock\)\s*\{\s*if \(drops != thumbDrops\)\s*\{\s*return uri;\s*\}\s*if \(thumbCache\.Count >= ThumbCacheMax\)\s*\{\s*thumbCache\.Clear\(\);/.test(SI),
    chat: norm(bodyOf(TRIM, 'internal static void dropThumbs()')) === '{ chatThumbLru.clear(); mediaThumbOld.clear(); lock (chatThumbLock) { chatThumbCache.Clear(); chatThumbOrder.Clear(); } }'
      && norm(TRIM).startsWith('namespace SPIXI; public partial class SingleChatPage {'),
    lrus: CHAT.includes('private static readonly ChatMediaLru<string, byte[]> chatThumbLru') && MO.includes('private static readonly ChatMediaLru<string, byte[]?> mediaThumbOld')
      && /^\{ lock \(order\) \{ map\.Clear\(\); order\.Clear\(\); \}/.test(lruClear),
    chatLockOwner: CHAT.includes('private static readonly object chatThumbLock = new object();')
      && (CHAT.match(/lock \(chatThumbLock\)/g) || []).length >= 2 && !/chatThumb(Cache|Order)\s*=[^=]/.test(CHAT.replace(/private static readonly [^;]*chatThumb(Cache|Order) = new [^;]*;/g, '')),
    avatars: UT.includes('internal static void dropImageUris() => imageUriCache.Clear();')
      && UT.includes('private static readonly ConcurrentDictionary<string, (DateTime mtime, long length, string uri, long at)> imageUriCache'),
    html: CTN.includes('foreach (string key in localizedHtmlCache.Keys) {') && CTN.includes('localizedHtmlCache.TryRemove(key, out _);')
      && count(LIFE, 'localizedHtmlCache') === 2
      && SCPM.includes('private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, (int version, string html)> localizedHtmlCache'),
    eachOwnTry: ['SharedItems.dropThumbs();', 'SingleChatPage.dropThumbs();', 'Utils.dropImageUris();'].every((s) => CTN.includes('try { ' + s + ' ran++; } catch (Exception) { }'))
      && CTN.includes('localizedHtmlCache.TryRemove(key, out _); } ran++; } catch (Exception) { }'),
  };
  ok(Object.values(b3).every(Boolean),
    'memlean b3: each drop runs under its owner\'s lock or on a concurrent type — thumbCache inside lock (thumbLock), chatThumbCache + chatThumbOrder inside one lock (chatThumbLock), the two ChatMediaLru through clear() (its own lock), localizedHtmlCache / imageUriCache through their ConcurrentDictionary methods; each drop in its own try' + F(b3));

  /* b4 — the html keep list */
  ok(CTN.includes('{ if (!CacheTrimRules.keepShell(key)) localizedHtmlCache.TryRemove(key, out _); }'),
    'memlean b4: the localized-document drop removes a key only when CacheTrimRules.keepShell(key) is false (chat.html and index.html stay)');

  /* b5 — no store log; nothing added to the big files */
  const devOf = (t) => [...t.matchAll(/#if SPIXI_DEV_COEXIST([\s\S]*?)#endif/g)].map((m) => m[1]).join('\n');
  const outOf = (t) => t.replace(/#if SPIXI_DEV_COEXIST[\s\S]*?#endif/g, '');
  const logs = /\bLogging\.|\bP1Perf\./;
  const newMembers = [REM, WT, norm(bodyOf(SI, 'internal static void dropThumbs()')), TRIM, 'internal static void dropImageUris() => imageUriCache.Clear();'];
  const b5 = {
    devLine: norm(devOf(CT)) === 'P1Perf.line("cachetrim level=" + level + " drops=" + ran);' && !logs.test(outOf(CT)),
    others: newMembers.every((t) => !logs.test(t)),
    bigFiles: [SCP_F, CHAT_F, CD_F].every((f) => !/\b(cacheTrim|dropThumbs|dropImageUris|withoutThumb|CacheTrimRules)\b|MemoryFlags\.CacheTrim/.test(rd(f))),
  };
  ok(Object.values(b5).every(Boolean),
    'memlean b5: no store log — the one line of the new code is the dev-build `[P1] cachetrim level=<n> drops=<n>` inside #if SPIXI_DEV_COEXIST; SpixiContentPage.cs, SingleChatPage.xaml.cs and ContactDetails.xaml.cs name none of the new members' + F(b5));

  /* b6 — the harness runs the real rule */
  const csproj = raw('scripts/csh/csh.csproj');
  const tests = count(raw('scripts/csh/CacheTrimTests.cs'), '[TestMethod]');
  const rules = rd(RULES_F);
  ok(csproj.includes('<Compile Include="../../Spixi/Utils/CacheTrimRules.cs" />') && rules.includes('internal static class CacheTrimRules')
    && !/\busing\s+(Microsoft\.Maui|IXICore|Spixi\b)/.test(rules) && tests >= 6,
    'memlean b6: csh compiles the REAL CacheTrimRules.cs (no MAUI / Core namespace); CacheTrimTests.cs holds ' + tests + ' tests (≥ 6)');
}

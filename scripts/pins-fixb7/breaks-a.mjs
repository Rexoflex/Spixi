/* The media store's second look (DECISIONS 2242 I-1 … I-3) — the deliberate-break runner (#802). BY HAND, not a pin and not
 * part of the smoke:
 *   node scripts/pins-fixb7/breaks-a.mjs [<break id> …]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and
 * `../Ixian-Core` linked beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in
 * Spixi/Utils/ChatMediaStoreRules.cs (`find` must stand exactly once) that takes one second look away, the run, and the file is
 * put back.
 *   kind 'csh' — `node scripts/run-csh.mjs` in the copy; PASS = the red tests are exactly `red` (StoreRecheckTests.<name>) and
 *                no other test is red (ChatMediaStoreTests stays green: the break is invisible to it).
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. readInto's after-open check
 * (a handle that cannot seek) has no break: only a race between the length look and the open reaches it. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const STORE = 'Spixi/Utils/ChatMediaStoreRules.cs';
const I16 = '                ', I20 = '                    ', I28 = '                            ', I48 = '                                                ';
const LOOK = '   // a fresh look: a folder that became a link after its listing is not deleted through';

const BREAKS = [
  /* ── I-1 put ── */
  { id: 'w1', kind: 'csh', file: STORE, why: 'put: no second look before the temp write (after the count and the prune)',
    find: I20 + 'if (linked(p.chatDir)) { s.fileCount = -1; return false; }   // a fresh look after the count', replace: I20 + 'if (false) { s.fileCount = -1; return false; }   // a fresh look after the count',
    /* the prune test's account folder becomes a link before the put's write too: the write goes through it */
    red: ['prune_anAccountFolderThatBecomesALinkBeforeTheEmptyFolderPass_removesNothingThroughIt', 'put_aChatFolderThatBecomesALinkWhileTheCountLists_getsNoWrite', 'put_anAccountFolderThatBecomesALinkWhileTheCountLists_getsNoWrite'] },
  { id: 'w1c', kind: 'csh', file: STORE, why: 'put: the refused write keeps the count (files behind the link stay in it)',
    find: '{ s.fileCount = -1; return false; }   // a fresh look after the count', replace: '{ return false; }   // a fresh look after the count',
    red: ['put_aChatFolderThatBecomesALinkWhileTheCountLists_getsNoWrite'] },
  { id: 'w2', kind: 'csh', file: STORE, why: 'put: no second look before the move',
    find: I20 + 'if (linked(p.chatDir)) { s.fileCount = -1; return false; }   // and again before the move', replace: I20 + 'if (false) { s.fileCount = -1; return false; }   // and again before the move',
    red: ['put_aFolderThatBecomesALinkAfterTheTempWrite_isNotMovedThrough'] },
  { id: 'w2c', kind: 'csh', file: STORE, why: 'put: the refused move keeps the count',
    find: '{ s.fileCount = -1; return false; }   // and again before the move', replace: '{ return false; }   // and again before the move',
    red: ['put_aFolderThatBecomesALinkAfterTheTempWrite_isNotMovedThrough'] },
  { id: 'w3', kind: 'csh', file: STORE, why: 'put: a failed put removes its temp without a look',
    find: 'try { if (!linked(Path.GetDirectoryName(temp)!)) File.Delete(temp); }', replace: 'try { File.Delete(temp); }',
    red: ['put_aFailedMoveInAFolderThatBecameALink_leavesItsTemp'] },
  { id: 'd1', kind: 'csh', file: STORE, why: 'prune: deletes the oldest files without a second look at their folder',
    find: 'if (linked(kept[i].f.DirectoryName!)) { whole = false; break; }', replace: '',
    red: ['prune_aChatFolderThatBecomesALinkAfterItsListing_deletesNothingThroughIt'] },
  { id: 'd1c', kind: 'csh', file: STORE, why: 'prune: a skipped folder leaves the count as it is (the files behind the link stay counted)',
    find: 'if (linked(kept[i].f.DirectoryName!)) { whole = false; break; }', replace: 'if (linked(kept[i].f.DirectoryName!)) { break; }',
    red: ['prune_aChatFolderThatBecomesALinkAfterItsListing_deletesNothingThroughIt'] },
  { id: 'd1k', kind: 'csh', file: STORE, why: 'prune: goes on past the folder behind the link (younger real files go in place of those behind it)',
    find: 'if (linked(kept[i].f.DirectoryName!)) { whole = false; break; }', replace: 'if (linked(kept[i].f.DirectoryName!)) { whole = false; continue; }',
    red: ['prune_aChatFolderThatBecomesALinkAfterItsListing_deletesNothingThroughIt'] },
  { id: 'd2', kind: 'csh', file: STORE, why: 'count: deletes an old stray without a second look at its folder',
    find: 'if (linked(f.DirectoryName!)) { whole = false; }', replace: 'if (false) { whole = false; }',
    red: ['count_aStrayInAChatFolderThatBecomesALinkAfterItsListing_isNotDeletedThroughIt'] },
  { id: 'd2c', kind: 'csh', file: STORE, why: 'count: a skipped stray leaves the count whole',
    find: 'if (linked(f.DirectoryName!)) { whole = false; }', replace: 'if (linked(f.DirectoryName!)) { }',
    red: ['count_aStrayInAChatFolderThatBecomesALinkAfterItsListing_isNotDeletedThroughIt'] },
  { id: 'd3', kind: 'csh', file: STORE, why: 'prune: removes empty chat folders without a look after the account listing',
    find: 'if (linkDir(root) || linkDir(accountDir)) break;   // a fresh look: the account folder (or the root) became a link after its listing: no empty chat folder',
    replace: '// no empty chat folder',
    red: ['prune_anAccountFolderThatBecomesALinkBeforeTheEmptyFolderPass_removesNothingThroughIt'] },
  /* ── I-2 the walkers off the lock ── */
  { id: 's1', kind: 'csh', file: STORE, why: 'the source scan deletes without a second look at the folder',
    find: I28 + 'if (linked(f.DirectoryName!)) continue;' + LOOK + '\n', replace: '',
    red: ['scan_aChatFolderThatBecomesALinkAfterItsListing_deletesNothingThroughIt'] },
  { id: 'k1', kind: 'csh', file: STORE, why: 'wipeKind deletes without a second look',
    find: I48 + 'if (linkUp(c.FullName, full)) break;', replace: I48 + ';',
    red: ['wipeKind_aChatFolderThatBecomesALinkAfterItsListing_deletesNothingThroughIt', 'wipeKind_anAccountFolderThatBecomesALinkAfterAChatListing_deletesNothingThroughIt'] },
  { id: 'k2', kind: 'csh', file: STORE, why: 'wipeKind looks at the chat folder only (not the account folder or the root)',
    find: 'if (linkUp(c.FullName, full)) break;', replace: 'if (linkDir(c.FullName)) break;',
    red: ['wipeKind_anAccountFolderThatBecomesALinkAfterAChatListing_deletesNothingThroughIt'] },
  { id: 't1', kind: 'csh', file: STORE, why: 'the tree delete deletes its entries without a second look',
    find: I20 + 'if (linkUp(dir, root)) return;   // a fresh look: this folder', replace: I20 + ';   // a fresh look: this folder',
    red: ['treeDelete_aTrashFolderThatBecomesALinkAfterItsListing_deletesNothingThroughIt', 'treeDelete_aTrashFolderThatBecomesALinkWhileItsSubfolderIsListed_deletesNothingThroughIt'] },
  { id: 't2', kind: 'csh', file: STORE, why: 'the tree delete looks at its own folder only (not the folders above it)',
    find: 'if (linkUp(dir, root)) return;   // a fresh look: this folder', replace: 'if (linkDir(dir)) return;   // a fresh look: this folder',
    red: ['treeDelete_aTrashFolderThatBecomesALinkWhileItsSubfolderIsListed_deletesNothingThroughIt'] },
  { id: 't3', kind: 'csh', file: STORE, why: 'the tree delete removes its own folder without a last look',
    find: I16 + 'if (linkUp(dir, root)) return;   // and again before the folder itself goes\n', replace: '',
    red: ['treeDelete_anEmptyFolderInATrashThatBecomesALink_isNotRemovedThroughIt'] },
  { id: 't4', kind: 'csh', file: STORE, why: 'the look goes on above the root (a link above it stops every tree delete and wipeKind)',
    find: 'd != null && d.Length >= root.Length;', replace: 'd != null && d.Length > 1;',
    red: ['deletes_underARootReachedThroughALinkAboveIt_stillWork'] },
  /* ── the sweeps and the wipe ── */
  { id: 'x1', kind: 'csh', file: STORE, why: 'the wipe deletes and renames without a look after the root listing',
    find: 'if (linkDir(full)) break;   // a fresh look: the root became a link after its listing: nothing in it', replace: '// nothing in it',
    red: ['wipe_aRootThatBecomesALinkAfterItsListing_deletesNothingThroughIt'] },
  { id: 'x2', kind: 'csh', file: STORE, why: 'the sweep of others renames without a look after the root listing',
    find: 'if (linkDir(root)) break;   // a fresh look: the root became a link after its listing: no other folder', replace: '// no other folder',
    red: ['sweepOthers_aRootThatBecomesALinkAfterItsListing_movesNothingThroughIt'] },
  { id: 'x3', kind: 'csh', file: STORE, why: 'the chat sweep renames without a look after the account listing',
    find: 'if (linkDir(root) || linkDir(accountDir)) break;   // a fresh look: the account folder (or the root) became a link after its listing: no chat folder', replace: '// no chat folder',
    red: ['sweepChats_anAccountFolderThatBecomesALinkAfterItsListing_movesNothingThroughIt'] },
  /* ── I-3 a FIFO under a store name ── */
  { id: 'f1', kind: 'csh', file: STORE, why: 'readInto opens a file without the length look (a FIFO\'s open waits for a writer)',
    find: 'if (new FileInfo(path).Length < HeaderLength) return into ?? Array.Empty<byte>();', replace: '',
    red: ['countPruneScan_withAFifoUnderAStoreName_doNotWait', 'get_aFifoUnderAStoreName_isAMissThatDoesNotWait'] },
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks-a: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + BREAKS.map((b) => b.id).join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'fixb7-break-'));
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const copy = join(top, 'spixi');
mkdirSync(copy);
{
  const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
  if (list.status !== 0) { console.error('git ls-files failed: ' + list.stderr); process.exit(2); }
  for (const rel of list.stdout.toString('utf8').split('\0').filter(Boolean)) {
    if (rel === 'node_modules' || rel.startsWith('node_modules/')) continue;
    const src = join(tree, rel);
    if (!existsSync(src)) continue;
    mkdirSync(dirname(join(copy, rel)), { recursive: true });
    copyFileSync(src, join(copy, rel));
  }
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
}
const run = (args) => spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* → the red test names of StoreRecheckTests, sorted, and every other red line */
function runCsh() {
  const r = run(['scripts/run-csh.mjs']);
  const out = String(r.stdout || '') + String(r.stderr || '');
  const m = /CSH pass=(\d+) fail=(\d+)/.exec(out);
  if (!m) throw new Error('the harness did not run: ' + out.slice(-800));
  const lines = [...out.matchAll(/^ {2}✗ (.*)$/gmu)].map((x) => x[1]);
  const mine = lines.map((l) => (/^StoreRecheckTests\.(\w+)/.exec(l) || [])[1]).filter(Boolean).sort();
  return { mine, others: lines.filter((l) => !/^StoreRecheckTests\./.test(l)), pass: Number(m[1]), fail: Number(m[2]) };
}

let controlOk = true;
{
  let note;
  try { const c = runCsh(); note = 'csh: pass=' + c.pass + ' fail=' + c.fail; if (c.fail) controlOk = false; }
  catch (e) { controlOk = false; note = 'ERROR ' + e.message; }
  console.log((controlOk ? 'CONTROL: ' : 'CONTROL FAILED: ') + note);
}

let good = 0;
for (const b of selected) {
  const file = join(copy, b.file);
  const text = readFileSync(file, 'utf8');
  let verdict, pass = false;
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file + ' (must be exactly once)');
    writeFileSync(file, text.split(b.find).join(b.replace));
    const got = runCsh();
    pass = same(got.mine, b.red.slice().sort()) && got.others.length === 0;
    verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(b.red.slice().sort())) + ' — red ' + JSON.stringify(got.mine) + (got.others.length ? ' · OTHER RED ' + JSON.stringify(got.others.slice(0, 5)) : '');
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally { writeFileSync(file, text); }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);

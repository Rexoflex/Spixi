/* clean1 — the deliberate-break runner (#802) of pins-clean1/a-chain and of the pins whose spans moved with the work. BY HAND, not a pin and not part of the smoke:  node scripts/pins-clean1/breaks.mjs
 * A temp root with a copy of Spixi/ and links to the rest (scripts/ too: so no second run of run-pins at the same time). A CONTROL first (green). Then per break ONE replacement (`find` stands exactly once), the run; the red
 * keys are exactly `red`. LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), F = 'Spixi/Pages/Contacts/ContactDetails.xaml.cs';
const BREAKS = [
  { why: 'a kick with no question: the branch calls the work behind the confirm', find: 'askKick(current_url.Substring("ixian:kick:".Length));', replace: 'kickNow(current_url.Substring("ixian:kick:".Length));', red: ['askKick:branch', 'askKick:calls'] },
  { why: 'the delete of a file does nothing: an empty branch', find: '                deleteSharedItemLocal(current_url.Substring("ixian:sharedDeleteLocal:".Length));\n', replace: '', red: ['deleteSharedItemLocal:branch', 'deleteSharedItemLocal:calls'] },
  { why: 'the history goes with no question', find: '                askRemoveHistory();\n', replace: '                onRemoveHistory();\n', red: ['askRemoveHistory:branch', 'askRemoveHistory:calls'] },
  { why: 'a ban is cut by the length of another word', find: 'askBan(current_url.Substring("ixian:ban:".Length));', replace: 'askBan(current_url.Substring("ixian:kick:".Length));', red: ['askBan:branch'] },
  { why: 'two words go to one method', find: '                openSharedItem(current_url.Substring("ixian:sharedOpen:".Length));', replace: '                viewSharedItem(current_url.Substring("ixian:sharedOpen:".Length));', red: ['openSharedItem:branch', 'openSharedItem:calls', 'viewSharedItem:calls'] },
  { why: 'a second statement in a branch', find: '                askLeave();\n', replace: '                askLeave();\n                leaveRoomNow();\n', red: ['askLeave:branch'] },
  { why: 'a method is called through this. from a second place', find: '                pushSharedGroups();\n', replace: '                pushSharedGroups(); this.askKick("x");\n', red: ['askKick:calls', 'pushSharedGroups:branch'] },
  { why: 'a method is called from a second place', find: '                placeCall();\n', replace: '                placeCall();\n            }\n            else if (current_url.Equals("ixian:call2", StringComparison.Ordinal))\n            {\n                placeCall();\n', red: ['placeCall:calls'] },
];
/* The pins of the work that moved into methods (their spans are the methods now): one change in each method, the named module must be red in a row
 * with the given word. */
const MOVED = [
  { mod: 'pins-safety/c-confirm', word: 'S-5', why: 'askKick kicks with no question', find: 'confirmMember(SafetyRules.ConfirmVerb.Kick, kickArg, () => kickNow(kickArg));', replace: 'kickNow(kickArg);' },
  { mod: 'pins-safety/c-confirm', word: 'S-5', why: 'askRemoveContact removes with no question', find: 'confirmThen(SafetyRules.ConfirmVerb.RemoveContact, "removeContactResult", () => removeContactNow(leaveArg), alsoLeaveGroups: alsoLeave);', replace: 'removeContactNow(leaveArg);' },
  { mod: 'pins-fixb3/b-delete-history', word: 'fixb3', why: 'askRemoveHistory deletes with no question', find: 'confirmThen(SafetyRules.ConfirmVerb.RemoveHistory, "removeHistoryResult", onRemoveHistory);', replace: 'onRemoveHistory();' },
  { mod: 'pins-fixb3/b-delete-history', word: 'k8', why: 'the viewer push goes to another page', find: '                ContactDetails page = this;\n                viewerLatest = token;', replace: '                ContactDetails page = Utils.getChatPage(friend) as object as ContactDetails ?? this;\n                viewerLatest = token;' },
  { mod: 'pins-s5/viewer', word: 'V-3', why: 'viewSharedItem takes a token of any form', find: 'if (!ViewerRules.isItemToken(token))', replace: 'if (token == null)' },
  { mod: 'pins-s5/viewer', word: 'V-3', why: 'the branch gives the method the whole address', find: 'viewSharedItem(current_url.Substring("ixian:sharedView:".Length));', replace: 'viewSharedItem(current_url);' },
  { mod: 'pins-s6/cs', word: '#1176', why: 'openSharedItem closes the page itself', find: '            else\n            {\n                showInChat(item);\n            }\n        }\n\n        // The 1:1 strip', replace: '            else\n            {\n                popPageAsync();\n            }\n        }\n\n        // The 1:1 strip' },
  { mod: 'pins-s6/rows', word: '#1190', why: 'deleteSharedItemLocal does not tell the open chat', find: 'Utils.getChatPage(scanned)?.refreshFileRow(item.message, item.channel);', replace: '' },
  { mod: 'pins-photo1a/b-store', word: 'photo1a', why: 'deleteSharedItemLocal keeps what was stored from the file', find: 'if (deleted) { ChatMediaStore.deleteSource(item.path); }', replace: '' },
  { mod: 'pins-s14/a2-container-ride', word: '#1283', why: 'openSharedGroupChat never rides the swap', find: '                        && SpixiContentPage.rideNextChatSwap(this, "chat:" + targetFriend.walletAddress.ToString());', replace: '                        && false;' },
];
const top = mkdtempSync(join(tmpdir(), 'clean1-breaks-'));
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
mkdirSync(dirname(join(top, F)), { recursive: true });
symlinkSync(join(tree, 'scripts'), join(top, 'scripts'), 'dir');   // run-pins reads its helpers and the pin through the root that it is given
const raw = readFileSync(join(tree, F), 'utf8').replace(/\r\n/g, '\n');
const run = (text) => { writeFileSync(join(top, F), text);
  const r = spawnSync('node', [join(tree, 'scripts', 'run-pins.mjs'), '--root', top, 'pins-clean1/a-chain'], { encoding: 'utf8' }), out = (r.stdout || '') + (r.stderr || '');
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return ['ERROR ' + out.slice(-300)];
  const m = /✗.*★ clean1 c1 .*failing: (\[.*\])\s*$/m.exec(out); return m ? JSON.parse(m[1]).sort() : []; };
let bad = 0;
const c = run(raw);
if (c.length) { console.log('CONTROL RED ' + JSON.stringify(c)); process.exit(1); }
console.log('control green');
for (const b of BREAKS) {
  if (raw.split(b.find).length !== 2) { console.log('✗ find stands ' + (raw.split(b.find).length - 1) + ' times: ' + b.why); bad++; continue; }
  const r = run(raw.replace(b.find, () => b.replace)), good = JSON.stringify(r) === JSON.stringify([...b.red].sort());
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.why + ' → ' + JSON.stringify(r));
}
const runMod = (text, mod) => { writeFileSync(join(top, F), text);
  const r = spawnSync('node', [join(tree, 'scripts', 'run-pins.mjs'), '--root', top, mod], { encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } }), out = (r.stdout || '') + (r.stderr || '');
  return /RESULT pass=\d+ fail=\d+/.test(out) ? out.split('\n').filter((l) => /^\s*✗/.test(l)) : ['ERROR ' + out.slice(-300)]; };
// the modules read other files of the tree too (some walk the folders): the temp root gets a copy of Spixi/ and a link to each other top entry
cpSync(join(tree, 'Spixi'), join(top, 'Spixi'), { recursive: true, filter: (p) => !/[\\/](bin|obj)([\\/]|$)/.test(p) });
for (const d of readdirSync(tree)) { if (!['scripts', 'Spixi', '.git'].includes(d)) symlinkSync(join(tree, d), join(top, d)); }
for (const m of [...new Set(MOVED.map((x) => x.mod))]) { const c0 = runMod(raw, m); if (c0.length) { console.log('CONTROL RED ' + m + ' ' + c0[0].slice(0, 200)); process.exit(1); } }
for (const b of MOVED) {
  if (raw.split(b.find).length !== 2) { console.log('✗ find stands ' + (raw.split(b.find).length - 1) + ' times: ' + b.why); bad++; continue; }
  const red = runMod(raw.replace(b.find, () => b.replace), b.mod), good = red.length > 0 && red.every((l) => !l.startsWith('ERROR')) && red.some((l) => l.includes(b.word));
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.mod + ': ' + b.why + ' → ' + red.length + ' red' + (red.length ? ' (' + red[0].trim().slice(0, 70) + '…)' : ''));
}
console.log('breaks: ' + (BREAKS.length + MOVED.length - bad) + ' of ' + (BREAKS.length + MOVED.length) + ' as planned');
process.exit(bad ? 1 : 0);

/* The deliberate breaks of the pins of revfix4. BY HAND, not a pin, not in the smoke:  node scripts/pins-revfix4/breaks.mjs [<break id> …]
 * The runner is the one of pins-ag1/breaks-b.mjs: one temp copy of the tree, a CONTROL first (0 red), then per break ONE replacement
 * (`find` stands exactly once), the bundle and the shells built, the pin, the file put back. PASS = the red rows are exactly `red`. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHAT = 'src/shells/chat.html', FMT = 'src/components/msg-format.js', HOME = 'src/shells/home.html', SET = 'src/shells/settings.html', NODE = 'Spixi/Meta/Node.cs', PAGE = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', NET = 'Spixi/Network/StreamProcessor.cs';
const b = (pin) => (id, file, find, to, ...red) => ({ id, pin, file, find, to, red });
const a = b('a-chat'), s = b('b-send'), f = b('c-format'), d = b('d-pages');
const BREAKS = [
  a('notice-by-words', CHAT, 'if (String(id) === CONNECTED_ID) for (const parts', 'for (const parts', 'N1'),
  a('notice-newer-words-only', CHAT, "    tplParts(slCarrier('sl-request-accepted', '{0} has accepted your contact request.')),\n", '', 'N1'),
  a('update-makes-a-row', CHAT, "if (!existing && !(agentChat.on && edited === '1')) {", 'if (false) {', 'U1'),
  a('update-makes-a-row-in-agent-chats', CHAT, "!(agentChat.on && edited === '1')", '!agentChat.on', 'U1'),
  a('empty-start-lost', CHAT, "if (!existing && !(agentChat.on && edited === '1')) {", 'if (!existing) {', 'U2'),
  a('empty-start-on-my-side', CHAT, "const dir = existing ? undefined : 'received';", "const dir = existing ? undefined : (asBool(sent) ? 'sent' : 'received');", 'U2'),
  a('pay-no-way', CHAT, "const isMine = (r) => (r.direction === 'sent') !== isRequestRec(r);", 'const isMine = (r) => false;', 'P1', 'P5'),
  a('pay-no-time', CHAT, ': !mine && p.ts >= req.ts);', ': !mine);', 'P1', 'P5', 'P2', 'P3'),
  a('pay-same-second', CHAT, 'p.ts >= req.ts', 'p.ts > req.ts', 'P1'),
  a('pay-by-amount', CHAT, '!mine && p.ts >= req.ts);', '!mine && p.ts >= req.ts && req.amount === p.amount);', 'P1'),
  a('status-to-two-requests', CHAT, 'alone.includes(r) && ', '', 'P4'),
  a('pay-two-requests', CHAT, 'l.length === 1).map', 'l.length > 0).map', 'P4'),
  a('pay-always-both', CHAT, 'return hidden.size ? order.filter((id) => !hidden.has(id)) : order;', 'return order;', 'P1', 'P5', 'P2', 'P3'),
  a('pay-false-card-shown', CHAT, '(mine && !isMine(p)) || ', '', 'P5'),
  a('pay-my-payment-answers-my-request', CHAT, ': !mine && p.ts', ': p.ts', 'P1'),
  a('pay-late-answer', CHAT, "if (rec.pstatus === 'pending' && v.told", "if (false && v.told", 'P3'),
  a('status-to-every-card', CHAT, 'told: cards.filter((r) => ', 'told: cards.filter((r) => true || ', 'P4', 'P5', 'P3'),
  a('status-only-if-all-fit', CHAT, 'pays.some((p) => fits(r, p))', 'pays.every((p) => fits(r, p))', 'P5'),
  a('status-needs-a-payment-card', CHAT, '(!pays.length || pays.some(', '(pays.some(', 'P3'),
  a('status-not-to-the-paid-request', CHAT, '!isRequestRec(r) || isMine(r) || ', '!isRequestRec(r) || ', 'P5'),
  a('cs-notice-other-id', NET, 'case SpixiMessageCode.acceptAddBot:', 'case SpixiMessageCode.acceptAddBot: Node.addMessageWithType(null, FriendMessageType.standard, friend.walletAddress, 0, string.Format(SpixiLocalization._SL("global-friend-request-connected"), friend.nickname));', 'C1'),
  a('cs-payment-time', NET, 'FriendMessageType.requestFunds, sender_address, 0, tr.Amount.ToString());', 'FriendMessageType.requestFunds, sender_address, 0, tr.Amount.ToString(), false, null, message.timestamp);', 'C2'),
  a('cs-my-payment-time', NODE, 'FriendMessageType.sentFunds, friend.walletAddress, 0, tx.getTxIdString(), true);', 'FriendMessageType.sentFunds, friend.walletAddress, 0, tx.getTxIdString(), true, null, tx.timeStamp);', 'C2'),
  s('text-lost', CHAT, 'if (refused.length) giveBack(', 'if (false) giveBack(', 'S1', 'S3', 'S4', 'S5', 'S6', 'S9'),
  s('text-back-on-a-timer', CHAT, "    bridge.send('ixian:cdping:' + sendAskToken);\n", '    sendAskAnswered(sendAskToken);\n', 'S1', 'S4'),
  s('clear-empties-the-field', CHAT, 'clearInput() { sendAccepted(); },', "clearInput() { sendAccepted(); composerEl.querySelector('.c-composer__input').value = ''; },", 'S2'),
  s('answer-ends-the-oldest', CHAT, 'const s = sends.find((x) => x.row) || (strayRow ? null : sends[0]);', 'const s = strayRow ? null : sends[0];', 'S3', 'S5'),
  s('answer-needs-its-row', CHAT, 'const s = sends.find((x) => x.row) || (strayRow ? null : sends[0]);', 'const s = sends.find((x) => x.row);', 'S3'),
  s('stray-link-answers', CHAT, '(strayRow ? null : sends[0])', 'sends[0]', 'S9'),
  s('signs-answer', CHAT, "/^(https?:\\/\\/\\S+)?$/.test(", "/^(https?:\\/\\/\\S+)$/.test(", 'S9'),
  s('quote-first-fit', CHAT, "fits.find((x) => (!!x.ctx || x.text.startsWith('> ')) === quoted) || fits[0]", 'fits[0]', 'S3', 'S5'),
  s('row-by-words-only', CHAT, 'return ts >= s.at * 1000 && (got', 'return (got', 'S7', 'S9'),
  s('held-before-the-verb', CHAT, 'const at = tapSecond();', 'const at = tapSecond(); sends.push({ text, at, ctx: null, row: false, asked: false }); armSendAsk(1000); encodeURIComponent(text); sends.pop();', 'S9'),
  s('edit-wait-not-ended', CHAT, '{ noteEditAnswer(key, message, quoteText); return; }', '{ return; }', 'S10'),
  s('quote-shape-not-known', CHAT, "(got === t || (t.startsWith('> ') && nl > 0 && got === t.slice(nl + 1).trim()));", 'got === t;', 'S3'),
  s('ask-never', CHAT, '    armSendAsk(SEND_ASK_MS);\n  }\n  function askSends', '  }\n  function askSends', 'S1', 'S3', 'S4', 'S5', 'S6', 'S9'),
  s('late-answer-judges-all', CHAT, 'const refused = sends.filter((s) => s.asked && !s.row && here(s));', 'const refused = sends.filter((s) => !s.row && here(s));', 'S4'),
  s('any-answer-counts', CHAT, 'token !== sendAskToken', 'token.length !== 16', 'S4'),
  s('ask-once', CHAT, '    armSendAsk(SEND_ASK_AGAIN_MS);\n', '', 'S4'),
  s('row-alone-no-answer', CHAT, 'const refused = sends.filter((s) => s.asked && !s.row && here(s));', 'const refused = sends.filter((s) => s.asked && here(s));', 'S4'),
  s('not-in-the-draft', CHAT, "const held = [...early, ...sends].map(heldMark).join('');", "const held = '';", 'S2', 'S4', 'S7', 'S8'),
  s('draft-kept-at-the-tap', CHAT, 'if (heldSaved) { saveDraft(\'\'); return; }', "saveDraft(''); return;", 'S2'),
  s('draft-not-cleaned', CHAT, '    if (heldSaved) saveDraft(fieldDraft());\n', '', 'S2', 'S4'),
  s('no-reply-target', CHAT, 'refused.length === 1 ? refused[0].ctx : null', 'null', 'S5'),
  s('reply-target-gone', CHAT, ' && model.has(String(ctx.replyId))) {\n      setComposerContext', ') {\n      setComposerContext', 'S5'),
  s('reply-twin', CHAT, '(!!x.ctx || x.text', '(x.text', 'S5'),
  s('focus-taken', CHAT, '{ ...ctx, focus: document.activeElement === inp }', 'ctx', 'S5'),
  s('caret-to-the-end', CHAT, 'if (v.trim() && document.activeElement === inp) inp.setSelectionRange(...caret.map((n) => n + t.length + 1));', '', 'S6'),
  s('reply-over-a-reply', CHAT, 'if (inp && ctx && !getComposerContext(composerEl) &&', 'if (inp && ctx &&', 'S5'),
  s('typed-since-lost', CHAT, "inp.value = v.trim() ? t + '\\n' + v : t;", 'inp.value = t;', 'S6', 'S7'),
  s('open-edit-overwritten', CHAT, "if (c && c.kind === 'edit') { c._draft = c._draft && c._draft.trim() ? t + '\\n' + c._draft : t; return null; }", '', 'S6'),
  s('close-gives-all-back', CHAT, '      if (k >= 0) { mine.splice(k, 1); return false; }   // one row answers one text\n', '', 'S7'),
  s('one-row-for-many', CHAT, 'mine.splice(k, 1); ', '', 'S7'),
  s('far-history-gives-back', CHAT, '      if (!reaches(s.at * 1000)) return true;\n', '', 'S7'),
  s('late-row-is-proof', CHAT, '.length >= 5;', '.length >= 1;', 'S7'),
  s('own-row-no-proof', CHAT, 'mine.some((r) => r.ts < ms) || ', '', 'S7'),
  s('old-draft-read-as-held', CHAT, 'if (s.at && s.text) early', 'if (s.text) early', 'S7'),
  s('older-page-not-asked', CHAT, '      settleEarly();\n      dbg', '      if (!prependAnswer) settleEarly();\n      dbg', 'S7'),
  s('reload-not-asked', CHAT, '      settleEarly();\n      dbg', '      if (prependAnswer) settleEarly();\n      dbg', 'S7'),
  s('signs-in-the-text', CHAT, "String(x == null ? '' : x).replace(HELD_SIGNS, '').trim()", "String(x == null ? '' : x).trim()", 'S7'),
  s('close-loses-all', CHAT, '      back.push(s.text);\n', '', 'S7'),
  s('other-chat', CHAT, 'sends = []; early = []; heldSaved = false; }   // a held text', '}   // a held text', 'S8'),
  s('cs-clear-first', PAGE, '            // store the message and display it\n            /* The target of a reply is remembered', '            Utils.sendUiCommand(this, "clearInput");\n            /* The target of a reply is remembered', 'C3'),
  s('cs-own-time', PAGE, 'selectedChannel, str, true, null, 0, true, true, spixi_msg_bytes', 'selectedChannel, str, true, null, Clock.getNetworkTimestamp(), true, true, spixi_msg_bytes', 'C3'),
  s('cs-refusal-goes-on', PAGE, 'SpixiLocalization._SL("global-dialog-ok"));\n                            return;\n', 'SpixiLocalization._SL("global-dialog-ok"));\n', 'C3'),
  s('cs-failed-store-accepted', PAGE, '            if (friend_message == null)\n            {\n                if (replyMessageId != null)', '            Utils.sendUiCommand(this, "clearInput");\n            if (friend_message == null)\n            {\n                if (replyMessageId != null)', 'C3'),
  f('no-limit', FMT, 's.length > LINKIFY_MAX ? FMT_MAX : Infinity', 'Infinity', 'F1', 'F3'),
  f('limit-for-short-texts', FMT, 's.length > LINKIFY_MAX ? FMT_MAX : Infinity', 'FMT_MAX', 'F2'),
  f('code-not-counted', FMT, '      ctx.left--;\n      out.push([\'code\'', "      out.push(['code'", 'F1', 'F3'),
  f('marks-not-counted', FMT, '        ctx.left--;\n        const kids', '        const kids', 'F1', 'F3'),
  f('blocks-not-counted', FMT, '    if (ctx.left <= 0) break;\n    ctx.left--;\n', '', 'F1', 'F3'),
  f('one-more-code', FMT, '      if (ctx.left <= 0) break;   // the run took the last one: this code is text too\n', '', 'F3'),
  d('nickname-as-address', HOME, "return Object.assign({}, tx, { address: '' });", 'return tx;', 'W1'),
  d('no-address-at-all', HOME, 'if (raw.address && txAddrSpoofed(raw.address)) return Object', 'if (raw.address) return Object', 'W1'),
  d('name-not-kept', SET, '      state.savedName = state.name;   // C# has this name now: a rename back to the first one is a change too\n', '', 'A1'),
  d('old-words', NODE, 'key = "notification-payment-message"; fallback = "New payment message"', 'key = "notification-payment-received"; fallback = "Payment received"', 'T1'),
  d('one-language', 'Spixi/Resources/Raw/lang/de-de.txt', 'notification-payment-message = Neue Zahlungsnachricht', 'notification-payment-message = Zahlung erhalten', 'T1'),
];
const only = process.argv.slice(2);
const picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'revfix4-breaks-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
for (const f of execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')) {
  if (!f || !existsSync(join(tree, f))) continue;
  mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f));
}
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28 });
const run = (pin) => {
  for (const x of ['scripts/build-demo-bundle.mjs', 'scripts/build-shells.mjs']) { const b = node(x); if (b.status) throw new Error(x + ' failed: ' + (b.stderr || b.stdout).slice(-300)); }
  const r = node('scripts/run-pins.mjs', 'pins-revfix4/' + pin), out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300));
  return out.split('\n').filter((x) => /^\s*✗/.test(x)).map((x) => ({ tag: (/\(([A-Z]\d+)\)/.exec(x) || ['', '?'])[1], text: x.trim() }));
};
for (const pin of new Set(picked.map((b) => b.pin))) { const red = run(pin); if (red.length) { console.log('CONTROL RED ' + JSON.stringify(red)); process.exit(1); } }
console.log('control: green');
let good = 0;
for (const b of picked) {
  const p = join(tmp, b.file), was = readFileSync(p, 'utf8'), n = was.split(b.find).length - 1; let why = '', red = [];
  if (n !== 1) why = 'find stands ' + n + ' times';
  else {
    writeFileSync(p, was.replace(b.find, () => b.to));
    try { red = run(b.pin); if (red.map((x) => x.tag).join() !== b.red.join()) why = 'red rows: ' + red.map((x) => x.tag).join() + ' (planned: ' + b.red.join() + ')'; } catch (e) { why = e.message; }
    writeFileSync(p, was);
  }
  if (!why) good += 1;
  console.log((why ? 'BAD  ' : 'ok   ') + b.id + (why ? ' — ' + why : ' — red: ' + b.red.join()));
  for (const x of red) console.log('       ' + x.tag + ' ' + x.text.slice(x.text.lastIndexOf('— ')).slice(0, 300));
}
console.log('BREAKS: ' + good + '/' + picked.length + ' red for exactly their reason');
process.exitCode = good === picked.length ? 0 : 1;

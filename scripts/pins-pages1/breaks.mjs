/* The deliberate breaks of b-keys, c-looks and d-signs. BY HAND, not a pin, not in the smoke:  node scripts/pins-pages1/breaks.mjs [<break id> …]
 * The runner is the one of pins-ag3/breaks-b.mjs: one temp copy of the tree, a CONTROL first (0 red), then per break ONE replacement
 * (`find` stands exactly once), the bundle and the shells built, the pin, the file put back. PASS = the red rows are exactly `red`. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (f) => 'src/components/' + f + '.js', CSS = (f) => 'src/styles/components/' + f + '.css', PAGE = (f) => 'src/shells/' + f + '.html', O = J('overlay'), HOME = PAGE('home'), CHAT = PAGE('chat'), CP = 'src/bridge/contacts-page.js';
const b = (id, pin, file, find, to, ...red) => ({ id, pin, file, find, to, red });
const BREAKS = [
  /* B: the keyboard and the screen reader */
  b('covered-page-not-inert', 'b-keys', O, "  for (const n of now) if (!coveredNodes.has(n)) { n.setAttribute('inert', ''); coveredNodes.add(n); }", '', 'K1', 'K2', 'K3', 'K4'),
  b('inert-stays', 'b-keys', O, "if (!now.has(n)) { n.removeAttribute('inert'); coveredNodes.delete(n); }", '', 'K1', 'K2', 'K3', 'K4'),
  b('focus-stays-outside', 'b-keys', O, '  if (!stack.length && !el.contains(active)) focusInto(el);\n', '', 'K1', 'K9'),
  b('focus-not-given-back', 'b-keys', O, "isEditableEl(opener)) return;\n  opener.focus({ preventScroll: true });\n", "isEditableEl(opener)) return;\n", 'K1', 'K2', 'K9'),
  b('keyboard-rises-after-a-touch', 'b-keys', O, "if (lastPointerType === 'touch' && lastInput === 'pointer' && isEditableEl(opener))", 'if (false)', 'K9'),
  b('panel-with-no-name', 'b-keys', O, "    el.setAttribute('aria-labelledby', title.id);\n", '', 'K1', 'K2'),
  b('rail-covered-too', 'b-keys', O, "const besideCover = (n) => document", 'const besideCover = (n) => false && document', 'K3'),
  b('cover-that-never-ends', 'b-keys', O, "  cover.watch.observe(cover.host, { childList: true });\n", '', 'K1', 'K2', 'K9', 'K4'),
  b('late-inert-with-no-guard', 'b-keys', O, "for (const n of underCovers()) if (n.contains(e.target))", 'for (const n of coveredNodes) if (n.contains(e.target))', 'K1', 'K2'),
  b('focus-beside-the-scroller', 'b-keys', O, "el.querySelector('.u-scroll') || el;", 'el;', 'K2'),
  b('add-app-not-told', 'b-keys', HOME, 'append(over);\n    coverPage(over);\n', 'append(over);\n', 'K1', 'K2'),
  b('log-is-a-live-region', 'b-keys', CHAT, 'role="log" aria-live="off"', 'role="log"', 'K5'),
  b('history-is-said', 'b-keys', CHAT, 'if (performance.now() >= enterQuietUntil) sayArrival(rec);', 'sayArrival(rec);', 'K5'),
  b('edits-are-said', 'b-keys', CHAT, "    if (existing || bursting) return;                    // update or history stream — not an arrival\n", "    if (existing) sayArrival(rec); if (existing || bursting) return;\n", 'K5', 'K10'),
  b('own-words-are-said', 'b-keys', CHAT, "if (rec.direction !== 'received' || rec.eventChip) return;", 'if (rec.eventChip) return;', 'K5'),
  b('growing-answer-is-lost', 'b-keys', CHAT, '      saidRegion._grew(key);\n', '', 'K10'),
  b('new-answer-in-the-same-row-is-lost', 'b-keys', J('live-region'), 'else line(a.who, plain(text));', 'else if (!a.said) line(a.who, plain(text));', 'K10'),
  b('late-edit-is-said', 'b-keys', J('live-region'), '(a.timer || Date.now() - a.at <= GROW_MS) && ', '', 'K10'),
  b('answer-that-waited-is-cut', 'b-keys', J('live-region'), '(a.timer || Date.now() - a.at <= GROW_MS)', 'Date.now() - a.at <= GROW_MS', 'K10'),
  b('deleted-answer-is-said', 'b-keys', CHAT, "return r ? String(r.text || '') : null; });", "return r ? String(r.text || '') : 'x'; });", 'K10'),
  b('answer-lost-in-a-redraw', 'b-keys', J('live-region'), "if (a.lost) open.delete(key); else { a.lost = true; a.timer = setTimeout(sayNow, QUIET_MS, key); }", 'open.delete(key);', 'K10'),
  b('answer-lost-in-a-stop', 'b-keys', J('live-region'), 'if (!a.timer && Date.now() - a.at > GROW_MS) open.delete(k);', 'if (Date.now() - a.at > GROW_MS) open.delete(k);', 'K10'),
  b('waiting-answer-goes-to-the-next-chat', 'b-keys', J('live-region'), 'for (const a of open.values()) clearTimeout(a.timer); open.clear(); ', '', 'K10'),
  b('growing-answer-in-pieces', 'b-keys', J('live-region'), 'const QUIET_MS = 1200;', 'const QUIET_MS = 100;', 'K10'),
  b('old-chat-is-said-in-the-new-one', 'b-keys', CHAT, '      saidRegion._clear();\n      hideTyping();', '      hideTyping();', 'K6', 'K10'),
  b('the-line-stays', 'b-keys', J('live-region'), '    setTimeout(() => n.remove(), SAID_MS);\n', '', 'K6'),
  b('long-text-with-no-focus', 'b-keys', J('launch-shell'), '  bodyEl.tabIndex = 0;\n', '', 'K7'),
  b('covered-row-keeps-the-focus', 'b-keys', J('agent-field'), 'if (on && covers(document.activeElement)) document.activeElement.blur();', '', 'K8'),
  b('menu-under-the-field', 'b-keys', CHAT, 'if (chatSelect || isFieldLarge(composerEl)) return;', 'if (chatSelect) return;', 'K8'),
  /* C1: the looks */
  b('ink-too-dark', 'c-looks', 'src/styles/tokens.css', '--text-neutral-02: #A9ADB4;', '--text-neutral-02: #8A8F97;', 'L1'),
  b('a-button-with-no-hover', 'c-looks', J('whats-new'), 'c-whatsnew__x u-hover', 'c-whatsnew__x', 'L2'),
  b('hover-stays-on-a-phone', 'c-looks', 'src/styles/base.css', '  :root .u-hover:not(:disabled):hover {', '  :root .u-none { } }\n@media all { :root .u-hover:not(:disabled):hover {', 'L3'),
  b('no-copy-in-a-bubble', 'c-looks', J('message-bubble'), ', codeTools: (code) => createCodeCopy(() => code, onCopyFail)', '', 'L4'),
  b('copy-takes-the-fence-too', 'c-looks', J('msg-format'), 'codeTools(n[1])', "codeTools('```' + n[1])", 'L4'),
  b('empty-section', 'c-looks', J('chat-info'), "sharedGroups && sharedGroups.length) {", 'sharedGroups) {', 'L5'),
  b('tile-with-another-corner', 'c-looks', CSS('shared-items'), '  border: 0;\n  border-radius: var(--radius-12);', '  border: 0;\n  border-radius: var(--radius-8);', 'L5'),
  b('long-caller-moves-the-buttons', 'c-looks', CSS('call-screen'), '-webkit-line-clamp: 2;', '', 'L6'),
  b('dialog-buttons-scroll-away', 'c-looks', CSS('overlay'), 'position: sticky;', '', 'L6'),
  b('quote-box-lost', 'c-looks', 'src/styles/agent.css', ' --surface-bubble-sent-quote: rgba(255, 255, 255, 0.6);', '', 'L7'),
  /* C2: the signs */
  b('clock-on-a-payment', 'd-signs', HOME, "if (kind === 'payment' && type !== 'failed') return undefined;", '', 'S1'),
  b('failed-payment-looks-sent', 'd-signs', HOME, "if (kind === 'payment' && type !== 'failed') return undefined;", "if (kind === 'payment') return undefined;", 'S1'),
  b('page-gives-no-time-of-the-backup', 'd-signs', PAGE('settings_backup'), 'return { at: t, ', 'return { ', 'S2'),
  b('backed-up-at-the-tap', 'd-signs', J('settings-backup'), 'if (!newer || !bits.tapped) return;', 'if (!bits.tapped) return;', 'S2'),
  b('sent-for-the-log', 'd-signs', J('settings-app'), 'setTimeout(() => { sending = false; setLoading(sendBtn, false); }, 1000)', "{ sending = false; setLoading(sendBtn, false); setSuccess(sendBtn, { label: 'Sent' }); }", 'S3'),
  b('camera-is-not-asked', 'd-signs', 'src/bridge/scan-page.js', 'applyPreferredZoom(inst, true); tellTorch(inst); }, fail);', 'applyPreferredZoom(inst, true); }, fail);', 'S4'),
  b('camera-is-asked-one-time', 'd-signs', 'src/bridge/scan-page.js', 'again = [700, 1000, 2000, 4000]', 'again = []', 'S4'),
  b('torch-for-all', 'd-signs', J('scan-shell'), 'torch.hidden = !scanning || !st.hasTorch;', 'torch.hidden = !scanning;', 'S4'),
  b('address-as-a-name-on-the-card', 'd-signs', J('contact-request'), ' && !isAddressShaped(n)', '', 'S5'),
  b('address-as-a-name-in-the-row', 'd-signs', J('chatlist-item'), ' && !isAddressShaped(name)', '', 'S5'),
  b('tomorrow-is-today', 'd-signs', J('timestamp'), '(dayDiff < 0 && d - n < CLOCK_SKEW_MS)', '(dayDiff < 0)', 'S6'),
  b('card-time-stands-still', 'd-signs', J('chatlist-item'), ", .c-contact-request__time[data-ts]'", "'", 'S6'),
  b('copied-in-every-case', 'd-signs', J('apps-details'), '.then((ok) => showToast(ok', '.then((ok) => showToast(true', 'S7'),
  b('rate-from-before-the-sleep', 'd-signs', J('scan-progress'), ' || (last && now - last[0] > ETA_GAP_MS)', '', 'S8'),
  b('error-of-the-file-before', 'd-signs', J('launch-shell'), '    setWrong(false);                             // nobody has tried the password on this file yet\n', '', 'S9'),
  b('search-without-the-roster', 'd-signs', J('wallet-shell'), 'const txs = orderedTxs(state, opts.faceOf);', 'const txs = orderedTxs(state);', 'S10'),
  b('max-of-the-old-balance', 'd-signs', J('wallet-send'), 'if (oldMax) maxSendU = null;', '', 'S11'),
  b('remote-photo-in-the-profile', 'd-signs', PAGE('contact_details'), 'const resolveAvatar = (v) => safeImageSrc(v) || null;', 'const resolveAvatar = (v) => v || null;', 'S12'),
  b('remote-photo-of-a-payment', 'd-signs', PAGE('wallet_sent'), "[a-z][a-z0-9+.-]+:)/i.test(p) ? null : p)", "none:)/i.test(p) ? null : p)", 'S12'),
  b('password-stays-under-a-hidden-page', 'd-signs', J('lock-shell'), "  document.addEventListener('visibilitychange', onGone);\n", '', 'S13'),
  b('sent-request-stays-in-contacts', 'd-signs', HOME, "if (contactsView && contactsView.addRequestResult(ok, message)) { showAllChats(); landOnTabNow('chats'); }", 'if (contactsView) contactsView.addRequestResult(ok, message);', 'S14'),
  b('new-row-behind-a-filter', 'd-signs', HOME, "{ showAllChats(); landOnTabNow('chats'); }", "landOnTabNow('chats');", 'S14'),
  b('refused-request-leaves-too', 'd-signs', CP, "      try { ctrl.fail(message || ''); } catch (e) {}\n      return false;", "      try { ctrl.fail(message || ''); } catch (e) {}\n      return true;", 'S14'),
  b('native-page-only-pops', 'd-signs', 'Spixi/Pages/Contacts/ContactNewPage.xaml.cs', 'HomePage.InstanceOrNull()?.landOnTab("chats");', '', 'S14'),
];
const only = process.argv.slice(2);
const picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'pages1-breaks-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
for (const f of execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')) {
  if (!f || !existsSync(join(tree, f))) continue;
  mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f));
}
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28 });
const run = (pin) => {
  for (const x of ['scripts/build-demo-bundle.mjs', 'scripts/build-shells.mjs']) { const b = node(x); if (b.status) throw new Error(x + ' failed: ' + (b.stderr || b.stdout).slice(-300)); }
  const r = node('scripts/run-pins.mjs', 'pins-pages1/' + pin), out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300));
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

/* ==== renewkeys b-cs — "Add again": the C# text and the frozen bridge (SOURCE TEXT; comment-stripped, brace-matched bodies) ====
 * The rules run in the C# harness (scripts/csh/AddAgainRulesTests.cs: the state table, the driver over a fake, the texts, the switch;
 * SwitchRowTests for the nine rows). The card runs in scripts/pins-renewkeys/a-card.mjs (the built shells). This module pins what
 * neither reaches: the files that only the real build compiles (SAddAgain.cs, ContactNewPage.xaml.cs, HomePage.xaml.cs), and the
 * rules of the batch that are about what it does NOT add.
 *   b1 frozen bridge   — the batch adds no `ixian:` verb name, no push name, no `spixi.` storage key: (verbs) the `ixian:<name>` words of
 *                        the five shell sources it edits are all in the frozen list of the base, the bridge contract still holds the
 *                        frozen number of verbs (197) and `request`, and each of the two `onAddAgain` hosts sends exactly
 *                        `'ixian:request:' + addr`; (pushes) the first argument of every `sendUiCommand(` call in ContactNewPage.xaml.cs,
 *                        SAddAgain.cs and HomePage.xaml.cs is a literal of the frozen list of the base, and no call has a non-literal
 *                        name (HomePage keeps its 83 calls: 79 literal, 4 not); (keys) the `spixi.<x>` words of the shell sources are in
 *                        the frozen lists of the base and no C# file of the batch has one.
 *   b2 HomePage        — Spixi/Pages/Home/HomePage.xaml.cs has exactly 7,208 lines (R6: it must not grow); `SAddAgain` stands once, on
 *                        ONE line inside onShellContactRequest: `if (!SAddAgain.tryStart(this, address, outcome)) Utils.sendUiCommand(this,
 *                        "onRequestResult", "0", msg);`, after the `msg` is composed; with that line given back as the base line
 *                        (`Utils.sendUiCommand(this, "onRequestResult", "0", msg);`) the file hashes to the base file (SHA-256 of the
 *                        exact text, the base commit 279e4c0b).
 *   b3 ContactNewPage  — (onRequest) `SAddAgain.tryStart(` stands once in the file, inside the `AddContactOutcome.AlreadyContact` block of
 *                        onRequest, BEFORE the alert and the answer, the block word for word; (answerCheckAddress) `SAddAgain.forgetOffer(page);`
 *                        is its FIRST statement, the offer word is composed by `SAddAgain.offerWord(page, known, routing.ToString())` once,
 *                        the 6-argument push stands twice, each only inside `if (offer.Length > 0) { … return; }`, the 4- and 5-argument calls
 *                        of today stay word for word; (addContactCore) the `if (old_friend.pendingDeletion)` branch is the BASE text (word for
 *                        word, comments aside), the add-again path is a SEPARATE `else if (addAgain != null && ReferenceEquals(old_friend,
 *                        addAgain))` after it: `SContacts.sharedGroups(old_friend).Count > 0` → RemoveRefused BEFORE `SContacts.removeContact(
 *                        old_friend, false, out _) != "ok"` → RemoveFailed (each call once, never leaving shared groups), then today's
 *                        `else { return AlreadyContact; }`; the enum gets `RemoveRefused, RemoveFailed` LAST.
 *   b4 SAddAgain.cs    — held WHOLE (the comment-stripped, white-space-collapsed text by SHA-256, the way b2 holds HomePage; a red `whole` with
 *                        every member green = an edit between the members) and member by member: offerWord (AddAgainFlags.On, noteOffer of the
 *                        routing or ""), forgetOffer, tryStart (AddAgainFlags.On, AlreadyContact, the page), snapshot (type, bot, approved, state,
 *                        pendingDeletion, nickname, address), run (`Utils.getChatPage(old)` BEFORE addContactCore; popPageAsync only inside
 *                        `chat != null && !ReferenceEquals(FriendList.getFriend(old.walletAddress), old)`; the outcome mapping Sent / RemoveRefused /
 *                        RemoveFailed / _), answer (Sent: finishSent or "1"; Group: the 3-argument displaySpixiAlert then "0"; everything else "0"
 *                        with the message); confirm = SConfirm.askAsync with ConfirmVerb.RemoveContact; find = FriendList.getFriend of the
 *                        RoutingAddress (the only other FriendList call is in run); no remove or add of its own; no write of a Friend field, and none of the
 *                        names `handshakeStatus`, `aesKey`, `chachaKey`, `ecdhPrivateKey`, `mlKemPrivateKey`,
 *                        `lastReceivedHandshakeMessageTimestamp`, `.state =` in SAddAgain.cs, AddAgainRules.cs, SwitchRowRules.cs, the AddAgainFlags
 *                        block, ContactNewPage.xaml.cs or the changed line of HomePage; exactly ONE Logging call in SAddAgain.cs (the log
 *                        effect), and AddAgainRules.cs calls fx.log once, with `logLine(r)`.
 *   b5 the switch      — SpixiFlags.cs: the AddAgainFlags block: `flagAddAgain` once in Spixi/**, default true, S16PassRules.effectiveFlag over
 *                        the dev mode and `Get(OnKey, 1)`, ONE [FLAGS] line; read once, `AddAgainFlags.read();` right after
 *                        `UnobservedFlags.read();` in init, outside every #if; SwitchRowRules.Rows ends with ("netpause", …),
 *                        ("addagain", AddAgainFlags.OnKey); no C# file writes the key by name.
 *   b6 the word        — the word `renewkeys` (any case) is in no file NAME and no text of app code: Spixi/**.cs and .xaml, the built shells
 *                        and the language files of Spixi/Resources/Raw, src/** (all text files).
 *   b7 the harness     — csh.csproj compiles AddAgainRules.cs once and not SAddAgain.cs; AddAgainRulesTests.cs exists; AddAgainRules.cs is
 *                        pure (usings System, System.Runtime.CompilerServices, System.Threading, System.Threading.Tasks only; no MAUI, Core, Preferences, Logging).
 * LIMITS (a source-text pin states them in its first version, #1735): the files ContactNewPage.xaml.cs, SAddAgain.cs, HomePage.xaml.cs and
 *   SpixiFlags.cs are compiled by the real build only (UNCOMPILED here); this holds the comment-stripped TEXT, not the compiled code: a
 *   shadow type, an alias, a #define, a reflection call, a call reached through another member, or an overload the compiler picks is not
 *   seen. b1 compares the batch with FROZEN LISTS of the base, not with `git diff 279e4c0b` (no pin of the smoke runs git; the diff of
 *   the batch was read by eye when the lists were made: its added lines hold the verb `request` and the push `onRequestResult` and
 *   `onKnownAddress`, all in the base): a NEW name that is added to a frozen list by hand is not seen; a verb or key built at run time
 *   from pieces is not seen. b2's "only that line changed" rests on the whole-file hash of the base (made once, from the base blob), so a
 *   change elsewhere in the file is seen, a line moved with its text kept is not. b3's blocks are word for word, so an edit of another
 *   line inside them is red; the edits OUTSIDE the three members are the diff review's. b6 reads names and text, not binary files.
 * VERBS / KEYS / PUSHES (b1) are SUPERSETS: they were made from the raw text of the tree of the batch, comments included, while the
 *   rows read the comment-stripped text; a word that stood only in a comment of the base is allowed by them and a new word has to be added to a
 *   list by hand (see above). SA_SHA (b4) is bound to the exact text of SAddAgain.cs: a deliberate edit of that file re-hashes it.
 * Base hash (b2): the SHA-256 of `git show 279e4c0b:Spixi/Pages/Home/HomePage.xaml.cs` read as UTF-8, CRLF to LF, the exact text.
 * Deliberate breaks (#802): scripts/pins-renewkeys/breaks-a.mjs. */
import { createHash } from 'node:crypto';
import { agentBack } from '../pins-ag1/undo.mjs';   // takes the agent chat's hooks out (exact texts), so the base hash stays; pins-ag1/a-cs holds them
import { readdirSync as readDir } from 'node:fs';

const HOME_BASE_SHA = '3d2c2a2a78e9aff9c8cd657b91f81ee24dd54577c2759f4441db2aeb7cacb656';   /* made again after its diff: a change of one chat is one push of its row */   /* re-based after its diff: the question for a rating is for Spixi alone (AppEdition) */   /* re-based after its diff: the name of a member comes from SMemberName.orContact */   /* re-based after its diff: the amount, the fee and the other side of a payment come from one rule */   /* the file of both sides: the rail pane is worked out by isDesktopPlatform() (lean2) */   /* re-based (revfix15, P187) after its diff: the name of a contact comes from SMemberName.ofContact in two places */   /* re-based by train13: two comments; token-equal says EQUAL; the three lines of avatarheal go out with the hooks (was ce87609eb6f9…) */   /* re-based (clean9) after its token proof: comments only (token-equal says RESULT EQUAL against 75752018); was 76dddff812a8… */   /* re-based after its diff: the album named in the first push, Save all and Share, an own block of code */   /* re-based (small2, P180) after its diff: a request of the wallet page goes through SPayments.sendRequest; was ec1f5350ea9f… */   // SHA-256 of git show 279e4c0b:Spixi/Pages/Home/HomePage.xaml.cs (UTF-8, CRLF to LF)   /* re-based by revfix12 (P172) after `git diff 03c70198`: ten log lines hold a type, the start chat asks for the app lock */
const HOME_LINES = 5831;   // the file of both sides; re-based (revfix15): the name of a contact comes from SMemberName.ofContact; re-based (train13): one comment has a line more; (clean9): the comments are shorter (was 7208); (small2): the body of a request stands in SPayments.sendRequest

/* the frozen lists of the base (read from the tree of the batch; the batch's added lines carry none that is new) */
const VERBS = {
  'src/components/contacts-shell.js': ['quickscan', 'request', 'select', 'undorequest'],
  'src/shells/contact_new.html': ['', 'back', 'checkAddress', 'error', 'newcontact', 'onload', 'quickscan', 'request', 'viewcontact'],
  'src/bridge/contacts-page.js': ['', 'chat', 'checkAddress', 'contactscan', 'coverpainted', 'creategroup', 'details', 'groupavatar', 'groupreset', 'newchat', 'newcontact', 'request', 'select', 'settings', 'startAppMulti', 'startappwith'],
  'src/shells/dev.html': ['back', 'devflash', 'devmoments', 'onload', 'sendlog'],
  'src/shells/home.html': ['', 'accept', 'acceptRequest', 'appDetails', 'appscan', 'backup', 'balance', 'bootDropped', 'chat', 'chatinfo', 'cleardetail', 'coverpainted', 'creategroup', 'declineRequest', 'details', 'dev', 'disableDevMode', 'enableDevMode', 'explorer', 'favchat', 'feeQuery', 'fetch', 'filter', 'groupavatar', 'handoff', 'haptic', 'hint', 'hintHelp', 'homeoverlay', 'joinBot', 'landtab', 'leavegroup', 'moment', 'mutechat', 'newapp', 'newcontact', 'onload', 'quickscan', 'rating', 'removecontact', 'removehistory', 'selectAppFile', 'sendScan', 'sendrequest', 'settings', 'share', 'sharedGroups', 'signSend', 'spixiAppsLink', 'startApp', 'startAppMulti', 'startappwith', 'tab', 'txdetails', 'txexplorer', 'uninstall', 'updateHelp', 'whatsnew'],
};
const KEYS = {
  'src/components/contacts-shell.js': [],
  'src/bridge/contacts-page.js': [],
  'src/shells/contact_new.html': ['spixi.appearance', 'spixi.iife.js'],
  'src/shells/dev.html': ['spixi.appearance', 'spixi.iife.js'],
  'src/shells/home.html': ['spixi.', 'spixi.appearance', 'spixi.apps.layout', 'spixi.backup.last', 'spixi.chat.listdensity', 'spixi.chat.previewlines', 'spixi.chats.fold', 'spixi.draft.', 'spixi.exdel.', 'spixi.hidereq.', 'spixi.home.booted', 'spixi.hsstage.', 'spixi.iife.js', 'spixi.js', 'spixi.pane.account', 'spixi.pane.seen', 'spixi.pins', 'spixi.rating.lastopen', 'spixi.rating.opens', 'spixi.rating.snooze'],
};
const PUSHES = {
  'Spixi/Pages/Contacts/ContactNewPage.xaml.cs': ['onKnownAddress', 'onRequestResult', 'onValidAddress', 'setAddress'],
  'Spixi/Utils/SAddAgain.cs': ['onRequestResult'],
  'Spixi/Pages/Home/HomePage.xaml.cs': ['addApp', 'addChat', 'addChatReaction', 'addPaymentActivity', 'addRequest', 'cdBack', 'chatBack', 'clearApps', 'clearAppsDone', 'clearPaymentActivity', 'clearPaymentActivityDone', 'closeAddApp', 'homeBack', 'landOnTab', 'leaveGroupResult', 'loadAvatar', 'loadGroupAvatar', 'onBack', 'onChatShown', 'onContactScanResult', 'onExitRequest', 'onHandoff', 'onRequestResult', 'onSettingsClosed', 'onSettingsShown', 'pickAppTargets', 'quickScanResult', 'removeContactResult', 'removeHistoryResult', 'selectApp', 'selectChat', 'selectTab', 'selectTx', 'setAddress', 'setAvatarFor', 'setBalance', 'setCaps', 'setChatFavorite', 'setChatMuted', 'setContactStatus', 'setHideBalance', 'setHints', 'setPaneAvailable', 'setScanProgress', 'setScannedData', 'setSharedGroups', 'setTheme', 'setUnreadIndicator', 'setVersion', 'setWhatsNew', 'showRatingPrompt', 'showUrlError', 'showWarning', 'toggleAnimatedSlider', 'undoRequestResult', 'updateDebugInfo'],
};
const FORBIDDEN = /handshakeStatus|aesKey|chachaKey|ecdhPrivateKey|mlKemPrivateKey|lastReceivedHandshakeMessageTimestamp|\.state\s*=(?!=)/;

export default async function (h) {
  const { ok, root, stripCode, readFileSync, existsSync, join } = h;
  const T = '★ renewkeys ';
  const raw = (f) => readFileSync(join(root, f), 'utf8');
  const rd = (f) => stripCode(raw(f));
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const count = (t, s) => (typeof s === 'string' ? t.split(s).length - 1 : (t.match(s) || []).length);
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const row = (id, text, keys) => ok(F(keys).length === 0, T + id + ' ' + text + ' — failing: ' + JSON.stringify(F(keys)));
  const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const sub = (got, frozen) => got.every((x) => frozen.includes(x));

  /* the brace-matched span [open, close+1) of the first `{` at or after `from` (string and char literals skipped); null when absent */
  const spanAt = (t, from) => {
    const o = t.indexOf('{', from);
    if (o < 0) return null;
    let d = 0;
    for (let k = o; k < t.length; k++) {
      const c = t[k];
      if (c === '"' || c === "'") { k++; while (k < t.length && t[k] !== c) { if (t[k] === '\\') k++; k++; } continue; }
      if (c === '{') d++; else if (c === '}' && --d === 0) return [o, k + 1];
    }
    return null;
  };
  const body = (t, sig, from = 0) => { const i = t.indexOf(sig, from); if (i < 0) return ''; const s = spanAt(t, i + sig.length - 1); return s ? t.slice(s[0], s[1]) : ''; };
  /* the signature and its block, white space collapsed */
  const block = (t, sig, from = 0) => { const b = body(t, sig, from); return b ? norm(sig + ' ' + b) : ''; };

  const CNP_F = 'Spixi/Pages/Contacts/ContactNewPage.xaml.cs', HP_F = 'Spixi/Pages/Home/HomePage.xaml.cs', SA_F = 'Spixi/Utils/SAddAgain.cs', AR_F = 'Spixi/Utils/AddAgainRules.cs';
  const SF_F = 'Spixi/Utils/SpixiFlags.cs', RU_F = 'Spixi/Utils/SwitchRowRules.cs', CSPROJ = 'scripts/csh/csh.csproj';
  const CNP = rd(CNP_F), HP = rd(HP_F), SA = rd(SA_F), AR = rd(AR_F), SF = rd(SF_F), RU = rd(RU_F);

  /* ───────────── b1 the frozen bridge ───────────── */
  const verbsOf = (f) => [...new Set([...rd(f).matchAll(/ixian:([A-Za-z]*)/g)].map((m) => m[1]))].sort();
  const keysOf = (f) => [...new Set([...rd(f).matchAll(/spixi\.[A-Za-z0-9_.-]*/g)].map((m) => m[0]))].sort();
  const contract = JSON.parse(raw('docs/bridge-contract.json'));
  const verbKeys = Object.keys(contract.verbs || {});
  const pushNames = (t) => [...new Set([...t.matchAll(/sendUiCommand\(\s*[A-Za-z_.]+\s*,\s*"([A-Za-z]+)"/g)].map((m) => m[1]))].sort();
  const cNew = raw('src/shells/contact_new.html'), pg = raw('src/bridge/contacts-page.js');
  const b1 = {
    verbsFrozen: Object.keys(VERBS).every((f) => sub(verbsOf(f), VERBS[f])),
    contractFrozen: verbKeys.length === 202 && verbKeys.includes('request'),
    handlerHost1: count(cNew, "onAddAgain: (addr, ctrl) => { sendCtrl = ctrl; againCtrl = ctrl; bridge.send('ixian:request:' + addr); },") === 1,
    handlerHost2: count(pg, "onAddAgain: (addr, ctrl) => { addSendCtrl = ctrl; bridge.send('ixian:request:' + addr); },") === 1,
    keysFrozen: Object.keys(KEYS).every((f) => sub(keysOf(f), KEYS[f])),
    pushesFrozen: Object.keys(PUSHES).every((f) => sub(pushNames(rd(f)), PUSHES[f])),
    pushesNamed: [CNP_F, SA_F].every((f) => count(rd(f), /sendUiCommand\(/g) === count(rd(f), /sendUiCommand\(\s*[A-Za-z_.]+\s*,\s*"[A-Za-z]+"/g)),
    homeCalls: count(HP, /sendUiCommand\(/g) === 83 && count(HP, /sendUiCommand\(\s*[A-Za-z_.]+\s*,\s*"[A-Za-z]+"/g) === 79,
    noExecuteUi: [CNP_F, SA_F, AR_F, RU_F].every((f) => !/executeUiCommand/.test(rd(f))),
    noStorageKeyInCs: [CNP_F, SA_F, AR_F].every((f) => !/"spixi\./.test(rd(f))),
    noLocalStorage: !/localStorage|sessionStorage/.test(body(rd('src/components/contacts-shell.js'), 'againBtn.addEventListener(')),
  };
  row('b1', 'the batch adds no ixian: verb, no push name and no spixi.* key (frozen lists of the base; the two onAddAgain hosts send only ixian:request: + the address)', b1);

  /* ───────────── b2 HomePage ───────────── */
  const hpRaw = raw(HP_F);
  const hpLines = count(hpRaw, '\n');
  const MSG = 'string msg = outcome == ContactNewPage.AddContactOutcome.SelfAddress';
  const OSC = body(HP, 'private void onShellContactRequest(string address)');
  const LINE_RE = /^( *)if \(!SAddAgain\.tryStart\(this, address, outcome\)\) (Utils\.sendUiCommand\(this, "onRequestResult", "0", msg\);)[^\n]*$/m;
  const lineAt = LINE_RE.exec(hpRaw);
  /* macfix2 re-base: the Mac leg of the `ixian:share` branch is taken out and its statement gets its four lines back (pins-macshare/a-share holds the branch); the rule is unchanged */
  const ADDR = 'Text = IxianHandler.getWalletStorage().getPrimaryAddress().ToString(),', IND = '                ';
  const hpShare = agentBack(hpRaw).replace(IND + 'Share.RequestAsync(new ShareTextRequest { ' + ADDR + ' });', IND + 'Share.RequestAsync(new ShareTextRequest\n' + IND + '{\n' + IND + '    ' + ADDR + '\n' + IND + '});')
    .replace('#if MACCATALYST\n' + IND + 'if (MacShareFlags.NoItemsHandler) { _ = Spixi.SFileOperations.shareText(IxianHandler.getWalletStorage().getPrimaryAddress().ToString()); return; }\n#endif\n', '');
  const restored = lineAt ? hpShare.replace(LINE_RE, (m, ind, call) => ind + call) : '';
  const b2 = {
    lines: hpLines === HOME_LINES,
    once: count(HP, 'SAddAgain') === 1 && count(HP, 'SAddAgain.tryStart(this, address, outcome)') === 1,
    oneLine: !!lineAt && count(hpRaw, /^.*SAddAgain.*$/gm) === 1,
    insideMember: OSC.length > 0 && count(OSC, 'SAddAgain.tryStart(') === 1,
    afterMsg: OSC.indexOf('SAddAgain.tryStart(') > OSC.indexOf(MSG) && OSC.indexOf(MSG) > 0,
    lastStatement: norm(OSC).endsWith('"global-invalid-address-text"); if (!SAddAgain.tryStart(this, address, outcome)) Utils.sendUiCommand(this, "onRequestResult", "0", msg); }'),
    otherPushUnchanged: count(OSC, 'Utils.sendUiCommand(this, "onRequestResult", "0", SpixiLocalization._SL("global-invalid-address-text"));') === 1
      && count(OSC, 'Utils.sendUiCommand(this, "onRequestResult", "1", "");') === 1,
    baseFile: HOME_BASE_SHA !== '' && restored !== '' && sha(restored) === HOME_BASE_SHA,
  };
  row('b2', 'HomePage.xaml.cs has exactly ' + HOME_LINES + ' lines; its only change is the ONE line in onShellContactRequest that calls SAddAgain.tryStart(this, address, outcome) before today\'s onRequestResult "0" answer (the whole file with that line given back hashes to the base)', b2);

  /* ───────────── b3 ContactNewPage ───────────── */
  const ALREADY = 'if (outcome == AddContactOutcome.AlreadyContact)';
  const WANT_ALREADY = 'if (outcome == AddContactOutcome.AlreadyContact) { if (SAddAgain.tryStart(this, recipient_address_string, outcome)) { return; } Utils.sendUiCommand(this, "onRequestResult", "0", SpixiLocalization._SL("contact-new-invalid-address-exists-text")); displaySpixiAlert(SpixiLocalization._SL("global-invalid-address-title"), SpixiLocalization._SL("contact-new-invalid-address-exists-text"), SpixiLocalization._SL("global-dialog-ok")); return; }';
  const onReq = body(CNP, 'public void onRequest(string recipient_address_string)');
  const alreadyBlock = block(onReq, ALREADY);
  const ACB_SIG = 'public static void answerCheckAddress(SpixiContentPage page, string address)';
  const acb = norm(body(CNP, ACB_SIG));
  const SIX_PHOTO = 'if (offer.Length > 0) { Utils.sendUiCommand(page, "onKnownAddress", "contact", routing.ToString(), known.nickname == null ? "" : known.nickname, address, photoArg, offer); return; }';
  const SIX_PLAIN = 'if (offer.Length > 0) { Utils.sendUiCommand(page, "onKnownAddress", "contact", routing.ToString(), known.nickname == null ? "" : known.nickname, address, "", offer); return; }';
  const FIVE = 'Utils.sendUiCommand(page, "onKnownAddress", "contact", routing.ToString(), known.nickname == null ? "" : known.nickname, address, photoArg); return;';
  const FOUR = 'Utils.sendUiCommand(page, "onKnownAddress", "contact", routing.ToString(), known.nickname == null ? "" : known.nickname, address); return;';
  const CORE_SIG = 'public static AddContactOutcome addContactCore(string recipient_address_string, out string? contactName, Friend? addAgain = null)';
  const core = body(CNP, CORE_SIG);
  /* the pendingDeletion branch is the BASE text (279e4c0b), word for word: the add-again path is a SEPARATE `else if` after it */
  const PD = 'if (old_friend.pendingDeletion)';
  const BASE_PENDING = 'if (old_friend.pendingDeletion) { FriendList.removeFriend(old_friend); SReactionFlags.clear(old_friend.walletAddress?.ToString()); SAppDeclines.clear(old_friend.walletAddress?.ToString()); SentSweepOnForget.forget(old_friend.walletAddress?.ToString()); CoreMessageWriter.arrivals.forgetAddress(old_friend.walletAddress.ToString()); SNotificationPrefs.forgetContact(old_friend.walletAddress?.ToString()); UIHelpers.shouldRefreshContacts = true; }';
  const AGAIN_BRANCH = 'else if (addAgain != null && ReferenceEquals(old_friend, addAgain)) { if (old_friend.bot || old_friend.type != FriendType.Normal) { return AddContactOutcome.AlreadyContact; } if (SContacts.sharedGroups(old_friend).Count > 0) { return AddContactOutcome.RemoveRefused; } string removed = SContacts.removeContact(old_friend, false, out _); if (removed != "ok") { return removed == "blocked" ? AddContactOutcome.RemoveRefused : AddContactOutcome.RemoveFailed; } } else { return AddContactOutcome.AlreadyContact; }';
  const TAIL = 'return friend == null && addAgain != null ? AddContactOutcome.RemoveFailed : AddContactOutcome.Sent;';
  const pdAt = core.indexOf(PD);
  const pdSpan = pdAt >= 0 ? spanAt(core, pdAt + PD.length - 1) : null;
  const pending = pdSpan ? norm(core.slice(pdAt, pdSpan[1])) : '';
  const afterPending = pdSpan ? norm(core.slice(pdSpan[1], pdSpan[1] + 1100)) : '';
  const b3 = {
    tryStartOnce: count(CNP, 'SAddAgain.tryStart(') === 1 && count(onReq, 'SAddAgain.tryStart(') === 1,
    insideAlready: count(alreadyBlock, 'SAddAgain.tryStart(this, recipient_address_string, outcome)') === 1 && count(onReq, ALREADY) === 1,
    beforeAlert: alreadyBlock.indexOf('SAddAgain.tryStart(') > 0 && alreadyBlock.indexOf('SAddAgain.tryStart(') < alreadyBlock.indexOf('displaySpixiAlert(')
      && alreadyBlock.indexOf('SAddAgain.tryStart(') < alreadyBlock.indexOf('"onRequestResult"'),
    exactBlock: alreadyBlock === WANT_ALREADY,
    otherOutcomes: count(onReq, 'SAddAgain') === 1,
    forgetFirst: norm(body(CNP, ACB_SIG)).startsWith('{ SAddAgain.forgetOffer(page); try {') && count(acb, 'SAddAgain.forgetOffer(page);') === 1,
    offerOnce: count(acb, 'SAddAgain.offerWord(page, known, routing.ToString())') === 1 && count(acb, 'SAddAgain') === 2 && count(acb, /string offer = SAddAgain\.offerWord\(page, known, routing\.ToString\(\)\);/g) === 1,
    sixTwice: count(acb, '"onKnownAddress", "contact"') === 4 && count(acb, ', offer);') === 2 && count(acb, SIX_PHOTO) === 1 && count(acb, SIX_PLAIN) === 1,
    sixOnlyWithOffer: count(acb, /(?:photoArg|""), offer\);/g) === 2 && acb.split(', offer);').every((_, i, a) => i === a.length - 1 || /if \(offer\.Length > 0\) \{ Utils\.sendUiCommand\([^;]*$/.test(a[i])),
    todayFive: count(acb, FIVE) === 1, todayFour: count(acb, FOUR) === 1,
    offerTokens: count(acb, /\boffer\b/g) === 5,
    coreSig: count(CNP, CORE_SIG) === 1 && count(core, /\baddAgain\b/g) === 3 && count(CNP, /\baddAgain\b/g) === 4,
    pendingIsBase: pending === BASE_PENDING && count(core, PD) === 1,
    againBranch: afterPending.startsWith(AGAIN_BRANCH),
    guardFirst: afterPending.indexOf('old_friend.bot || old_friend.type != FriendType.Normal') > 0 && afterPending.indexOf('old_friend.bot || old_friend.type != FriendType.Normal') < afterPending.indexOf('SContacts.sharedGroups(')
      && count(core, 'old_friend.bot || old_friend.type != FriendType.Normal') === 1,
    sharedBeforeRemove: afterPending.indexOf('SContacts.sharedGroups(') > 0 && afterPending.indexOf('SContacts.sharedGroups(') < afterPending.indexOf('SContacts.removeContact('),
    blockedMap: count(core, 'removed == "blocked" ? AddContactOutcome.RemoveRefused : AddContactOutcome.RemoveFailed') === 1 && count(core, '"blocked"') === 1,
    tailTernary: norm(core).endsWith(TAIL + ' }') && count(core, TAIL) === 1 && count(core, 'return AddContactOutcome.Sent;') === 0 && count(core, 'AddContactOutcome.Sent') === 1,
    offPathSent: TAIL.startsWith('return friend == null && addAgain != null ? ') && TAIL.endsWith(': AddContactOutcome.Sent;'),
    sharedOnce: count(core, 'SContacts.sharedGroups(') === 1 && count(CNP, 'sharedGroups(') === 1,
    removeOnce: count(core, 'SContacts.removeContact(') === 1 && count(CNP, 'removeContact(') === 1 && count(core, 'string removed = SContacts.removeContact(old_friend, false, out _);') === 1 && count(core, 'removed != "ok"') === 1,
    removeFriendOnce: count(core, 'FriendList.removeFriend(') === 1 && count(CNP, 'FriendList.removeFriend(') === 1,
    refuseOnce: count(core, 'AddContactOutcome.RemoveRefused') === 2 && count(core, 'AddContactOutcome.RemoveFailed') === 2,
    elseAlready: afterPending.endsWith('else { return AddContactOutcome.AlreadyContact; }') || afterPending.includes('else { return AddContactOutcome.AlreadyContact; } } contactName'),
    enumLast: count(CNP, 'public enum AddContactOutcome { Sent, InvalidAddress, SelfAddress, AlreadyContact, RemoveRefused, RemoveFailed }') === 1,
  };
  row('b3', 'ContactNewPage: onRequest calls SAddAgain.tryStart only inside the AlreadyContact branch and before the alert; answerCheckAddress starts with forgetOffer, composes the offer by SAddAgain.offerWord(page, known, routing.ToString()), sends the 6-argument form only when offer.Length > 0 and keeps today\'s 4- and 5-argument calls; addContactCore keeps the pendingDeletion branch as the BASE text and adds a separate else-if for the add-again entry: sharedGroups check (RemoveRefused) BEFORE removeContact(old_friend, false, ...) (RemoveFailed unless "ok"), then the base add tail', b3);

  /* ───────────── b4 SAddAgain.cs ───────────── */
  const afl = body(SF, 'public static class AddAgainFlags');
  const sa = norm(SA), ar = norm(AR);
  /* SAddAgain.cs held WHOLE: the comment-stripped text, white space collapsed (SHA-256, the way b2 holds HomePage); the members then word for word, so a red row names the member */
  const SA_SHA = 'd1f5ad271e139fba49071a9c0f80f6998b8f1d37c213ae55eaabc7a2f4650978';
  const M_OFFERWORD = 'public static string offerWord(SpixiContentPage page, Friend known, string routing) { string word = AddAgainRules.offerWord(AddAgainFlags.On, snapshot(known)); AddAgainRules.noteOffer(page, word.Length > 0 ? routing : ""); return word; }';
  const M_FORGET = 'public static void forgetOffer(SpixiContentPage page) => AddAgainRules.noteOffer(page, "");';
  const M_TRYSTART = 'public static bool tryStart(SpixiContentPage page, string address, ContactNewPage.AddContactOutcome outcome) => AddAgainRules.tryStart(AddAgainFlags.On, outcome == ContactNewPage.AddContactOutcome.AlreadyContact, page, address, new Effects(page));';
  const M_SNAPSHOT = 'private static AddAgainContact? snapshot(Friend? f) => f == null ? null : new AddAgainContact(f, (int)f.type, f.bot, f.approved, (int)f.state, f.pendingDeletion, f.nickname, f.walletAddress?.ToString() ?? "");';
  const M_RUN = 'public AddAgainRules.RunResult run(object entry, string address) { Friend old = (Friend)entry; SingleChatPage? chat = Utils.getChatPage(old); ContactNewPage.AddContactOutcome outcome = ContactNewPage.AddContactOutcome.RemoveFailed; try { outcome = ContactNewPage.addContactCore(address, out sentName, old); } finally { bool gone = true; try { gone = !ReferenceEquals(FriendList.getFriend(old.walletAddress), old); } catch (Exception) { } if (chat != null && gone) { try { chat.popPageAsync(); } catch (Exception) { } } } return outcome switch { ContactNewPage.AddContactOutcome.Sent => AddAgainRules.RunResult.Sent, ContactNewPage.AddContactOutcome.RemoveRefused => AddAgainRules.RunResult.Refused, ContactNewPage.AddContactOutcome.RemoveFailed => AddAgainRules.RunResult.Failed, _ => AddAgainRules.RunResult.Moved, }; }';
  const M_ANSWER = 'public void answer(AddAgainRules.Answer a, string message) { if (a == AddAgainRules.Answer.Sent) { if (page is ContactNewPage cnp) cnp.finishSent(sentName); else Utils.sendUiCommand(page, "onRequestResult", "1", ""); return; } if (a == AddAgainRules.Answer.Group) page.displaySpixiAlert("", message, SpixiLocalization._SL("global-dialog-ok")); Utils.sendUiCommand(page, "onRequestResult", "0", message); }';
  const runBody = body(SA, 'public AddAgainRules.RunResult run(object entry, string address)');
  const runN = norm(runBody);
  const b4 = {
    whole: sha(sa) === SA_SHA,
    offerWord: count(sa, M_OFFERWORD) === 1 && count(sa, 'AddAgainFlags.On') === 2,
    forgetOffer: count(sa, M_FORGET) === 1,
    tryStart: count(sa, M_TRYSTART) === 1,
    snapshot: count(sa, M_SNAPSHOT) === 1,
    runMember: count(sa, M_RUN) === 1,
    chatBeforeCore: runN.indexOf('Utils.getChatPage(old)') > 0 && runN.indexOf('Utils.getChatPage(old)') < runN.indexOf('try {') && runN.indexOf('try {') < runN.indexOf('ContactNewPage.addContactCore(') && count(sa, 'Utils.getChatPage(') === 1,
    coreInTry: count(runN, 'try { outcome = ContactNewPage.addContactCore(address, out sentName, old); } finally {') === 1 && count(sa, 'addContactCore(') === 1
      && count(runN, 'ContactNewPage.AddContactOutcome outcome = ContactNewPage.AddContactOutcome.RemoveFailed;') === 1,
    popInFinally: count(sa, '.popPageAsync(') === 1 && runN.indexOf('finally {') > runN.indexOf('addContactCore(') && runN.indexOf('gone = !ReferenceEquals(FriendList.getFriend(old.walletAddress), old)') > runN.indexOf('finally {')
      && runN.indexOf('if (chat != null && gone)') > runN.indexOf('gone = !ReferenceEquals(') && runN.indexOf('.popPageAsync(') > runN.indexOf('if (chat != null && gone)') && runN.indexOf('.popPageAsync(') < runN.indexOf('return outcome switch')
      && count(runN, 'bool gone = true;') === 1,
    answerMember: count(sa, M_ANSWER) === 1 && count(sa, 'displaySpixiAlert(') === 1,
    confirm: count(sa, 'public Task<bool> confirm(string title, string text, string ok) => SConfirm.askAsync(page, SafetyRules.ConfirmVerb.RemoveContact, title, text, ok);') === 1
      && count(sa, 'ConfirmVerb.') === 1 && count(sa, 'SConfirm.') === 1,
    find: count(sa, 'public AddAgainContact? find(string address) => snapshot(FriendList.getFriend(new ExtendedAddress(address).RoutingAddress));') === 1 && count(sa, /\bFriendList\./g) === 2,
    onlyCore: count(sa, 'addContactCore(') === 1 && !/removeFriend|addFriend|sendContactRequest|\.save\(|removeContact/.test(sa),
    noFriendWrite: !/\b(?:f|entry|friend|known|old_friend|old)\s*\.\s*\w+\s*(?:=(?!=)|\+=|-=|\+\+|--)/.test(sa) && !/\b(?:Entry|Friend)\s*\.\s*\w+\s*=(?!=)/.test(ar),
    noHandshakeNames: !FORBIDDEN.test(SA) && !FORBIDDEN.test(AR) && !FORBIDDEN.test(RU) && !FORBIDDEN.test(afl) && !FORBIDDEN.test(CNP) && !FORBIDDEN.test(norm(lineAt ? lineAt[0] : '')),
    oneLoggingCall: count(SA, /\bLogging\s*\./g) === 1 && count(sa, 'public void log(string line) => IXICore.Meta.Logging.info(line);') === 1,
    logFromRules: count(AR, 'fx.log(') === 1 && count(ar, 'fx.log(logLine(r));') === 1 && !/\bLogging\s*\./.test(AR),
    readsOnly: count(sa, '(int)f.state') === 1 && count(sa, 'f.pendingDeletion') === 1,
    answersOnly: count(sa, 'Utils.sendUiCommand(page, "onRequestResult", ') === 2 && count(sa, 'sendUiCommand(') === 2,
    nameInUiCommandOnly: count(sa, 'cnp.finishSent(sentName)') === 1,
  };
  row('b4', 'SAddAgain.cs held whole (comment-stripped text, SHA-256) and member by member: offerWord and forgetOffer note the page offer, tryStart passes the page, snapshot reads the stored contact (type, bot, approved, state, pendingDeletion, nickname, address), run resolves the chat page BEFORE addContactCore and pops it only when the old entry is gone (inside a finally, also after a throw), answer (Sent: finishSent or "1"; Group: the 3-argument alert then "0"; else "0" with the message); confirm is SConfirm.askAsync with ConfirmVerb.RemoveContact; find is FriendList.getFriend of the routing address; no write of a Friend field or handshake name; one Logging call', b4);

  /* ───────────── b5 the switch ───────────── */
  const init = body(SF, 'public static void init()');
  const iCall = SF.indexOf('AddAgainFlags.read();');
  const ifDepth = (() => { let d = 0; for (const l of SF.slice(0, Math.max(iCall, 0)).split('\n')) { const s = l.trim(); if (/^#if\b/.test(s)) d++; else if (/^#endif\b/.test(s)) d--; } return d; })();
  const cs = [];
  const walk = (d) => { for (const e of readDir(join(root, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'bin' && e.name !== 'obj' && e.name !== 'node_modules') walk(p); } else if (e.name.endsWith('.cs')) cs.push(p); } };
  walk('Spixi');
  const code = Object.fromEntries(cs.map((f) => [f, rd(f)]));
  const withLit = cs.filter((f) => code[f].includes('"flagAddAgain"')).sort();
  /* honesttick round 1 fix: the new OpenFailFlags.OnKey must not satisfy this row. A file names the key by `AddAgainFlags . OnKey` (qualified, white space allowed) or by a bare `OnKey`; a bare
     `OnKey` counts in SpixiFlags.cs only INSIDE the AddAgainFlags block (`afl`), and in another file only when it is not the tail of another qualifier (`Other.OnKey`; each match is read with its qualifier). avatarheal: the file with the class AvatarHealFlags has a key of its own. */
  const namesKey = (f) => /\bAddAgainFlags\s*\.\s*OnKey\b/.test(code[f])
    || (/public static class AvatarHealFlags\b/.test(code[f]) ? false : f === SF_F ? /\bOnKey\b/.test(afl) : [...code[f].matchAll(/\b(\w+)\s*\.\s*OnKey\b|\bOnKey\b/g)].some((m) => m[1] === undefined || m[1] === 'AddAgainFlags'));
  const withName = cs.filter(namesKey).sort();
  const writers = cs.filter((f) => /\b(?:Set|Remove)\s*\([^;]*(?:\bOnKey\b|"flagAddAgain")/.test(code[f])).sort();
  const rowsText = norm((/Rows = \{([\s\S]*?)\};/.exec(RU) || ['', ''])[1]);
  const b5 = {
    blockOnce: count(SF, 'public static class AddAgainFlags') === 1 && afl.length > 0,
    keyOnce: same(withLit, [SF_F]) && count(SF, '"flagAddAgain"') === 1 && count(afl, 'public const string OnKey = "flagAddAgain";') === 1,
    defaultOn: count(afl, 'public static bool On { get; private set; } = true;') === 1,
    rule: count(afl, 'On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1));') === 1 && count(afl, /Preferences\.Default\.Get\(/g) === 2,
    oneLine: count(afl, 'Logging.info(flagsLine(On))') === 1 && count(afl, 'public static string flagsLine(bool on) => "[FLAGS] addagain on=" + (on ? 1 : 0);') === 1,
    readOnce: count(SF, 'AddAgainFlags.read();') === 1 && count(init, 'AddAgainFlags.read();') === 1 && cs.every((f) => f === SF_F || !/AddAgainFlags\s*\.\s*read\b/.test(code[f])),
    afterUnobserved: norm(init).startsWith('{ UnobservedFlags.read(); AddAgainFlags.read();'),
    outsideIf: iCall > 0 && ifDepth === 0 && !/#if|#else|#elif/.test(init.slice(0, init.indexOf('AddAgainFlags.read();'))),
    namedTwoFiles: same(withName, [SF_F, RU_F].sort()),
    noWriter: writers.length === 0,
    /* honesttick re-base: the tenth row ("openfail", OpenFailFlags.OnKey) follows addagain; the key names rowsEnd / nineRows stay (the rule is unchanged) */
    /* train7 re-base: then the eleventh row ("pushrow", PushRowFlags.OnKey) of fixb7 (the rule is unchanged) */
    rowsEnd: rowsText.endsWith('("netpause", NetPauseFlags.PauseKey), ("addagain", AddAgainFlags.OnKey), ("openfail", OpenFailFlags.OnKey), ("pushrow", PushRowFlags.OnKey), ("agentlook", AgentLookFlags.OnKey), ("agentformat", AgentFormatFlags.OnKey), ("agentfield", AgentFieldFlags.OnKey), ("everythread", EveryThreadFlags.OnKey), ("agentthreads", AgentThreadFlags.OnKey), ("phonefont", PhoneFontFlags.OnKey), ("seennow", SeenNowFlags.Key), ("agentwork", AgentWorkFlags.WorkKey), ("albumgeo", AlbumGeoFlags.Key), ("avatarheal", AvatarHealFlags.OnKey)') && count(rowsText, '("addagain"') === 1,
    nineRows: count(rowsText, /\("[a-z0-9]+", /g) === 21,
  };
  row('b5', 'SpixiFlags.cs: the AddAgainFlags block (flagAddAgain, default ON, S16PassRules.effectiveFlag, one [FLAGS] line), read once in init right after UnobservedFlags.read(); SwitchRowRules.Rows ends with netpause, addagain, pushrow', b5);

  /* ───────────── b6 the word ───────────── */
  const hits = [];
  const TEXT = /\.(?:cs|xaml|js|mjs|html|css|json|txt|csproj|xml|svg)$/;
  const scan = (dir, deep) => {
    for (const e of readDir(join(root, dir), { withFileTypes: true })) {
      const p = dir + '/' + e.name;
      if (/renewkeys/i.test(e.name)) hits.push('name ' + p);
      if (e.isDirectory()) { if (deep && e.name !== 'bin' && e.name !== 'obj' && e.name !== 'node_modules') scan(p, deep); }
      else if (TEXT.test(e.name) && /renewkeys/i.test(raw(p))) hits.push('text ' + p);
    }
  };
  scan('Spixi', true);
  scan('src', true);
  const b6 = { none: hits.length === 0 };
  row('b6', 'the word renewkeys (any case) is in no file name and no text of app code (Spixi/**, the built shells and language files, src/**); only docs and scripts/pins-renewkeys hold it' + (hits.length ? ' ' + JSON.stringify(hits.slice(0, 5)) : ''), b6);

  /* ───────────── b7 the harness ───────────── */
  const proj = raw(CSPROJ);
  const usings = [...AR.matchAll(/^\s*using\s+([\w.]+);/gm)].map((m) => m[1]);
  const b7 = {
    compiled: count(proj, '<Compile Include="../../Spixi/Utils/AddAgainRules.cs" />') === 1 && !/<Compile Include="[^"]*SAddAgain\.cs"/.test(proj),
    tests: existsSync(join(root, 'scripts/csh/AddAgainRulesTests.cs')) && /\[TestClass\]\s*public class AddAgainRulesTests/.test(raw('scripts/csh/AddAgainRulesTests.cs')),
    usings: same(usings, ['System', 'System.Runtime.CompilerServices', 'System.Threading', 'System.Threading.Tasks']),
    pure: !/Microsoft\.Maui|IXICore|\bPreferences\s*\.|\bLogging\s*\./.test(AR),
  };
  row('b7', 'the harness compiles AddAgainRules.cs once (not SAddAgain.cs) with AddAgainRulesTests; the rules file is pure (System usings only, no MAUI, Core, Preferences or Logging)', b7);
}

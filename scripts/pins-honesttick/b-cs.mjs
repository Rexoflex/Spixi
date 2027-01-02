/* ==== honesttick b-cs — a message that Core could not decrypt: the C# text (SOURCE TEXT; comment-stripped, brace-matched bodies) ====
 * The rule runs in the C# harness (scripts/csh/OpenFailRulesTests.cs: every row of the state table, the sender order, the id shape and
 * isReservedId, the readable-copy sequence, the log line, the switch and the tenth row; SwitchRowTests for the ten rows). The notice chip
 * runs in scripts/pins-honesttick/a-shell.mjs (the built shells). This module pins what neither reaches: the glue OpenFail.cs, the one
 * call in StreamProcessor.receiveData and the one line of SingleChatPage (the real build compiles them only), and what the batch does
 * NOT add.
 *   b1 the call       — StreamProcessor.cs has exactly 1,801 lines; `OpenFail` stands once in it, on ONE line:
 *                       `if (OpenFail.take(rdr, fireLocalNotification, alert)) { return rdr; }`, inside receiveData, after base.receiveData,
 *                       DIRECTLY after the null-payload return block and DIRECTLY before `int channel = spixi_message.channel;` (so before
 *                       the switch and before every `addMessageWithType(message.id`); with that line taken out, the comment-stripped,
 *                       white-space-collapsed code of the file hashes to the base (a comment may change, no code).
 *   b2 the glue       — OpenFail.take: (switch) the first statement is `if (!OpenFailFlags.On) return false;`; (test) the failure test is
 *                       exactly decryptFailed(rdr.streamMessage.encryptionType != StreamMessageEncryptionCode.none, …originalData != null)
 *                       in its OWN try whose catch returns false; (only the test falls back) no `return false` after it; (no notice on a
 *                       throw) the sender, the type and decide stand in a second try whose catch sets `o = default` (no notice, the
 *                       method still returns true and logs notice=0); (house) the sender's contact test is
 *                       the house rule (type Normal, approved, state Approved; bot; groupSenderAddress); (newest) newestIsNotice is true only for a
 *                       `lastMessage is { } lm` that is a FriendMessageType.standard row, not a local sender, whose id is the notice shape
 *                       (SystemLineRules.isOpenFailNoticeId(lm.id)) — round 1 fix: a peer can put a notice-shaped id on a request, a file, an
 *                       invite or a reaction; (written) `written = <the one addMessageWithType call> != null;` — round 1 fix: the call returns
 *                       null without a throw when the contact is gone or the id collides, and only a row that was stored counts as written; (receipt) wantsReceipt is
 *                       rdr.streamMessage.requireRcvConfirmation; (end) the log line in a try, then `return true;`; decryptFailed in OpenFailRules is
 *                       `encrypted && !decrypted`. OpenFail.cs is also held WHOLE (comment-stripped, white space collapsed, SHA-256): a red
 *                       `whole` with every other key green = an edit between the members.
 *   b3 the notice     — the ONE SPIXI.Meta.Node.addMessageWithType( of OpenFail.cs: inside `if (o.Notice)` and a try, the id
 *                       OpenFailRules.noticeId(RandomNumberGenerator.GetBytes(8)), FriendMessageType.standard, the friend's wallet
 *                       address, channel 0, the native text `SPIXI.Lang.SpixiLocalization._SL("chat-open-failed") ?? "A message could not be opened."`,
 *                       not a local sender, no group sender, timestamp 0, fireLocalNotification, alert; OpenFail.cs holds no
 *                       sendReceivedConfirmation, no msgRead, no sendSpixiMessage and no message id of the packet (its one `.id` is
 *                       lm.id, the id of the newest stored row) — firstrow re-base: but for the ONE read OpenFailRules.coreOwnId(rdr.streamMessage.id),
 *                       the last argument of decide (a yes or no; the id itself is stored, sent and logged nowhere).
 *   b4 the read line  — SingleChatPage.xaml.cs has exactly 10,670 lines; inside updateMessageReadStatus the sendsReadReceipt line is
 *                       `… UnreadRule.isAddedToGroupLineId(message.id) || SystemLineRules.isOpenFailNoticeId(message.id)))`, once; with the
 *                       added `|| SystemLineRules.isOpenFailNoticeId(message.id)` taken out the file hashes to the base (exact text).
 *   b5 reserved ids   — SystemLineRules: isReservedId = `(id != null && id.Length == 1) || isOpenFailNoticeId(id)`, isOpenFailNoticeId =
 *                       length 9 and [0] == 8; UnreadRule.cs is the base file (exact text: the notice counts as unread and notifies).
 *   b6 the switch     — SpixiFlags.cs: the OpenFailFlags block word for word (flagOpenFail, default true, S16PassRules.effectiveFlag over
 *                       the dev mode and Get(OnKey, 1), a throwing store = ON, ONE [FLAGS] line `[FLAGS] openfail on=0|1`), the literal
 *                       "flagOpenFail" in no other C# file, `OpenFailFlags.read();` once in Spixi/** and right after `AddAgainFlags.read();`
 *                       in init, outside every #if; with the block and that line taken out the file hashes to the base;
 *                       OpenFailFlags.On is read only by OpenFail.cs; no C# file writes the key; SwitchRowRules.Rows ends with
 *                       ("addagain", …), ("openfail", OpenFailFlags.OnKey), ten pairs, and with that pair taken out the file hashes to the
 *                       base; NetPauseFlags.rowAbsent is unchanged (1 for this key).
 *                       train7 re-base: "the base" of both hashes = the fixb7 files (the block ends at the PushRowFlags head); the
 *                       table ends with openfail, then pushrow of fixb7 (eleven pairs); rowAbsent = the fixb7 text. Every rule is unchanged.
 *   b7 the log lines  — OpenFail.cs has exactly two Logging calls: `IXICore.Meta.Logging.warn("[OPENFAIL] the notice was not written (" +
 *                       e.GetType().Name + ")")` and `IXICore.Meta.Logging.info(OpenFailRules.logLine(written, o.CoreReceipt))`; OpenFailRules.logLine
 *                       is the fixed words with `(notice ? 1 : 0)` and `(coreReceipt ? 1 : 0)` only; no Logging call in OpenFailRules.cs.
 *   b8 frozen bridge  — no `ixian:`, no sendUiCommand / executeUiCommand, no "spixi." in OpenFail.cs, OpenFailRules.cs, SystemLineRules.cs or
 *                       the OpenFailFlags block (the other C# files of the batch are held by their base hashes in b1 / b4 / b6).
 *   b9 the words      — each of the 14 Spixi/Resources/Raw/lang/*.txt holds `chat-open-failed = <the ruled words>` once (the words of the
 *                       contract, in the file's own apostrophe), and with that line taken out the file hashes to the base.
 *   b10 the word      — the word `honesttick` (any case) is in no file NAME and no text of app code: Spixi/** and src/** (text files).
 *   b12 Core's premise — (round 1 fix) when the sibling `../Ixian-Core` stands: in StreamMessage.decrypt the ONE assignment `originalData = data;` is
 *                       inside the branch `if (decrypted_data != null)` (the else path returns false), and no other line of every .cs of Ixian-Core
 *                       (outside UnitTests) or of every .cs of Spixi assigns originalData (the declaration `= null` apart; no ref / out). This is the
 *                       SAFE half of the premise of the failure test of b2: no writer outside the success branch, so a packet that failed is never
 *                       read as decrypted. Round 2 limit: it does NOT hold the other half (every readable encrypted packet reaches the app with
 *                       originalData set): a second success exit in decrypt, a decrypt in receiveData that writes `data` itself, a re-built
 *                       StreamMessage or a condition inside the branch are not seen (Core is BE-only; Core ask OPENFAIL-4). Absent Core: the
 *                       row passes and says so.
 *   b11 the harness   — csh.csproj compiles OpenFailRules.cs once and not OpenFail.cs; OpenFailRulesTests.cs is a [TestClass]; OpenFailRules.cs
 *                       is pure (no using directive; no MAUI, Core, Preferences, Logging, Friend or Node).
 * LIMITS (a source-text pin states them in its first version, #1735): OpenFail.cs, StreamProcessor.cs, SingleChatPage.xaml.cs and
 *   SpixiFlags.cs are compiled by the real build only (⚠ UNCOMPILED here); this holds the comment-stripped TEXT, not the compiled code: a
 *   shadow type, an alias, a #define, a reflection call, a call reached through another member, or an overload the compiler picks is not
 *   seen. Core's side: b12 holds the TEXT of the premise (that originalData is set only by a successful decrypt) when the sibling Ixian-Core tree stands (read at
 *   097341a; Core is BE-only, the row only reads it: it sees an assignment by name, not a write through an element, a reflection
 *   call or a serializer; the receipt switch is not pinned). The base hashes (b1, b4, b5, b6, b9) are of the base commit 0152059d (UTF-8, CRLF to LF): a later
 *   intended change of one of those files re-makes its hash; a line moved with its text kept is seen by b1's code hash only when it moves
 *   code. b8 reads names in the text, not names built at run time. b10 reads names and text, not binary files.
 * Deliberate breaks (#802): scripts/pins-honesttick/breaks-b.mjs. */
import { createHash } from 'node:crypto';
import { agentBack, threadsBack } from '../pins-ag1/undo.mjs';   // takes the agent chat's hooks out (exact texts), so the base hash stays; pins-ag1/a-cs holds them

const SP_LINES = 1501, SCP_LINES = 9723;
const BASE = {
  /* SHA-256 of norm(stripCode(git show 0152059d:Spixi/Network/StreamProcessor.cs)) — the code, comments stripped, white space collapsed */
  spCode: '6760d88bf7ca0da4cf10e3123f3e65b9a8ea356b8efc251b7af78d6b1ab0fb03',   /* made again after its diff: a change of one chat is one push of its row */   /* re-based by lean3 after its diff: one push of the header picture for a contact and a private group; was 4bd8e006b647… */   /* re-based after its diff: the album named in the first push, Save all and Share, an own block of code */   /* re-based by revfix13 (P179) after its diff: one line, the answer to a request is noted before its write; was dd2e95cd6185… · re-based by revfix12 (P172) after `git diff 03c70198`: six log lines hold the type of an exception; was e00a5f5f7f88… */
  scp: '75737a6e9d2d4652a04fdaa0246b50be9a71394ebf75c70eff6578c386d9e04a',   /* made again after its diff: one comment; token-equal says EQUAL */   /* re-based after its diff: the name of a member comes from SMemberName.orContact */   /* re-based after its diff: the amount, the fee and the other side of a payment come from one rule */   /* re-based after its diff: blocks that stood two or three times stand one time, members with no caller are gone */   /* re-based after its diff: the automatic download of a photo asks its own setting and not the one for pictures from the web */   /* clean10: re-based after a look at the diff: comments of the file only (token-equal says EQUAL), so the line count is new too; was 9e743eb7462b… */   /* re-based after its diff: the album named in the first push, Save all and Share, an own block of code */   /* re-based (small2, P180) after its diff: a photo Save with its answer on each platform, the word requestAnswer; was caa2bd8c0e43… */   /* re-based by revfix13 (P179) after its diff: updateRequestFundsStatus (one new statement, one written shorter); was ba5254fb982f… · re-based by revfix12 (P172) after `git diff 03c70198`: the seen gate (SingleChatPage.Seen.cs), five log lines; was 2f7b86d53a94… */
  unread: 'e3343d4386309c89b4e7414a6ef18e1f0669345749e8e2b25c70a8977ed11918',   // re-based by clean6: comments only (token-equal says EQUAL)
  /* train7 re-base (merge train 7: honesttick, then fixb7): the two files of b6 with this batch's text taken out = the fixb7 files
   * (SHA-256 of `git show origin/work/fixb7:<file>`, a8f41f45); was 7e3372d47de9… and 361e9cfb81ce… (the 0152059d files); rule unchanged */
  flags: '28b1d39de6f3ab65fa064758cf2c05cf848a7908fb2bab688a8038082c45e17d',   /* re-based by clean13: comments only; token-equal says EQUAL (was 2ba13a4d7326…) */   /* re-based by train13: the head comment and two comment lines; token-equal says EQUAL (was 908452d220a0…) */   /* re-based after its diff: one line, `AlbumGeoFlags.read();` */   // re-based by syncfix (P175) after its diff: one line in init and the block ProofStartFlags at the end; before it 2e6d5ad66af3…; earlier: applockoff re-base (ruling 2558), after `git diff e8b9ac15 -- Spixi/Utils/SpixiFlags.cs`: 8 lines added, 7 removed, all in place, no #if = the App lock switch only (its key comment, its property comment, its local `da = 0`, its read `Get(DefaultAppLockOnKey, 0)`, its compute `DefaultsRules.appLockSwitch(dev, da)`) and the catch comment; was 5cab75613ab5…; rule unchanged.
  rows: '445366c795de24f45dd7ccc52e76f3af83f9c7d81069683b0d61693315613da7',   /* re-based after its diff: the album named in the first push, Save all and Share, an own block of code */
};
/* revfix1 re-base (#2877): id-id, ja-jp, lt-lt, ru-ru, sr-sp hold 19 corrected texts; with the old ones of pins-revfix1/old-texts.json put back each file gives its old hash.
   texts1 re-base (#2921): the 13 translations hold 192 changed native texts; with the 180 old texts put back and the 12 new lines taken out each file gives its hash of before */
/* revfix4 re-base (#3054): each file has the line notification-payment-message in the place of notification-payment-received; no other line changed. */
/* revfix13 re-base (P179): each file has one new line, wallet-send-noanswer-text (pins-revfix13/a-cs r4 holds its words); no other line changed. */
/* revfix8 re-base: seven texts changed and one to three new lines per file (pins-revfix8/a-texts holds them; old-texts.json there has the old ones). */
const LANG_BASE = {
  'cn-cn': '842e6e4384d4a2da6ffd5d49a264ac90179b75d8b1f696623774a2e260628bb0',
  'de-de': 'f88b182180a4fa97d548996e80b0094f62950527e7774dadd0c36a4da6949ae5',
  'en-us': 'e04d2c9cfcfebe4581eb95cf8faea2013b9c852f23d2bdcde90140294478bb99',
  'es-co': 'f2d81cb142879b9e56f34294c90102251df25b67e5bd2b2dc89a091366903b42',
  'fr-fr': '549e7bc7f1cac843998e7227a9946e2ecaf92ffabf2779e515656b39c6eca411',
  'id-id': '2c0cfa73a51684e917ef3b127bb6f05f383913cc4c9db8448eedb19832538ccd',
  'it-it': 'a46bdcecf6fe90c97dc1373291e98697f308c69b326b56acdb8a8d64243b680e',
  'ja-jp': '781c67441bbcdb732683f03e712440b8aabb370999393ae1cb97e539ed8a0f5e',
  'lt-lt': 'ac6f617ff90039dc7f07db7f03543d2fe20b92bf7cc663d2dd28c8d676fe69b9',
  'pt-br': '83d5952e978e39fd09cd7ed2639d825a0afef8f432f4ad96875398199782c97f',
  'ru-ru': '08beb2861e74efd7e20564e5ab56f5759cf294aaf4dc3722304b097cf5eca241',
  'sl-si': '168230c96cc3d0563d89ce6287593e85873b77cb98e74582988f36293c9b0069',
  'sq-al': 'cb358859f158f2e6e9c20b064784cd0bba529126617c6349f84958e717ca2c2e',
  'sr-sp': '568a9ca6ba600914db8f8573cf33f4cf3618e267d92d2fadd9d8585f89b30f1e',
};
const WORDS = {
  'en-us': 'A message could not be opened.', 'de-de': 'Eine Nachricht konnte nicht geöffnet werden.', 'fr-fr': 'Un message n’a pas pu être ouvert.',
  'es-co': 'No se pudo abrir un mensaje.', 'it-it': 'Non è stato possibile aprire un messaggio.', 'pt-br': 'Não foi possível abrir uma mensagem.',
  'ru-ru': 'Не удалось открыть сообщение.', 'cn-cn': '有一条消息无法打开。', 'ja-jp': 'メッセージを開けませんでした。', 'id-id': 'Sebuah pesan tidak dapat dibuka.',
  'lt-lt': 'Žinutės atidaryti nepavyko.', 'sl-si': 'Sporočila ni bilo mogoče odpreti.', 'sq-al': 'Një mesazh nuk mund të hapej.', 'sr-sp': 'Poruka nije mogla da se otvori.',
};
/* OpenFail.cs, comment-stripped and white space collapsed (re-made when the file is changed on purpose) */
/* round 1 fix: re-made after the `written = … != null;` merge, the newest-row type and local-sender test, and the head comment */
/* firstrow re-base: re-made after the last argument of decide, OpenFailRules.coreOwnId(rdr.streamMessage.id); was 6760205c5180… */
const OF_SHA = 'c8580b86be30b2a8663ba61508edb6c70a245e3c728ae991571cb38f9b56934d';

export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, existsSync, join } = h;
  const T = '★ honesttick ';
  const raw = (f) => readFileSync(join(root, f), 'utf8');
  const rd = (f) => stripCode(raw(f));
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const count = (t, s) => (typeof s === 'string' ? t.split(s).length - 1 : (t.match(s) || []).length);
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const row = (id, text, keys) => ok(F(keys).length === 0, T + id + ' ' + text + ' — failing: ' + JSON.stringify(F(keys)));
  const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const lines = (t) => count(t, '\n');
  /* the brace-matched body from the first `{` at or after the signature (string and char literals skipped); '' when absent */
  const body = (t, sig, from = 0) => {
    const i = t.indexOf(sig, from); if (i < 0) return '';
    const o = t.indexOf('{', i + sig.length - 1); if (o < 0) return '';
    let d = 0;
    for (let k = o; k < t.length; k++) {
      const c = t[k];
      if (c === '"' || c === "'") { k++; while (k < t.length && t[k] !== c) { if (t[k] === '\\') k++; k++; } continue; }
      if (c === '{') d++; else if (c === '}' && --d === 0) return t.slice(o, k + 1);
    }
    return '';
  };

  const SP_F = 'Spixi/Network/StreamProcessor.cs', SCP_F = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', OF_F = 'Spixi/Utils/OpenFail.cs', OR_F = 'Spixi/Utils/OpenFailRules.cs';
  const SL_F = 'Spixi/Utils/SystemLineRules.cs', UR_F = 'Spixi/Utils/UnreadRule.cs', SF_F = 'Spixi/Utils/SpixiFlags.cs', RU_F = 'Spixi/Utils/SwitchRowRules.cs';
  const OF = existsSync(join(root, OF_F)) ? rd(OF_F) : '', OR = existsSync(join(root, OR_F)) ? rd(OR_F) : '';
  const of = norm(OF), or = norm(OR);

  /* ───────────── b1 the call ───────────── */
  const spRaw = raw(SP_F), SP = stripCode(spRaw);
  const CALL = 'if (OpenFail.take(rdr, fireLocalNotification, alert)) { return rdr; }';
  const CALL_RE = /^ *if \(OpenFail\.take\(rdr, fireLocalNotification, alert\)\) \{ return rdr; \}\n/m;
  const RD_SIG = 'private ReceiveDataResponse? receive(byte[] bytes, RemoteEndpoint endpoint, bool fireLocalNotification, bool alert)';   // re-based (small2): receiveData stands in StreamProcessor.PushServer.cs and calls this body
  const rdBody = body(SP, RD_SIG);
  const rdN = norm(rdBody);
  const PLACE = 'Logging.warn("receiveData: the SpixiMessage payload is null. The message is ignored."); return rdr; } ' + CALL + ' int channel = spixi_message.channel; try { switch (spixi_message.type)';
  const iCall = rdBody.indexOf(CALL);
  const b1 = {
    lines: lines(spRaw) === SP_LINES,
    once: count(spRaw, 'OpenFail') === 1 && count(spRaw, CALL) === 1,
    oneLine: count(spRaw, new RegExp(CALL_RE.source, 'gm')) === 1,
    inReceiveData: rdBody.length > 0 && count(rdBody, CALL) === 1,
    afterBase: iCall > rdBody.indexOf('base.receiveData(') && rdBody.indexOf('base.receiveData(') > 0,
    place: count(rdN, PLACE) === 1,
    beforeStores: iCall > 0 && [...rdBody.matchAll(/addMessageWithType\(message\.id/g)].every((m) => m.index > iCall) && count(rdBody, 'addMessageWithType(message.id') > 0,
    codeIsBase: BASE.spCode !== '' && sha(norm(stripCode(threadsBack(spRaw.replace(CALL_RE, ''))))) === BASE.spCode,
  };
  row('b1', 'StreamProcessor.cs has exactly ' + SP_LINES + ' lines; its one change is ONE line in receiveData, right after the null-payload return and right before `int channel = spixi_message.channel;`: if (OpenFail.take(rdr, fireLocalNotification, alert)) { return rdr; } (the code without that line hashes to the base)', b1);

  /* ───────────── b2 the glue ───────────── */
  const TAKE_SIG = 'internal static bool take(ReceiveDataResponse rdr, bool fireLocalNotification, bool alert)';
  const tb = norm(body(OF, TAKE_SIG));
  const TEST = 'try { if (!OpenFailRules.decryptFailed(rdr.streamMessage.encryptionType != StreamMessageEncryptionCode.none, rdr.streamMessage.originalData != null)) return false; } catch (Exception) { return false; }';
  const HEAD = '{ if (!OpenFailFlags.On) return false; ' + TEST + ' Friend? friend = rdr.friend; OpenFailRules.Outcome o = default; try { ';
  const HOUSE = 'var sender = OpenFailRules.senderOf(friend != null, friend != null && friend.bot, friend != null && friend.type == FriendType.Normal && friend.approved && friend.state == FriendState.Approved, rdr.groupSenderAddress != null);';
  /* round 1 fix: the newest row is the notice only when it is a standard row of a remote sender with the notice-shaped id */
  const NEWEST = 'friend != null && friend.metaData.lastMessage is { } lm && lm.type == FriendMessageType.standard && !lm.localSender && SystemLineRules.isOpenFailNoticeId(lm.id)';
  /* firstrow re-base: the last argument = Core's own packet, by the id in the readable header (pins-firstrow/a-rule holds the rule) */
  const OWN = 'OpenFailRules.coreOwnId(rdr.streamMessage.id)';
  const DECIDE = 'o = OpenFailRules.decide(true, true, sender, coreLeaves, rdr.streamMessage.requireRcvConfirmation, ' + NEWEST + ', ' + OWN + ');';
  const WRITTEN = /\bwritten = SPIXI\.Meta\.Node\.addMessageWithType\([^;]*\) != null;/g;
  /* the second try: everything after the failure test; its catch gives no notice (default) and the method still returns true */
  const try2 = tb.indexOf('OpenFailRules.Outcome o = default; try { '), catch2 = tb.indexOf('} catch (Exception) { o = default; }');
  const inTry2 = (x) => try2 > 0 && tb.indexOf(x) > try2 && tb.indexOf(x) < catch2;
  const b2 = {
    sig: count(OF, TAKE_SIG) === 1 && count(of, 'internal static class OpenFail {') === 1,
    switchFirst: tb.startsWith('{ if (!OpenFailFlags.On) return false; '),
    test: count(tb, TEST) === 1 && tb.startsWith('{ if (!OpenFailFlags.On) return false; ' + TEST) && count(OF, 'originalData') === 1 && count(OF, 'encryptionType') === 1,
    onlyTestFallsBack: tb.startsWith(HEAD) && count(tb, 'return false;') === 3 && tb.lastIndexOf('return false;') < tb.indexOf('Friend? friend = rdr.friend;'),
    noNoticeOnThrow: catch2 > try2 && try2 > 0 && count(tb, 'catch (Exception) { o = default; }') === 1 && inTry2('o = OpenFailRules.decide('),
    house: count(of, HOUSE) === 1 && inTry2(HOUSE),
    newest: count(of, NEWEST + ', ' + OWN + ');') === 1 && inTry2(NEWEST),
    newestStandard: count(of, 'lm.type == FriendMessageType.standard') === 1,
    newestRemote: count(of, '!lm.localSender') === 1,
    receipt: count(of, 'rdr.streamMessage.requireRcvConfirmation') === 1 && count(of, 'o = OpenFailRules.decide(true, true, sender, coreLeaves, rdr.streamMessage.requireRcvConfirmation, ') === 1,
    written: count(of, WRITTEN) === 1 && count(of, /\bwritten\s*=(?!=)/g) === 2 && count(of, 'bool written = false;') === 1,
    coreLeaves: count(of, 'bool coreLeaves = rdr.spixiMessage.type is SpixiMessageCode.chat or SpixiMessageCode.chatStream or SpixiMessageCode.msgReceived or SpixiMessageCode.msgTyping or SpixiMessageCode.keys2;') === 1 && inTry2('bool coreLeaves ='),
    end: tb.endsWith('try { IXICore.Meta.Logging.info(OpenFailRules.logLine(written, o.CoreReceipt)); } catch (Exception) { } return true; }') && count(tb, 'return true;') === 1,
    rule: count(or, 'public static bool decryptFailed(bool encrypted, bool decrypted) => encrypted && !decrypted;') === 1,
    whole: OF_SHA !== '' && sha(of) === OF_SHA,
  };
  row('b2', 'OpenFail.take reads the switch first; ONLY the failure test, exactly decryptFailed(encryptionType != none, originalData != null), falls back to the old path (its own try, catch returns false); after it a throw of the sender / outcome gives no notice (o = default) and still true; the sender is the house rule; newestIsNotice reads the newest stored row `lm`; wantsReceipt is requireRcvConfirmation; the newest row counts as the notice only when it is a standard row of a remote sender; written is true only when the add call returned a row; the log line, then true (OpenFail.cs held whole)', b2);

  /* ───────────── b3 the notice ───────────── */
  const ADD = 'SPIXI.Meta.Node.addMessageWithType(OpenFailRules.noticeId(System.Security.Cryptography.RandomNumberGenerator.GetBytes(8)), FriendMessageType.standard, friend!.walletAddress, 0, text, false, null, 0, fireLocalNotification, alert)';   // round 1 fix: the call is the right side of `written = … != null;` (key `written` of b2)
  const nb = norm(body(OF, 'if (o.Notice)'));
  const b3 = {
    addOnce: count(OF, 'addMessageWithType(') === 1 && count(OF, 'Node.addMessageWithType(') === 1,
    args: count(of, ADD) === 1,
    insideNotice: count(nb, ADD) === 1 && nb.startsWith('{ try { ') && count(tb, 'if (o.Notice)') === 1,
    nativeText: count(nb, 'string text = SPIXI.Lang.SpixiLocalization._SL("chat-open-failed") ?? "A message could not be opened.";') === 1 && nb.indexOf('string text =') < nb.indexOf('Node.addMessageWithType('),
    noReceipt: !/sendReceivedConfirmation|msgRead|sendSpixiMessage|StreamProcessor\s*\./.test(OF),
    noPacketId: count(OF, OWN) === 1 && !/\bm\s*\.\s*id\b|streamMessage\s*\.\s*id|message\s*\.\s*id/.test(OF.replace(OWN, '')) && count(OF.replace(OWN, ''), /\.\s*id\b/g) === 1,   // firstrow re-base: the packet's id is read ONE time, as the argument of coreOwnId; every other read of it stays forbidden
  };
  row('b3', 'the notice is written only by ONE Node.addMessageWithType inside if (o.Notice): a fresh noticeId of 8 random bytes, standard, the friend\'s address, channel 0, the native text chat-open-failed (en-us fallback), not local, timestamp 0; OpenFail.cs sends no receipt, no msgRead and stores nothing under the packet\'s id', b3);

  /* ───────────── b4 the read line ───────────── */
  const scpRaw = raw(SCP_F);
  const ADDED = ' || SystemLineRules.isOpenFailNoticeId(message.id)';
  const RR = 'if (PrivacyRules.sendsReadReceipt(SPrivacyPrefs.readReceipts, friend.bot, UnreadRule.isAddedToGroupLineId(message.id)' + ADDED + '))';
  const urs = body(stripCode(scpRaw), 'private void updateMessageReadStatus(FriendMessage message, int channel, bool wasSeen = false)');
  const b4 = {
    lines: lines(scpRaw) === SCP_LINES,
    once: count(scpRaw, RR) === 1 && count(scpRaw, 'isOpenFailNoticeId') === 1,
    inMember: count(urs, RR) === 1,
    fileIsBase: sha(agentBack(scpRaw).replace(ADDED, '')) === BASE.scp,
  };
  row('b4', 'SingleChatPage.xaml.cs has exactly ' + SCP_LINES + ' lines; its one change: the third argument of sendsReadReceipt in updateMessageReadStatus is also true for the notice id (|| SystemLineRules.isOpenFailNoticeId(message.id)), on the same line (the file without it hashes to the base)', b4);

  /* ───────────── b5 reserved ids ───────────── */
  const SL = norm(rd(SL_F));
  const b5 = {
    reserved: count(SL, 'public static bool isReservedId(byte[]? id) { return (id != null && id.Length == 1) || isOpenFailNoticeId(id); }') === 1,
    shape: count(SL, 'public static bool isOpenFailNoticeId(byte[]? id) => id != null && id.Length == 9 && id[0] == 8;') === 1,
    unreadIsBase: sha(raw(UR_F)) === BASE.unread,
  };
  row('b5', 'SystemLineRules: isReservedId = one byte OR the notice shape; isOpenFailNoticeId = nine bytes, [0] == 8; UnreadRule.cs is the base file (the notice counts as unread)', b5);

  /* ───────────── b6 the switch ───────────── */
  const sfRaw = agentBack(raw(SF_F)), SF = stripCode(raw(SF_F));
  const BLOCK_HEAD = '\n\n    /* One switch; OFF = the old path. On: a message Core could not decrypt';
  /* train7 re-base: the PushRowFlags block of fixb7 follows this block, so the block ends where that block's head starts (rule unchanged) */
  const NEXT_HEAD = '\n\n    /* One switch; OFF = v1 (PushRowRules.cs)';
  const bAt = sfRaw.indexOf(BLOCK_HEAD), endAt = bAt > 0 ? sfRaw.indexOf(NEXT_HEAD, bAt) : -1;
  const INIT_LINE = '            OpenFailFlags.read();\n';
  /* macfix2 re-base: the classes MacShareFlags and MacScanFlags are taken out too (pins-macshare/a-share a3, pins-macscan/a-scan a6, csh hold them); the rule is unchanged */
  const sfRest = bAt > 0 && endAt > bAt ? (sfRaw.slice(0, bAt) + sfRaw.slice(endAt)).replace(/ {4}\/\*\* Mac Catalyst only\. On: no share menu[\s\S]*?(?= {4}\/\*\* The switch of the Sent sweep)/, '') : '';
  const WANT_BLOCK = 'public static class OpenFailFlags { public const string OnKey = "flagOpenFail"; public static bool On { get; private set; } = true; internal static void read() { try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1)); } catch (Exception) { On = true; } try { Logging.info(flagsLine(On)); } catch (Exception) { } } public static string flagsLine(bool on) => "[FLAGS] openfail on=" + (on ? 1 : 0); }';
  const blockText = norm(stripCode(bAt > 0 ? sfRaw.slice(bAt, endAt) : ''));
  const init = body(SF, 'public static void init()');
  const iRead = SF.indexOf('OpenFailFlags.read();');
  const ifDepth = (() => { let d = 0; for (const l of SF.slice(0, Math.max(iRead, 0)).split('\n')) { const s = l.trim(); if (/^#if\b/.test(s)) d++; else if (/^#endif\b/.test(s)) d--; } return d; })();
  const cs = [];
  const walk = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'bin' && e.name !== 'obj' && e.name !== 'node_modules') walk(p); } else if (e.name.endsWith('.cs')) cs.push(p); } };
  walk('Spixi');
  const code = Object.fromEntries(cs.map((f) => [f, rd(f)]));
  const RU = rd(RU_F), ruRaw = raw(RU_F);
  const rowsText = norm((/Rows = \{([\s\S]*?)\};/.exec(RU) || ['', ''])[1]);
  const PAIR = ',\n        ("openfail", OpenFailFlags.OnKey)';
  const b6 = {
    block: blockText === WANT_BLOCK && count(SF, 'public static class OpenFailFlags') === 1,
    keyOnce: same(cs.filter((f) => code[f].includes('"flagOpenFail"')), [SF_F]) && count(SF, '"flagOpenFail"') === 1,
    readOnce: cs.every((f) => count(code[f], /OpenFailFlags\s*\.\s*read\b/g) === (f === SF_F ? 1 : 0)) && count(init, 'OpenFailFlags.read();') === 1,
    afterAddAgain: norm(init).startsWith('{ UnobservedFlags.read(); AddAgainFlags.read(); OpenFailFlags.read();'),
    outsideIf: iRead > 0 && ifDepth === 0,
    restIsBase: sfRest !== '' && count(sfRaw, INIT_LINE) === 1 && sha(sfRest.replace(INIT_LINE, '')) === BASE.flags,
    onReadByGlue: same(cs.filter((f) => /\bOpenFailFlags\s*\.\s*On\b(?!Key)/.test(code[f])).sort(), [OF_F]) && count(OF, /\bOpenFailFlags\s*\.\s*On\b(?!Key)/g) === 1,
    noWriter: cs.every((f) => !/\b(?:Set|Remove)\s*\([^;]*(?:OpenFailFlags\s*\.\s*OnKey|"flagOpenFail")/.test(code[f])),
    rowsEnd: rowsText.endsWith('("addagain", AddAgainFlags.OnKey), ("openfail", OpenFailFlags.OnKey), ("pushrow", PushRowFlags.OnKey), ("agentlook", AgentLookFlags.OnKey), ("agentformat", AgentFormatFlags.OnKey), ("agentfield", AgentFieldFlags.OnKey), ("everythread", EveryThreadFlags.OnKey), ("agentthreads", AgentThreadFlags.OnKey), ("phonefont", PhoneFontFlags.OnKey), ("seennow", SeenNowFlags.Key), ("agentwork", AgentWorkFlags.WorkKey), ("albumgeo", AlbumGeoFlags.Key), ("avatarheal", AvatarHealFlags.OnKey)') && count(rowsText, '("openfail"') === 1,   // train7 re-base: the eleventh row pushrow of fixb7 follows; rule unchanged
    tenRows: count(rowsText, /\("[a-z0-9]+", /g) === 21,   // train7 re-base: eleven pairs (the key name stays)
    rowsRestIsBase: count(ruRaw, PAIR) === 1 && sha(agentBack(ruRaw).replace(PAIR, '')) === BASE.rows,
    rowAbsent: count(SF, 'public static int rowAbsent(string key) => key == PauseKey ? (NetPauseRules.DefaultOn ? 1 : 0) : key == PushRowFlags.OnKey ? (PushRowRules.DefaultOn ? 1 : 0) : 1;') === 1,   // train7 re-base: the fixb7 text (pins-fixb7/c-cs c2 holds it); this batch still changes no character of it, and it still gives 1 for flagOpenFail
  };
  row('b6', 'SpixiFlags.cs: the OpenFailFlags block word for word (flagOpenFail, default ON, effectiveFlag, one [FLAGS] openfail line), read once in init right after AddAgainFlags.read(), the rest of the file the base; OpenFailFlags.On read only by OpenFail.cs; SwitchRowRules.Rows ends with addagain, openfail (ten pairs, the rest the base); rowAbsent unchanged', b6);

  /* ───────────── b7 the log lines ───────────── */
  const b7 = {
    two: count(OF, /\bLogging\s*\./g) === 2,
    warn: count(of, 'try { IXICore.Meta.Logging.warn("[OPENFAIL] the notice was not written (" + e.GetType().Name + ")"); } catch (Exception) { }') === 1,
    info: count(of, 'try { IXICore.Meta.Logging.info(OpenFailRules.logLine(written, o.CoreReceipt)); } catch (Exception) { }') === 1,
    logLine: count(or, 'public static string logLine(bool notice, bool coreReceipt) => "[OPENFAIL] a message was not decrypted: no row and no receipt from the app; notice=" + (notice ? 1 : 0) + " core-receipt=" + (coreReceipt ? 1 : 0);') === 1,
    rulesSilent: !/\bLogging\s*\./.test(OR),
  };
  row('b7', 'OpenFail.cs logs exactly two lines, fixed words: the [OPENFAIL] notice failure with the exception TYPE name, and OpenFailRules.logLine(written, o.CoreReceipt) = fixed words and 0|1 only (no id, no address, no text)', b7);

  /* ───────────── b8 the frozen bridge ───────────── */
  const BRIDGE = /ixian:|sendUiCommand|executeUiCommand|"spixi\./;
  const b8 = {
    glue: OF.length > 0 && !BRIDGE.test(OF),
    rules: OR.length > 0 && !BRIDGE.test(OR),
    lines: !BRIDGE.test(rd(SL_F)),
    block: blockText.length > 0 && !BRIDGE.test(blockText),
  };
  row('b8', 'the batch adds no ixian: verb, no push and no spixi.* key in its new C# (OpenFail.cs, OpenFailRules.cs, SystemLineRules.cs, the OpenFailFlags block; the other files are held by base hashes)', b8);

  /* ───────────── b9 the words ───────────── */
  const b9 = {};
  for (const [code2, want] of Object.entries(WORDS)) {
    // revfix3 (P168): its seven keys are left out before the hash (pins-revfix3 r11 holds them); revfix10 (P170): its one key too (pins-revfix10 s8)
    const t = raw('Spixi/Resources/Raw/lang/' + code2 + '.txt').replace(/^(?:intro-oldaccount-(?:title|create-text|create-confirm|restore-text|failed-text)|settings-encryption-notchanged-text|settings-backup-(?:failed|notsaved)-text) = .*\n/gm, '');
    const line = 'chat-open-failed = ' + want + '\n';
    b9[code2] = count(t, /^chat-open-failed\s*=/gm) === 1 && count(t, '\n' + line) === 1 && sha(t.replace('\n' + line, '\n')) === LANG_BASE[code2];
  }
  b9.fourteen = Object.keys(WORDS).length === 14 && readdirSync(join(root, 'Spixi/Resources/Raw/lang')).filter((f) => /^[a-z]{2}-[a-z]{2}\.txt$/.test(f)).length === 14;
  row('b9', 'each of the 14 language files holds chat-open-failed = the ruled words once, and nothing else changed (the file without that line hashes to the base)', b9);

  /* ───────────── b10 the word ───────────── */
  const hits = [];
  const TEXT = /\.(?:cs|xaml|js|mjs|html|css|json|txt|csproj|xml|svg|md)$/;
  const scan = (dir) => {
    for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
      const p = dir + '/' + e.name;
      if (/honesttick/i.test(e.name)) hits.push('name ' + p);
      if (e.isDirectory()) { if (e.name !== 'bin' && e.name !== 'obj' && e.name !== 'node_modules') scan(p); }
      else if (TEXT.test(e.name) && /honesttick/i.test(raw(p))) hits.push('text ' + p);
    }
  };
  scan('Spixi');
  scan('src');
  row('b10', 'the word honesttick (any case) is in no file name and no text of app code (Spixi/**, src/**)' + (hits.length ? ' ' + JSON.stringify(hits.slice(0, 5)) : ''), { none: hits.length === 0 });

  /* ───────────── b12 Core's premise (round 1 fix) ───────────── */
  /* LIMITS: reads the TEXT of Ixian-Core (comment-stripped) at the sibling `../Ixian-Core`; sees `originalData = …` / `??=` by name, not an element write, a reflection write or
     a serializer; Core is BE-only and is not changed here. When the sibling is absent the row passes and says so (as the other pins that read Core). */
  const coreRoot = join(root, '..', 'Ixian-Core'), SM_F = join(coreRoot, 'Streaming', 'StreamMessage.cs');
  if (!existsSync(SM_F)) {
    ok(true, T + 'b12 Core premise NOT CHECKED: the sibling Ixian-Core/Streaming/StreamMessage.cs is not beside the repo (stated limit)');
  } else {
    const SM = stripCode(readFileSync(SM_F, 'utf8'));
    const DB = body(SM, 'public bool decrypt(byte[] private_key, byte[]? aes_key, byte[]? chacha_key)');
    const branch = body(DB, 'if (decrypted_data != null)');
    const ASSIGN = /\boriginalData\s*(?:\?\?)?=(?!=)/g, REFOUT = /\b(?:ref|out)\s+(?:\w+\s*\.\s*)?originalData\b/g;
    const writers = {};
    const scanCs = (dir, label, skip) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) { if (!skip.includes(e.name) && e.name !== 'bin' && e.name !== 'obj' && e.name !== 'node_modules' && e.name !== '.git') scanCs(p, label + '/' + e.name, skip); }
        else if (e.name.toLowerCase().endsWith('.cs')) { const t = stripCode(readFileSync(p, 'utf8')); const n = count(t, ASSIGN) + count(t, REFOUT); if (n > 0) writers[label + '/' + e.name] = n; }
      }
    };
    scanCs(coreRoot, 'Ixian-Core', ['UnitTests']);
    scanCs(join(root, 'Spixi'), 'Spixi', []);
    const b12 = {
      decryptBody: DB.length > 0 && count(norm(DB), 'byte[]? decrypted_data = MessageCrypto.decrypt(encryptionType, data, private_key, aes_key, chacha_key, getAdditionalData());') === 1 && norm(DB).endsWith('} return false; }'),
      oneInDecrypt: count(DB, ASSIGN) === 1 && count(DB, 'originalData = data;') === 1,
      inBranch: branch.length > 0 && count(branch, 'originalData = data;') === 1 && DB.indexOf('originalData = data;') > DB.indexOf('if (decrypted_data != null)'),
      declaration: count(SM, 'public byte[] originalData = null;') === 1,
      noOtherWriter: same(writers, { 'Ixian-Core/Streaming/StreamMessage.cs': 2 }),
    };
    row('b12', "Core's premise of the failure test (b2), its safe half only (no writer outside the success branch): in StreamMessage.decrypt the one assignment `originalData = data;` stands inside `if (decrypted_data != null)`, and no other line of Ixian-Core (outside UnitTests) or of Spixi assigns originalData (the declaration and that line are the two in StreamMessage.cs; no ref / out) — writers seen: " + JSON.stringify(writers), b12);
  }

  /* ───────────── b11 the harness ───────────── */
  const proj = raw('scripts/csh/csh.csproj');
  const usings = [...OR.matchAll(/^\s*using\s+([\w.]+);/gm)].map((m) => m[1]);
  const TF = 'scripts/csh/OpenFailRulesTests.cs';
  const b11 = {
    compiled: count(proj, '<Compile Include="../../Spixi/Utils/OpenFailRules.cs" />') === 1 && !/<Compile Include="[^"]*\/OpenFail\.cs"/.test(proj),
    tests: existsSync(join(root, TF)) && /\[TestClass\]\s*public class OpenFailRulesTests/.test(raw(TF)),
    usings: same(usings, []),
    pure: OR.length > 0 && !/Microsoft\.Maui|IXICore|\bPreferences\s*\.|\bLogging\s*\.|\bFriend\b|\bNode\./.test(OR),
  };
  row('b11', 'the harness compiles OpenFailRules.cs once (not OpenFail.cs) with OpenFailRulesTests; the rules file is pure (no using directive; no MAUI, Core, Preferences, Logging, Friend or Node)', b11);
}

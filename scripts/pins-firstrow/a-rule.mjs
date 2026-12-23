/* ==== firstrow a-rule — a new contact does not start with "A message could not be opened." (SOURCE TEXT; comment-stripped) ====
 * The rule runs in the C# harness (scripts/csh/OpenFailRulesTests.cs). This module holds what the harness does not reach: the value that
 * the glue OpenFail.cs hands to the rule, and the facts of Ixian-Core that the rule stands on.
 *   r1 the glue    — the last argument of the ONE OpenFailRules.decide call is `OpenFailRules.coreOwnId(rdr.streamMessage.id)`, inside the try
 *                    whose catch gives no notice; the glue reads no key and no handshake field of the contact (so there is no race with
 *                    the keys packet).
 *   r2 the rule    — coreOwnId = exactly one byte; decide takes it as its last input; the core-receipt value does not use it.
 *   r3 the table   — the `bool notice = …;` expression of decide, EVALUATED over sender × receipt wish × newest row × Core's own: with
 *                    coreOwn false it is the old rule in every cell (the honesttick case keeps its row), with coreOwn true it is never true.
 *   r4 Core        — when the sibling ../Ixian-Core stands: in CoreStreamProcessor.cs the fixed ONE-byte ids are set only by the add, the profile
 *                    and the bot room; the keys = 2, the nickname = 5, the picture = 6; a new StreamMessage takes a GUID;
 *                    a chat goes out under the id of its row (Guid.NewGuid); both header readers take the id before the data, and
 *                    decrypt does not touch it.
 * LIMITS (#1735): text, not compiled code (OpenFail.cs is compiled by the real build only): an alias, a shadow type, a reflection call or an
 *   id that is built another way (`new byte[1]` and an index write, a helper) is not seen. r3 reads one C# expression as JavaScript: `==`, `&&`, `!`, `||` and
 *   names only, anything else is red. r4 reads Core at the commit that stands beside the repo; absent Core: the row passes and says so. That a
 *   message of a person is never sent with a one-byte id is Core's and the app's habit, not a wire rule; a readable chat with one is dropped
 *   already (SystemLineRules.isReservedId, pins-honesttick b5). r4 scans CoreStreamProcessor.cs only; Friend.cs sets the old keys packet (2) too.
 * Deliberate breaks (#802): scripts/pins-firstrow/breaks-a.mjs. */
export default async function (h) {
  const { ok, root, stripCode, readFileSync, existsSync, join } = h;
  const T = '★ firstrow ';
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const count = (t, s) => (typeof s === 'string' ? t.split(s).length - 1 : (t.match(s) || []).length);
  const row = (id, text, keys) => { const bad = Object.entries(keys).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, T + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const rd = (f) => (existsSync(join(root, f)) ? norm(stripCode(readFileSync(join(root, f), 'utf8'))) : '');
  const of = rd('Spixi/Utils/OpenFail.cs'), or = rd('Spixi/Utils/OpenFailRules.cs');

  const call = (/ o = OpenFailRules\.decide\((.*?)\); \}/.exec(of) || ['', ''])[1];
  const OWN = 'OpenFailRules.coreOwnId(rdr.streamMessage.id)';
  row('r1', 'the glue hands the packet\'s own header id to the rule: the last argument of the one decide call is ' + OWN + ', in the try whose catch gives no notice; no key and no handshake field is read', {
    oneCall: count(of, 'OpenFailRules.decide(') === 1,
    handed: call.endsWith(', ' + OWN) && count(of, OWN) === 1,
    guarded: count(of, OWN + '); } catch (Exception) { o = default; }') === 1,
    noKeyRead: of.length > 0 && !/aesKey|chachaKey|handshakeStatus/.test(of),
  });

  const notice = (/bool notice = ([^;]*);/.exec(or) || ['', ''])[1];
  row('r2', 'OpenFailRules: coreOwnId = one byte, not null; decide takes coreOwn last; CoreReceipt does not depend on it', {
    ownId: count(or, 'public static bool coreOwnId(byte[]? id) => id != null && id.Length == 1;') === 1,
    signature: count(or, 'public static Outcome decide(bool switchOn, bool failed, Sender sender, bool chatType, bool wantsReceipt, bool newestIsNotice, bool coreOwn)') === 1,
    outcome: count(or, 'return new Outcome(false, false, false, notice, notice, notice, !chatType && wantsReceipt && (sender == Sender.Contact || sender == Sender.NotApproved));') === 1,
    usedOnce: count(or, /\bcoreOwn\b/g) === 2 && count(notice, /\bcoreOwn\b/g) === 1,
  });

  const keys = { readable: false, oldCells: false, ownNever: false };
  if (/^[\w\s.!&|=()]+$/.test(notice) && !/[^=!]=[^=]/.test(notice)) {
    const Sender = { Contact: 0, NotApproved: 1, Unknown: 2, Bot: 3, GroupPath: 4 };
    let f = null;
    try { f = new Function('Sender', 'sender', 'chatType', 'wantsReceipt', 'newestIsNotice', 'coreOwn', '"use strict"; return (' + notice + ');'); } catch (e) { f = null; }
    if (f) {
      let old = 0, own = 0, n = 0;
      const TF = [true, false];
      try {
        for (const s of Object.values(Sender)) for (const c of TF) for (const w of TF) for (const nn of TF) {
          n += 1;
          if (f(Sender, s, c, w, nn, false) === (s === Sender.Contact && w && !nn)) old += 1;
          if (f(Sender, s, c, w, nn, true) === false) own += 1;
        }
        keys.readable = true; keys.oldCells = old === n && n === 40; keys.ownNever = own === n && n === 40;
      } catch (e) { /* an unknown name: readable stays false */ }
    }
  }
  row('r3', 'the notice expression over the whole grid: a packet that is not Core\'s own keeps every value of the old table (a contact, a receipt asked, the newest row not the notice → the row), a packet of Core\'s own never gets one', keys);

  const CP = join(root, '..', 'Ixian-Core', 'Streaming', 'CoreStreamProcessor.cs');
  if (!existsSync(CP)) { ok(true, T + 'r4 Core\'s ids NOT CHECKED: ../Ixian-Core is not beside the repo (stated limit)'); return; }
  const core = (f) => stripCode(readFileSync(join(root, '..', 'Ixian-Core', 'Streaming', f), 'utf8'));
  const cp = core('CoreStreamProcessor.cs'), sm = norm(core('StreamMessage.cs')), fm = norm(core('Friends/FriendMessage.cs'));
  const setters = {};
  let fn = '';
  for (const l of cp.split('\n')) {
    const m = /^ {8}(?:public|protected|private|internal)[^=;(]*?\b(\w+)\(/.exec(l);
    if (m) fn = m[1];
    const i = /\.id = new byte\[\] \{ (\d+) \};/.exec(l);
    if (i) (setters[fn] = setters[fn] || []).push(Number(i[1]));
  }
  const WANT = { sendAcceptAdd: [1], sendAcceptAdd2: [1], sendKeys2: [2], sendNickname: [5], sendAvatar: [6], requestNickname: [3], requestAvatar: [4], sendContactRequest: [0], sendOpenSecureConnection: [0],
    sendGetBotInfo: [11], sendGetBotChannels: [12], sendGetBotUsers: [13], sendGetBotGroups: [14] };
  const sorted = (o) => JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));
  const header = (sig) => { const a = sm.indexOf(sig), t = sm.slice(a, a + 2600), i = t.indexOf('id = reader.ReadBytes(id_len);'), d = t.indexOf('data = reader.ReadBytes(data_length);'); return a > 0 && i > 0 && d > i; };
  const dec = (/public bool decrypt\(.*?return false; \}/.exec(sm) || [''])[0];
  row('r4', 'Ixian-Core, CoreStreamProcessor.cs: the one-byte ids are set only by the add, profile and bot-room functions (keys 2, nickname 5, picture 6); a new packet has a GUID; a chat goes out under its row\'s id; the id is read from the header before the data and decrypt leaves it — seen: ' + sorted(setters), {
    setters: sorted(setters) === sorted(WANT),
    guid: count(sm, 'id = Guid.NewGuid().ToByteArray();') === 1,
    chat: count(norm(cp), 'sendSpixiMessage(friend, spixi_message, null, friend_message.id, true, true, true, false);') === 1 && count(fm, '_id = Guid.NewGuid().ToByteArray();') === 1,
    header: header('private void fromBytes_v0(') && header('private void fromBytes_v1('),
    decryptLeavesId: dec.length > 0 && !/\bid\b\s*=/.test(dec),
  });
}

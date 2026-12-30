/* ==== avatarheal a-cs (P163) — the pictures of the contacts after a restore; the name of a member in a private group
 * SOURCE TEXT, comment-stripped. The rules are run in scripts/csh/AvatarHealTests.cs and MemberNameTests.cs; the same with the real Ixian-Core by hand: scripts/pins-avatarheal/run.mjs.
 *   h1 places  — the mark is set in one place, the restore of an account backup, after its files are in place; a new account and the restore of a wallet file clear what an older one left; one pass stands in the
 *                loop of the node; an open chat asks in one place, the load task of the page; an answer is seen in one place, the first statement of the case of a picture.
 *   h2 messages — the question goes out from one line, with the contact's own address; nobody else calls it; the own picture goes out by Core's sendAvatar; both only while the node runs and a network node is connected.
 *   h3 marks   — the store that no backup takes and that the account wipe empties; a contact that is gone takes his row along; no log line of the feature holds more than an exception type.
 *   h4 switch  — read once, looked at only in the rules; the last row of the Developer page, with its key in the label.
 *   n1 reads   — each place of the app that takes a member's name from the list of a room: SMemberName.of, or a place that is named here.
 *   n2 rooms   — only a private group that shows its members is looked at.
 *   n3 sent    — the message "createGroup" gets its names through the rule.
 * LIMITS (#1735): text, not compiled code: an alias, reflection or a helper with another name is not seen. Deliberate breaks (#802): scripts/pins-avatarheal/breaks.mjs. */
import { readdirSync as list } from 'node:fs';

export default async function (h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const raw = (f) => readFileSync(join(root, f), 'utf8'), rd = (f) => stripCode(raw(f)).replace(/\s+/g, ' ').trim(), count = (t, s) => t.split(s).length - 1;
  const row = (id, text, keys) => { const bad = Object.entries(keys).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, '★ avatarheal ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const cs = (d) => list(join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (/^(obj|bin|node_modules)$/.test(e.name) ? [] : cs(d + '/' + e.name)) : /\.cs$/i.test(e.name) ? [d + '/' + e.name] : []));
  const ALL = cs('Spixi').map((f) => [f.replace(/.*\//, ''), rd(f)]).sort((a, b) => (a[0] < b[0] ? -1 : 1)), where = (re) => ALL.flatMap(([f, t]) => (t.match(re) || []).map(() => f)).join();
  const LP = rd('Spixi/Pages/Launch/LaunchPage.xaml.cs'), ND = rd('Spixi/Meta/Node.cs'), CH = rd('Spixi/Pages/Chat/SingleChatPage.xaml.cs'), HP = rd('Spixi/Pages/Home/HomePage.xaml.cs');
  const RU = rd('Spixi/Utils/AvatarHealRules.cs'), AP = rd('Spixi/Meta/SAvatarHeal.cs'), SP = rd('Spixi/Network/StreamProcessor.Avatar.cs');

  row('h1', 'where a restore, a pass of the node and an open chat come in', {
    mark: where(/\bSAvatarHeal\.restored\(/g) === 'LaunchPage.xaml.cs' && LP.includes('if (oldAccountConfirmed) Utils.sendUiCommand(this, "wipeLocalState"); ChatMediaStore.wipe(); SAvatarHeal.restored(); applyRestorePrefs(pass); pushNewAccountPageDefaults(); Node.loadWallet(pass); restoreCommitted = true;'),
    others: where(/\bSAvatarHeal\.clear\(/g) === 'LaunchPage.xaml.cs,LaunchPage.xaml.cs' && LP.includes('ChatMediaStore.wipe(); SAvatarHeal.clear(); IxianHandler.localStorage.nickname = nick;') && LP.includes('ChatMediaStore.wipe(); SAvatarHeal.clear(); applyRestorePrefs(pass);') && count(LP, 'ChatMediaStore.wipe(); SAvatarHeal.') === 3 && count(LP, 'ChatMediaStore.wipe();') === 3,
    pass: where(/\bSAvatarHeal\.step\(/g) === 'Node.cs' && ND.includes('connectToBotNodes(); SAvatarHeal.step(); if (VoIPManager'),
    answer: where(/\bSAvatarHeal\.answered\(/g) === 'StreamProcessor.cs' && rd('Spixi/Network/StreamProcessor.cs').includes('case SpixiMessageCode.avatar: SAvatarHeal.answered(friend, group_sender_address); if (friend != null && !GroupAvatarRule.accept(')
      && AP.includes('quiet(() => { if (f != null && sender == null) heal.answered(f.walletAddress.ToString()); });'),
    chat: where(/\bSAvatarHeal\.chatOpened\(/g) === 'SingleChatPage.xaml.cs' && CH.includes('askCapabilitiesOnce(); SAvatarHeal.chatOpened(friend);'),
  });
  row('h2', 'the two messages', {
    question: where(/\brequestAvatar\(/g) === 'StreamProcessor.Avatar.cs' && SP.includes('partial class StreamProcessor { public void askAvatar(Friend contact) => requestAvatar(contact, contact.walletAddress); }'),
    caller: where(/\.askAvatar\(/g) === 'SAvatarHeal.cs', own: where(/\bsendAvatar\(/g) === 'ContactDetails.xaml.cs,SAvatarHeal.cs' && AP.includes('CoreStreamProcessor.sendAvatar(f);') && where(/\bapp\.sendOwn\(/g) === 'AvatarHealRules.cs',
    ready: AP.includes('public bool ready() => Node.isRunning && IxianHandler.wallets.Count > 0 && NetworkClientManager.getConnectedClients(true).Length > 0;'),
    contact: AP.includes('new HealContact(f.walletAddress.ToString(), f.type == FriendType.Normal, f.bot, f.approved && f.state == FriendState.Approved, f.handshakeStatus, f.pendingDeletion, IxianHandler.isMyAddress(f.walletAddress));'),
  });
  row('h3', 'the marks and the log', {
    store: AP.includes('load(string key) => SLocalOnlyStore.get(key);') && AP.includes('save(string key, string value) => SLocalOnlyStore.set(key, value);') && !/Preferences|File\.(?!Exists)/.test(AP),
    wipe: rd('Spixi/Pages/Settings/SettingsPage.xaml.cs').includes('SPhotoGroups.clearAll(); SLocalOnlyStore.clearAll(); }'),
    gone: where(/\bSAvatarHeal\.forget\(/g) === 'SPeerLocalStores.cs' && AP.includes('quiet(() => { if (friend(address) == null) heal.forget(address); });'),
    log: count(AP, 'Logging.') === 1 && AP.includes('Logging.warn("[AVATARHEAL] failed (" + e.GetType().Name + ")");') && count(RU, 'Logging.') === 1 && RU.includes('Logging.info(flagsLine(On));'),
  });
  const rows = [...(/const SWITCH_ROWS = \[([\s\S]*?)\n {2}\];/.exec(raw('src/shells/dev.html')) || ['', ''])[1].matchAll(/\['([a-z0-9]+)', '([^']*)'\]/g)], last = rows[rows.length - 1] || ['', '', ''];
  row('h4', 'one switch, ON without a stored value', {
    read: where(/\bAvatarHealFlags\.read\(/g) === 'SpixiFlags.cs' && rd('Spixi/Utils/SpixiFlags.cs').includes('AlbumGeoFlags.read(); AvatarHealFlags.read(); bool dev = false;'),
    looks: where(/\bAvatarHealFlags\.On\b(?!Key)/g) === 'AvatarHealRules.cs,AvatarHealRules.cs,AvatarHealRules.cs,AvatarHealRules.cs', on: RU.includes('public static bool On { get; private set; } = true;'),
    row: last[1] === 'avatarheal' && last[2].includes('— flagAvatarHeal (next start)') && /\("avatarheal", AvatarHealFlags\.OnKey\) \};/.test(rd('Spixi/Utils/SwitchRowRules.cs')),
  });

  row('n1', 'each name from the list of a room goes through the rule', {
    rule: where(/\bSMemberName\.of\(/g) === ['ContactDetails.xaml.cs', 'ContactDetails.xaml.cs', 'HomePage.xaml.cs', 'HomePage.xaml.cs', 'Node.cs', 'SingleChatPage.xaml.cs', 'SingleChatPage.xaml.cs', 'SingleChatPage.xaml.cs', 'SingleChatPage.xaml.cs', 'SingleChatPage.xaml.cs'].join(),
    // the name itself behind its test (3), two that stand inside SMemberName.of, the address for a tip found by a name, the new name in a bot room, the rule's own read
    others: where(/\.getNick\(/g) === 'ContactDetails.xaml.cs,HomePage.xaml.cs,Node.cs,SMemberName.cs,SingleChatPage.xaml.cs,SingleChatPage.xaml.cs,SingleChatPage.xaml.cs,StreamProcessor.cs',
    inside: CH.includes('resolveNick(SMemberName.of(friend, contact.Value.getNick()), contactAddress);') && rd('Spixi/Pages/Contacts/ContactDetails.xaml.cs').includes('string nick = SMemberName.of(friend, contact.Value.getNick());'),
    tested: HP.includes('if (SMemberName.of(friend, reactor_address) != "") { nick = friend.users.getUser(reactor_address).getNick(); }') && ND.includes('if (SMemberName.of(friend, who) != "") { member = friend.users.getUser(who).getNick(); }')
      && CH.includes('if (SMemberName.of(friend, typist) != "") { nick = friend.users.getUser(typist).getNick(); }'),
    tip: CH.includes('var contactNick = contact.Value?.getNick(); if (string.IsNullOrEmpty(contactNick) || contactNick != nick)'),
    dialogs: CH.includes('nick = SMemberName.of(friend, address); } } catch (Exception) { } var t = SConfirm.textsFor(verb, nick, address.ToString());') && rd('Spixi/Pages/Contacts/ContactDetails.xaml.cs').includes('nick = SMemberName.of(friend, a); } } catch (Exception) { } confirmThen(verb, null, act, nick, a.ToString(),'),
  });
  row('n2', 'the rule is for private groups, also one that hides its members; a bot room keeps its names', {
    room: rd('Spixi/Utils/SMemberName.cs').includes('MemberNameRule.ofRoom(name, room.type == FriendType.Group);') && where(/\bMemberNameRule\.ofRoom\(/g) === 'SMemberName.cs',
    contact: where(/\bSMemberName\.ofContact\(/g) === 'HomePage.xaml.cs,HomePage.xaml.cs,Node.cs' && rd('Spixi/Utils/SMemberName.cs').includes('ofContact(Address member) => MemberNameRule.orNone(FriendList.getFriend(member)?.nickname);'),
  });
  row('n3', 'an address does not go out as a name', {
    sent: where(/\bMemberNameRule\.orNone\(/g) === 'HomePage.xaml.cs,SMemberName.cs' && HP.includes('x => (string?)MemberNameRule.orNone(FriendList.getFriend(x.RoutingAddress)?.nickname), new AddressComparer());') && where(/SpixiMessageCode\.createGroup, new CreateGroupMessage\(/g) === 'HomePage.xaml.cs' && where(/\bGroupChat\.CreateGroup\(/g) === 'HomePage.xaml.cs',
  });
}

/* ==== revfix8 a-texts: the texts that said what is not so, in 14 languages, and the places in C# that give one of them (SOURCE TEXT; the packaged
 * dictionary is executed, the lang files are read) ====
 *   u1 old     none of the texts that this batch replaced stands again under its key (old-texts.json: language, place, key, old text).
 *   u2 all     each new or changed text of ALL stands in the 14 languages, in a translation that is not the English one, with its values.
 *   u3 path    "Account › Privacy" in the two texts that name the way holds the words of the two buttons, in each language.
 *   u4 titles  the title of a question ends with a question mark in each language; "sent" of ONE message is not the plural of the filter; the
 *              thirteen keys that five languages showed in English are translated there; Serbian asks to load a picture in the polite form.
 *   u5 words   "Decline" is not "Ignore", and the sentence about a request does not name it so; Italian "Unpin" is not "Unlock" or "Unblock"; no
 *              Russian word of the lang file has a Latin letter in it.
 *   u6 claims  no text of ALL, in English, holds a word of the claims list; the four keys of "Cancel handshake" are gone.
 *   u7 owner   C#: ONE rule says who owns a private group (SContacts.amOwner); both addChat calls send SContacts.rowKind; both leave dialogs ask it;
 *              confirmTexts takes the owner's text only then (csh runs it).
 *   u8 twins   the English that stands in the code beside a native key is the English of the lang file (the restore question, the resting pane).
 * LIMITS: text. That a sentence is TRUE of the code is what a reader checks, and that a translation says the same is what the two readers of the
 *   languages check; a wrong translation that is not English and keeps its values is green. Breaks: breaks.mjs. */
const ALL_D = ['leaveBody', 'leaveOwnerBody', 'leaveGroupsConfirmBody', 'runsSecurely', 'notificationsSub', 'noContactMatchRequest', 'copyMessagesFailed', 'noneSeenYet',
  'publicRoomTitle', 'publicRoomText', 'restoreListNote', 'hintQuantumTitle', 'momentAutoDlBody', 'whatsNewPrivacyBody'];
const ALL_N = ['safety-confirm-leave-text', 'safety-confirm-leave-owner-text', 'safety-confirm-removecontact-leave', 'empty-state-detail-2', 'intro-restore-replace-title',
  'intro-restore-replace-text', 'group-limit-title', 'group-limit-text'];
const FIVE = ['it-it', 'id-id', 'lt-lt', 'cn-cn', 'ja-jp'], THIRTEEN = ['cancelInviteFailed', 'cancelInviteTitle', 'canceledInvite', 'inviteCanceled', 'keepInvite', 'keepRequest', 'mainNav',
  'membersNotSynced', 'messagesLog', 'noAddressYet', 'sharedGroupsLoading', 'sharedGroupsUnknown', 'showMyAddress'];
const OLD = 305;
const CLAIMS = /\bmoney\b|\bno (?:central )?servers?\b|anonymous|forward secrecy|only between|never leaves|nothing leaves/i;
export default async function ({ ok, root, stripCode, readFileSync, join }) {
  const rd = (f) => String(readFileSync(join(root, f), 'utf8')).replace(/^\uFEFF/, ''), cs = (f) => stripCode(rd('Spixi/' + f));
  const row = (id, text, bad) => ok(bad.length === 0, '★ revfix8 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad));
  const w = {}; new Function('window', 'document', rd('Spixi/Resources/Raw/html/spixi.strings.js'))(w, undefined);
  const dict = { 'en-us': w.SpixiStrings.enUS, ...w.SpixiStrings.locales }, langs = Object.keys(dict).filter((c) => c !== 'en-us');
  const native = Object.fromEntries(Object.keys(dict).map((c) => [c, Object.fromEntries(rd('Spixi/Resources/Raw/lang/' + c + '.txt').split(/\r?\n/).filter((l) => l && !l.startsWith(';') && l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]))]));
  const at = (c, where, k) => (where === 'native' ? native : dict)[c][k], flat = (t) => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}{}]+/gu, ' ').trim(), marks = (t) => JSON.stringify((String(t).match(/\{[^}]*\}/g) || []).sort());
  const each = (f) => langs.flatMap((c) => f(c).map((k) => c + ' ' + k));
  const old = JSON.parse(rd('scripts/pins-revfix8/old-texts.json'));
  row('u1', 'none of the ' + old.length + ' replaced texts stands again', old.length === OLD ? old.filter(([c, wh, k, t]) => !at(c, wh, k) || at(c, wh, k) === t).map(([c, , k]) => c + ' ' + k) : ['count ' + old.length]);
  row('u2', 'the ' + (ALL_D.length + ALL_N.length) + ' texts stand in the 13 translations, not in English, with their values', [...(langs.length === 13 ? [] : ['languages ' + langs.length]),
    ...each((c) => [...ALL_D.map((k) => ['dictionary', k]), ...ALL_N.map((k) => ['native', k])].filter(([wh, k]) => { const e = at('en-us', wh, k), t = at(c, wh, k); return !e || !t || flat(t) === flat(e) || marks(t) !== marks(e) || (wh === 'native' && t.includes('"')); }).map(([, k]) => k))]);
  row('u3', 'the way to the privacy page has the words of the two buttons', ['en-us', ...langs].flatMap((c) => ['momentAutoDlBody', 'whatsNewPrivacyBody'].filter((k) => !dict[c][k].includes(dict[c].account + ' › ' + dict[c].privacy)).map((k) => c + ' ' + k)));
  row('u4', 'questions, one message, five languages, the polite form', [...each((c) => ['clearDownloadsTitle', 'deleteHistoryTitle', 'leaveGroupTitle'].filter((k) => !/[?？]$/.test(dict[c][k]))),
    ...['it-it', 'es-co', 'fr-fr', 'pt-br'].filter((c) => dict[c]['status-sent'] === dict[c].filterSent).map((c) => c + ' status-sent'),
    ...FIVE.flatMap((c) => THIRTEEN.filter((k) => !dict[c][k] || flat(dict[c][k]) === flat(dict['en-us'][k])).map((k) => c + ' ' + k)),
    ...['tapToLoad', 'clickToLoad'].filter((k) => !/nite da učitate$/.test(dict['sr-sp'][k])).map((k) => 'sr-sp ' + k)]);
  row('u5', 'decline, unpin, one Russian word', [...each((c) => [...(flat(dict[c].decline) === flat(dict[c].ignore) ? ['decline'] : []), ...(/ignor|無視/i.test(dict[c].wordTipRequest) ? ['wordTipRequest'] : []),
    ...([dict[c].unlock, dict[c].unblock].includes(dict[c].unpin) ? ['unpin'] : [])]), ...Object.entries(native['ru-ru']).filter(([, t]) => (t.match(/[\p{L}]+/gu) || []).some((x) => /[a-z]/i.test(x) && /[\u0400-\u04FF]/.test(x))).map(([k]) => 'ru-ru ' + k)]);
  row('u6', 'claims, and what is gone', [...ALL_D.filter((k) => CLAIMS.test(dict['en-us'][k])), ...ALL_N.filter((k) => CLAIMS.test(native['en-us'][k])), ...['cancelHandshake', 'cancelHandshakeBody', 'cancelHandshakeTitle', 'keepWaiting'].filter((k) => k in dict['en-us'])]);
  const SC = cs('Utils/SContacts.cs'), HP = cs('Pages/Home/HomePage.xaml.cs'), CD = cs('Pages/Contacts/ContactDetails.xaml.cs'), CH = cs('Pages/Chat/SingleChatPage.xaml.cs'), n = (t, re) => (t.match(re) || []).length;
  const who = {
    rule: /public static bool amOwner\(Friend\? group\)\s*\{\s*if \(group == null \|\| group\.type != FriendType\.Group\)\s*\{\s*return false;\s*\}\s*try\s*\{\s*var ownerAddress = group\.users\.getOwner\(\);\s*var selfAddress = IxianHandler\.getWalletStorage\(\)\.getPrimaryAddress\(\);\s*return ownerAddress != null && selfAddress != null && ownerAddress\.SequenceEqual\(selfAddress\);\s*\}\s*catch \(Exception\)\s*\{\s*return false;/.test(SC),
    kind: SC.includes('rowKind(Friend friend) => friend.bot ? "bot" : amOwner(friend) ? "owner" : friend.type == FriendType.Group ? "group" : "";'),
    rows: n(HP, /SContacts\.rowKind\(friend\)/g) === 2 && HP.includes('chat_kinds[helper_msg.walletAddress] = SContacts.rowKind(friend);') && HP.includes('fmh.unreadCount.ToString(), SContacts.rowKind(friend), hasUnreadMention(friend)'),
    info: CD.includes('SConfirm.textsFor(verb, who, fallback ?? friend.walletAddress.ToString(), alsoLeaveGroups, SContacts.amOwner(friend));') && CD.includes('bool amOwner = SContacts.amOwner(friend);'),
    chat: CH.includes('SConfirm.textsFor(SafetyRules.ConfirmVerb.Leave, friend.nickname, friend.walletAddress.ToString(), owner: SContacts.amOwner(friend));'),
    text: cs('Utils/SafetyRules.cs').includes('L(owner ? "safety-confirm-leave-owner-text" : "safety-confirm-leave-text")') && cs('Utils/SConfirm.cs').includes('SafetyRules.confirmTexts(verb, MemberNameRule.shown(name), fallback, SpixiLocalization._SL, alsoLeaveGroups, owner);'),
  };
  row('u7', 'who owns a group, and where C# says it', Object.keys(who).filter((k) => !who[k]));
  const LP = rd('Spixi/Pages/Launch/LaunchPage.xaml.cs'), beside = (k) => LP.includes('_SL("' + k + '") ?? "' + native['en-us'][k] + '"');
  row('u8', 'the English beside the key', [...['intro-restore-replace-title', 'intro-restore-replace-text'].filter((k) => !beside(k)), ...(rd('src/shells/empty_detail.html').includes("'empty-p2': '" + native['en-us']['empty-state-detail-2'] + "'") ? [] : ['empty-state-detail-2'])]);
}

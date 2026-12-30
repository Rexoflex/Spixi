/* "Working" and Stop, C#: the places that a packet, a word to the agent and a message of the user go through, as SOURCE TEXT (comments out,
 * white space collapsed). The rules run in scripts/csh/AgentWorkTests.cs; the way through the real Ixian-Core in work-run.mjs, by hand.
 *   c1 in      — data of an app protocol goes to SAgentWork.receive first, at one place, with the contact that Core found and the member of a group;
 *                the parse has one caller, behind the user's yes; nothing in the file opens a page, pays, names, stores a message or makes a thread.
 *   c2 out     — "mode" and "stop" are the only words to an agent, by one function; the open, the choice and the tap are their only callers.
 *   c3 hold    — each place that sends a new message of the user from the chat page asks SAgentWork.hold first, and the message that declines a call,
 *                behind the end of the call.
 *   c4 left    — what waited goes out behind the start of the stream; the file goes with "Clear chat", the contact and the wipe.
 *   c5 page    — setAgentWork on a change only, reset with each document, asked at the tick and at a switch of the thread; the row asks before "typing".
 *   c6 switch  — one, read once; receive, hold and the state ask it; the nineteenth Developer row.
 *   c7 undo    — pins-ag1/undo.mjs takes each hook out: older pins hold the rest of these files by a hash.
 *   c8 log     — a log line holds fixed words and the type of an exception; the receiver logs nothing.
 * LIMITS: text, not behaviour. A new place in another file that sends a chat message is seen by c3 only when it stands in SingleChatPage*.cs. Breaks: breaks.mjs. */
import { readdirSync } from 'node:fs';
import { agentBack } from '../pins-ag1/undo.mjs';

export default async function ({ ok, root, stripCode, readFileSync, join }) {
  const raw = (f) => readFileSync(join(root, f), 'utf8'), rd = (f) => stripCode(raw(f)).replace(/\s+/g, ' ');
  const count = (t, s) => (s instanceof RegExp ? (t.match(s) || []).length : t.split(s).length - 1);
  const row = (id, text, keys) => { const bad = Object.keys(keys).filter((k) => keys[k] !== true); ok(bad.length === 0, 'ag4 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const files = readdirSync(join(root, 'Spixi'), { recursive: true }).map((f) => 'Spixi/' + String(f).replace(/\\/g, '/')).filter((f) => f.endsWith('.cs') && !/\/(?:bin|obj)\//.test(f));
  const where = (re) => files.flatMap((f) => (re.test(raw(f)) ? Array(count(rd(f), new RegExp(re.source, 'g'))).fill(f.split('/').pop()) : [])).sort().join();
  const WK = rd('Spixi/Utils/SAgentWork.cs'), RU = rd('Spixi/Utils/AgentWorkRules.cs'), PG = rd('Spixi/Pages/Chat/SingleChatPage.xaml.cs'), PW = rd('Spixi/Pages/Chat/SingleChatPage.Work.cs');
  const SP = rd('Spixi/Network/StreamProcessor.cs'), NODE = rd('Spixi/Meta/Node.cs'), SF = rd('Spixi/Utils/SpixiFlags.cs'), HOME = rd('Spixi/Pages/Home/HomePage.xaml.cs'), CH = rd('Spixi/Utils/SAgentChat.cs');
  const body = (t, sig) => { const i = t.indexOf(sig); let n = 0, k = t.indexOf('{', i); for (; k < t.length; k++) { if (t[k] === '{') n++; if (t[k] === '}' && !--n) break; } return i < 0 ? '' : t.slice(i, k + 1); };
  const take = body(WK, 'public static bool receive(');

  row('c1', 'a packet of an agent has one way in', {
    hook: SP.includes('case SpixiMessageCode.appProtocolData: if (!SAgentWork.receive(friend, spixi_message.data, group_sender_address)) handleAppProtocolData(sender_address, spixi_message.data, group_sender_address); break;'),
    one: where(/SAgentWork\.receive\(/) === 'StreamProcessor.cs' && where(/AgentWire\.read\(/) === 'SAgentWork.cs',
    gate: take.includes('if (!AgentWorkFlags.On || !AgentWire.isFor(raw, protocol)) return false; if (group != null || !on(f) || AgentWire.read(raw!, protocol.Length) is not AgentWord w || !SThreads.exists(f!, w.t)) return true;'),
    yes: WK.includes('private static bool on(Friend? f) => AgentWorkFlags.On && f != null && SAgentChat.shown(f);') && CH.includes('internal static bool shown(Friend f) => eligible(f) && SChatPrefs.isAgentChat(f.walletAddress.ToString());') && CH.includes('private static bool eligible(Friend f) => AgentLookFlags.On && canBe(f);'),
    size: RU.includes('public static AgentWord? read(byte[] raw, int protocolLength) { if (raw.Length > MaxPacket) return null; try') && RU.includes('MaxPacket = 2048, MaxDepth = 4, MaxLabel = 24'),
    harmless: !/SPayments|Transaction|nickname|setLastMessage|addMessageWithType|unreadMessageCount|Navigation|displaySpixiAlert|SThreads\.(?:arrived|count|opened|want|fresh)|WakeLock|SPushService|showLocalNotification/.test(WK + PW),
    typing: SP.includes('if (!SAgentWork.speaks(friend)) handleFriendIsTyping(friend, group_sender_address);'),
  });

  row('c2', 'the app says two words to an agent', {
    words: [...RU.matchAll(/\\"type\\":\\"(\w+)\\"/g)].map((m) => m[1]).join() === 'mode,stop',
    one: count(WK, 'sendAppProtocolData(') === 1 && count(WK, 'say(f, AgentWire.') === 2,
    open: PG.includes('SAgentWork.opened(friend); askCapabilitiesOnce();') && where(/SAgentWork\.opened\(/) === 'SingleChatPage.xaml.cs',
    chosen: CH.includes('bool was = shown(f); SChatPrefs.setAgentAnswer(f.walletAddress.ToString(), answer == true); SAgentWork.chosen(f, was, answer == true);') && where(/SAgentWork\.chosen\(/) === 'SAgentChat.cs',
    claims: WK.includes('private static void mode(Friend f, bool show) { if (!SAgentChat.claims(f)) return;'),
    tap: PW.includes('if (n != selectedChannel) Logging.warn("ixian:agentstop refused"); else SAgentWork.stop(friend, n,') && where(/SAgentWork\.stop\(/) === 'SingleChatPage.Work.cs' && PG.includes('else if (onWorkVerb(current_url)) { }'),
  });

  const VO = body(rd('Spixi/VoIP/VoIPManager.cs'), 'public static bool rejectCallWithMessage(');
  const sends = [...PG.matchAll(/(.{0,90})(?:CoreStreamProcessor\.sendChatMessage\(friend, |StreamProcessor\.sendSpixiMessage\(friend, spixi_message, null, (?!null))/g)].map((m) => /if \(!SAgentWork\.hold\(friend, spixi_message, (?:friend_message|cm)\.id\)\) $/.test(m[1]));
  row('c3', 'a new message of the user waits while its thread stops', { all: sends.length === 4 && sends.every(Boolean), five: where(/SAgentWork\.hold\(/) === Array(4).fill('SingleChatPage.xaml.cs').join() + ',VoIPManager.cs',
    decline: /if \(friend == null \|\| hasSession\(session_id\)\) \{ return false; \}/.test(VO) && VO.includes('if (!SAgentWork.hold(friend, spixi_message, fm.id)) CoreStreamProcessor.sendChatMessage(friend, fm, 0);') && VO.indexOf('rejectCall(session_id);') < VO.indexOf('SAgentWork.hold(') });

  row('c4', 'what waits is not lost', {
    start: NODE.includes('streamProcessor.start(); SAgentWork.sendLeft();') && where(/SAgentWork\.sendLeft\(/) === 'Node.cs',
    gone: rd('Spixi/Meta/SThreads.cs').includes('public static void forget(string? address) { SAgentWork.forget(address); lock (gate)') && where(/SAgentWork\.forget\(/) === 'SContacts.cs,SThreads.cs' && rd('Spixi/Utils/SContacts.cs').includes('SAgentWork.forget(friend.walletAddress.ToString()); if (!friend.deleteHistory())'),
    answer: NODE.includes('Utils.getChatPage(friend)?.rowElsewhere(friend_message, channel); SAgentWork.answered(friend, channel, friend_message);'),
    disk: WK.includes('of(f, m.channel)?.stopping == true && done("keep a message", () => File.AppendAllText('),
  });

  row('c5', 'the page and the row show the state', {
    change: PW.includes('string[] now = SAgentWork.stateOf(friend, selectedChannel); if (AgentChatRules.changed(ref workPushed, string.Join("\\n", now))) Utils.sendUiCommand(this, "setAgentWork", now);') && where(/"setAgentWork"/) === 'SingleChatPage.Work.cs',
    reset: PG.includes('threadsPushed = ThreadsNone; workPushed = "0";'), tick: PG.includes('pushThreads(); pushWork();'), thread: rd('Spixi/Pages/Chat/SingleChatPage.Threads.cs').includes('pushThreads(); pushWork(); if (!other) return;'),
    row: HOME.includes('if (SAgentWork.rowOf(friend) is string work) { excerpt = work; excerptSender = ""; excerptKind = "working"; } else if (friend.isTyping)'), home: HOME.includes('SAgentChat.tickRows(); SAgentWork.tickRows(); updateContactStatus();'),
  });

  const names = [...(/Rows = \{([\s\S]*?)\};/.exec(rd('Spixi/Utils/SwitchRowRules.cs')) || ['', ''])[1].matchAll(/\("([a-z0-9]+)", (\w+)\.\w+\)/g)].map((m) => m[1]);
  const dev = [...(/const SWITCH_ROWS = \[([\s\S]*?)\n {2}\];/.exec(raw('src/shells/dev.html')) || ['', ''])[1].matchAll(/\['([a-z0-9]+)', '((?:[^'\\]|\\.)*)'\]/g)][18] || ['', '', ''];
  row('c6', 'one switch, ON without a stored value', {
    init: count(SF, 'PhoneFontFlags.read(); SeenNowFlags.read(); AgentWorkFlags.read(); AlbumGeoFlags.read(); AvatarHealFlags.read(); bool dev = false;') === 1 && where(/AgentWorkFlags\.read\(/) === 'SpixiFlags.cs',
    on: WK.includes('public static class AgentWorkFlags { public const string WorkKey = "flagAgentWork"; public static bool On { get; private set; } = true;'),
    asks: where(/AgentWorkFlags\.On\b/) === 'SAgentWork.cs,SAgentWork.cs,SAgentWork.cs,SwitchRowRules.cs'.replace(',SwitchRowRules.cs', ''),
    rows: names[18] === 'agentwork' && names.length === 21 && dev[1] === 'agentwork' && dev[2].includes('— flagAgentWork (next start)'),
  });

  const NEW = /\/(?:SAgentWork|AgentWorkRules|SingleChatPage\.(?:Work|Threads)|SThreads|SAgentChat)\.cs$/, hooked = files.filter((f) => /SAgentWork|AgentWorkFlags|onWorkVerb|pushWork|workPushed/.test(raw(f)) && !NEW.test(f));
  const left = hooked.filter((f) => /SAgentWork|AgentWork|onWorkVerb|pushWork|workPushed/.test(agentBack(raw(f))));
  row('c7', 'the undo of the older pins takes every hook out: ' + JSON.stringify(left), { read: hooked.length === 8, left: left.length === 0 });

  const logs = [...(WK + ' ' + PW).matchAll(/Logging\.\w+\((.*?)\);/g)].map((m) => m[1]), whats = [...WK.matchAll(/\bdone\((?!string what)(.{0,30})/g)].map((m) => m[1]);
  row('c8', 'a log line holds fixed words and the type of an exception', { some: logs.join('|') === '"agent work: could not " + what + " (" + e.GetType().Name + ")"|flagsLine(On)|"ixian:agentstop refused"', plain: whats.length === 7 && whats.every((x) => /^"[a-z ]+", \(\) =>/.test(x)), silent: !take.includes('Logging.') && !RU.includes('Logging.') });
}

/* The agent chat, C#: the glue that the harness cannot compile (SAgentChat.cs and the page files), as SOURCE TEXT: comments out,
 * white space collapsed. The rules, the two stored values, the batch and the switch run in scripts/csh/AgentChatTests.cs.
 *   a1 leaves    — the four places where the favourite leaves also forget the agent answer, for the same address; no fifth
 *                  setFavorite(…, false); the wipe clears Preferences.Default, the only container that SChatPrefs.Agent.cs uses.
 *   a2 verb      — both pages give the verb to SAgentChat.onVerb with their own `friend` and latch, after `e.Cancel = true`, the shared
 *                  verbs and (chat page) the guard of the page without a contact; no string test before it in either chain is a
 *                  prefix of the verb; onVerb: the refusal before any store, one fixed log line, then store, push, row, in that order.
 *   a3 chat push — the one push in updateScreen, after setNickname; the latch is reset in onLoad before its updateScreen(), which
 *                  runs after setChatMode and setCaps and before the task that loads the messages.
 *   a4 info push — the one push in ContactDetails.updateScreen, before the return of a group; the latch reset at the top of onLoad.
 *   a5 rows      — both addChat sites: the word is noted before the push; the full flush adds its 13 arguments as before and then
 *                  extendRow; the lone push goes through SAgentChat.sendUiCommand with 14; the tick runs in HomePage.updateScreen.
 *   a6 switch    — every entrance tests AgentLookFlags.On: eligible (state, info row, row word), the refusal, the tick; no stored
 *                  value is read outside `shown` and `state`; the flag is read in SpixiFlags.init.
 *   a7 sources   — the app names the id once and ids() does not list it; the connection test is that of the warning bar; offline
 *                  reads the hidden presence, the shown state and the last sighting.
 *   a8 no copy    — over every .cs file of Spixi/: no hook that undo.mjs takes out stands more often than at its places above (a1–a7 hold
 *                  the places; a missing hook is red there, a copy anywhere is red here).
 * LIMITS: text, not behaviour; these files are compiled only by the app build. Breaks: breaks-a.mjs. */
import { readdirSync } from 'node:fs';

export default async function ({ ok, root, stripCode, readFileSync, join }) {
  const rd = (f) => stripCode(readFileSync(join(root, f), 'utf8')).replace(/\s+/g, ' ');
  const count = (t, s) => t.split(s).length - 1;
  const row = (id, text, keys) => { const bad = Object.keys(keys).filter((k) => keys[k] !== true); ok(bad.length === 0, '★ ag1 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  /* the block after `sig` (once in the text), by brace matching outside string literals; '' = not found */
  const body = (t, sig) => {
    if (count(t, sig) !== 1) return '';
    const at = t.indexOf('{', t.indexOf(sig) + sig.length);
    for (let i = at, d = 0; i < t.length; i++) {
      if (t[i] === '"' || t[i] === "'") { const q = t[i]; for (i++; i < t.length && t[i] !== q; i++) if (t[i] === '\\') i++; continue; }
      if (t[i] === '{') d++; else if (t[i] === '}' && --d === 0) return t.slice(at, i + 1);
    }
    return '';
  };
  const order = (t, ...parts) => { let at = -1; for (const p of parts) { at = t.indexOf(p, at + 1); if (at < 0) return false; } return true; };
  const CHAT = rd('Spixi/Pages/Chat/SingleChatPage.xaml.cs'), INFO = rd('Spixi/Pages/Contacts/ContactDetails.xaml.cs'), HOME = rd('Spixi/Pages/Home/HomePage.xaml.cs');
  const CON = rd('Spixi/Utils/SContacts.cs'), AG = rd('Spixi/Utils/SAgentChat.cs'), PREF = rd('Spixi/Meta/SChatPrefs.Agent.cs');
  const PROTO = rd('Spixi/Utils/SpixiProtocols.cs'), SETTINGS = rd('Spixi/Pages/Settings/SettingsPage.xaml.cs'), FLAGS = rd('Spixi/Utils/SpixiFlags.cs');

  const leaves = (a) => 'SChatPrefs.forgetAgent(' + a + '); SChatPrefs.setFavorite(' + a + ', false);';
  row('a1', 'the stored answer leaves with the contact at the four places of the favourite, and with the wipe', {
    decline: count(CHAT, 'if (requestRemoved) { ' + leaves('friend.walletAddress.ToString()')) === 1,
    declineHome: count(HOME, 'if (removed) { status = "ok"; ' + leaves('friend.walletAddress.ToString()')) === 1,
    group: count(CON, leaves('group.walletAddress?.ToString()')) === 1,
    contact: count(CON, leaves('friend.walletAddress?.ToString()')) === 1,
    noFifth: [CHAT, INFO, HOME, CON].reduce((n, t) => n + (t.match(/setFavorite\([^;]*, false\);/g) || []).length, 0) === 4,
    wipe: count(SETTINGS, 'Preferences.Default.Clear();') === 1 && count(PREF, 'Preferences.') === count(PREF, 'Preferences.Default.') && count(PREF, 'Preferences.Default.') === 3,
  });

  const VERB = 'else if (SAgentChat.onVerb(current_url, this, friend, ref agentPushed)) { }';
  const nav = (t) => body(t, 'private void onNavigating(object sender, WebNavigatingEventArgs e)');
  /* the string tests before the verb: none may be a prefix of it */
  const before = (t) => { const s = nav(t); return [...s.slice(0, s.indexOf(VERB)).matchAll(/"(ixian:[^"]*)"/g)].map((m) => m[1]); };
  const swallow = (l) => l.some((p) => 'ixian:agentchat:on'.startsWith(p) || 'ixian:agentchat:off'.startsWith(p));
  const shared = [...body(rd('Spixi/Utils/SpixiContentPage.cs'), 'onNavigatingGlobal(string url)').matchAll(/"(ixian:[^"]*)"/g)].map((m) => m[1]);
  const on = body(AG, 'public static bool onVerb(');
  row('a2', 'the verb: one site per page for its own contact, no earlier prefix swallows it, refused before anything is stored', {
    chat: count(CHAT, 'SAgentChat.onVerb(') === 1 && order(nav(CHAT), 'e.Cancel = true;', 'onNavigatingGlobal(current_url)', 'onLoad();', 'else if (friend == null &&', VERB),
    info: count(INFO, 'SAgentChat.onVerb(') === 1 && order(nav(INFO), 'e.Cancel = true;', 'onNavigatingGlobal(current_url)', 'onLoad();', VERB),
    noPrefix: before(CHAT).length > 1 && before(INFO).length > 1 && shared.length > 3 && !swallow(before(CHAT)) && !swallow(before(INFO)) && !swallow(shared),
    refusal: on.includes('string refused = AgentChatRules.refusal(AgentLookFlags.On, canBe(f), answer, () => claims(f)); if (refused.Length > 0) { Logging.warn("ixian:agentchat refused: " + refused); if (refused == AgentChatRules.NoClaim) lock (page) { sent = "?"; push(page, f, ref sent); } return true; }'),
    order: order(on, 'refused.Length > 0', 'SChatPrefs.setAgentAnswer(f.walletAddress.ToString(), answer == true);', 'push(page, f, ref sent);', 'UIHelpers.pushChatRowLive(f);', 'return true;'),
    oneLog: count(AG, 'Logging.') === 1,
    row: AG.includes('AgentChatRules.infoRow(eligible(f), shown(f), () => claims(f))'),
  });

  const PUSH = 'SAgentChat.push(this, friend, ref agentPushed);';
  const load = body(CHAT, 'private void onLoad()'), tick = body(CHAT, 'public override void updateScreen()');
  row('a3', 'the chat page: one push per tick after the name, the first one after setChatMode and setCaps and before the messages', {
    site: count(CHAT, PUSH) === 1 && order(tick, 'setNickname = friend.nickname; }', PUSH, 'if (friend.bot)'),
    reset: count(CHAT, 'agentPushed = AgentChatRules.ChatUnsent;') === 2 && order(load, 'setNickname = ""; agentPushed = AgentChatRules.ChatUnsent;', 'updateScreen();'),
    first: order(load, '"setChatMode"', 'Utils.sendUiCommand(this, "setCaps", caps);', 'updateScreen();', 'Task.Run(', 'loadShown();') && load.indexOf('loadShown();') > load.indexOf('updateScreen();'),
  });

  const infoTick = body(INFO, 'public override void updateScreen()');
  row('a4', 'the chat info page: one push per tick, also reached for a group; the latch resets first in onLoad', {
    site: count(INFO, PUSH) === 1 && order(infoTick, PUSH, 'if (isGroup) { return; }'),
    reset: body(INFO, 'private void onLoad()').startsWith('{ shellOverlayOpen = false; agentPushed = AgentChatRules.InfoUnsent;') && count(INFO, 'agentPushed = AgentChatRules.InfoUnsent;') === 2,
  });

  const flush = body(HOME, 'private void loadChats()'), lone = body(HOME, 'public void updateChat(Friend friend, bool typingEdge = false)');
  row('a5', 'the chats rows: the word is noted before each push and added only behind the arguments of the base', {
    lone: /SAgentChat\.noteRow\(friend, fmh\.walletAddress\); SAgentChat\.sendUiCommand\(this, "addChat", fmh\.walletAddress, [^;]*typingEdge \? "1" : ""\);/.test(lone),
    flushNote: count(flush, 'helper_msgs.Add(helper_msg); SAgentChat.noteRow(friend, helper_msg.walletAddress);') === 1,
    flush: /chatsBatch\.add\("addChat", helper_msg\.walletAddress, [^;]*SReactionFlags\.has\(helper_msg\.walletAddress\)\.ToString\(\)\); SAgentChat\.extendRow\(chatsBatch, helper_msg\.walletAddress\);/.test(flush),
    sites: count(HOME, '"addChat"') === 2,
    tail: AG.includes('Utils.sendUiCommand(page, command, AgentChatRules.rowTail(noted(row[0]), SThreads.rowMark(row[0])) is { Length: > 0 } tail ? row.Concat(tail).ToArray() : row);') && AG.includes('{ if (AgentChatRules.rowTail(noted(address), SThreads.rowMark(address)) is { Length: > 0 } tail) batch.extendLast(["", .. tail]); }'),
    tick: count(body(HOME, 'public override void updateScreen()'), 'SAgentChat.tickRows(); SAgentWork.tickRows(); updateContactStatus();') === 1,
  });

  const rows = body(AG, 'public static void tickRows()');
  row('a6', 'the switch at every entrance; the tick walks only the rows it pushed', {
    eligible: AG.includes('bool eligible(Friend f) => AgentLookFlags.On && canBe(f);') && count(AG, 'AgentLookFlags.On') === 3,
    reads: count(AG, 'SChatPrefs.isAgentChat(') === 1 && count(AG, 'SChatPrefs.isAgentAsked(') === 1 && AG.includes('shown(Friend f) => eligible(f) && SChatPrefs.isAgentChat(') && AG.includes('eligible(f) && SChatPrefs.isAgentAsked('),
    tick: rows.startsWith('{ if (!AgentLookFlags.On || Environment.TickCount64 - rowsAt < ConnectedSpan.LookEveryMs) return;') && !/foreach \([^)]*FriendList/.test(rows),
    gone: order(rows, 'if (f != null && rowWord(f) == row.Value) continue;', 'rows.Remove(row.Key);', 'if (f != null) UIHelpers.pushChatRowLive(f);'),
    init: count(body(FLAGS, 'public static void init()'), 'AgentLookFlags.read();') === 1,
  });

  const bar = 'NetworkClientManager.getConnectedClients(true).Count() > 0';
  row('a7', 'the claim, the connection and "offline" come from the existing sources', {
    id: count(PROTO, '"spixi.agent.1"') === 1 && !body(PROTO, 'public static List<byte[]> ids(bool presenceHidden)').includes('AgentId') && body(PROTO, 'public static List<byte[]> ids(bool presenceHidden)').length > 0,
    bar: tick.includes('if (' + bar + ')') && AG.includes('() => ' + bar + ')'),
    clocks: AG.includes('span.look(Environment.TickCount64, DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),'),
    offline: AG.includes('AgentChatRules.knownOffline(connectedSec(), PresenceDisplay.presenceHidden(f), PresenceDisplay.shownOnline(f), PresenceDisplay.lastSightingNetwork(f), Clock.getNetworkTimestamp());'),
  });

  const P = 'Spixi/Pages/', CHAT_F = P + 'Chat/SingleChatPage.xaml.cs', INFO_F = P + 'Contacts/ContactDetails.xaml.cs', HOME_F = P + 'Home/HomePage.xaml.cs';
  const MAX = {
    'SChatPrefs.forgetAgent(': { [CHAT_F]: 1, [HOME_F]: 1, 'Spixi/Utils/SContacts.cs': 2 },
    'SAgentChat.tickRows(': { [HOME_F]: 1 }, 'SAgentChat.extendRow(': { [HOME_F]: 1 }, 'SAgentChat.noteRow(': { [HOME_F]: 2 }, 'SAgentChat.sendUiCommand(': { [HOME_F]: 1 },
    'SAgentChat.push(': { [CHAT_F]: 1, [INFO_F]: 1 }, 'SAgentChat.onVerb(': { [CHAT_F]: 1, [INFO_F]: 1 },
    'agentPushed = AgentChatRules.': { [CHAT_F]: 2, [INFO_F]: 2 },
    'AgentLookFlags.read(': { 'Spixi/Utils/SpixiFlags.cs': 1 }, '("agentlook"': { 'Spixi/Utils/SwitchRowRules.cs': 1 },
  };
  const files = readdirSync(join(root, 'Spixi'), { recursive: true }).map((f) => 'Spixi/' + String(f).replace(/\\/g, '/')).filter((f) => f.endsWith('.cs') && !/\/(?:bin|obj)\//.test(f));
  const over = [];
  for (const f of files) {
    if (!/agent/i.test(readFileSync(join(root, f), 'utf8'))) continue;
    const t = rd(f);
    for (const [hook, at] of Object.entries(MAX)) if (count(t, hook) > (at[f] || 0)) over.push(f.split('/').pop() + ' ' + hook);
  }
  row('a8', 'no second copy of a hook in any C# file of the app: ' + JSON.stringify(over), { filesRead: files.length > 250, noCopy: over.length === 0 });
}

/* "Working" and Stop in an agent chat — the deliberate-break runner. BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-ag4/breaks.mjs [<break id> …]          the engine: ../pins-agt/break-lab.mjs
 *   kind 'csh'  — scripts/run-csh.mjs; the red tests of AgentWorkTests must be exactly `red` (a test of another class: with its class)
 *   kind 'pins' — pins-ag4/a-cs · kind 'page' — the bundle and the shells are built, then pins-ag4/b-page
 * A regression that is not written here is not covered. */
import { runBreaks } from '../pins-agt/break-lab.mjs';

const RU = 'Spixi/Utils/AgentWorkRules.cs', WK = 'Spixi/Utils/SAgentWork.cs', PW = 'Spixi/Pages/Chat/SingleChatPage.Work.cs', PT = 'Spixi/Pages/Chat/SingleChatPage.Threads.cs', PG = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs';
const SP = 'Spixi/Network/StreamProcessor.cs', NODE = 'Spixi/Meta/Node.cs', HOMECS = 'Spixi/Pages/Home/HomePage.xaml.cs', SF = 'Spixi/Utils/SpixiFlags.cs', CH = 'Spixi/Utils/SAgentChat.cs';
const JS = 'src/components/agent-work.js', COMP = 'src/components/composer.js', CHAT = 'src/shells/chat.html', HOME = 'src/shells/home.html', ITEM = 'src/components/chatlist-item.js';
const H1 = 'h1_a_packet_counts_only_from_a_contact_whose_chat_is_an_agent_chat', H2 = 'h2_each_field_has_one_type_and_a_wrong_one_refuses_the_packet', H3 = 'h3_the_size_is_measured_before_the_parse_and_the_depth_has_a_limit', H4 = 'h4_a_thread_that_does_not_exist_is_not_made';
const H5 = 'h5_ten_thousand_packets_change_the_page_one_time', H6 = 'h6_the_label_is_one_short_line_of_plain_text', H7 = 'h7_a_packet_with_a_known_id_is_taken_one_time', W1 = 'w1_the_times_of_the_line_and_of_the_button', W2 = 'w2_working_stands_on_the_page_of_its_thread_and_in_the_row';
const W3 = 'w3_a_row_goes_back_by_itself_when_the_time_is_over', S1 = 's1_stop_ends_only_the_thread_on_the_page_and_the_line_stands_behind_its_last_row', S2 = 's2_with_no_answer_the_stop_ends_at_the_limit_and_says_so', S3 = 's3_the_next_message_of_the_thread_waits_and_goes_out_in_order';
const S4 = 's4_what_waits_goes_out_after_a_restart', S5 = 's5_a_message_that_cannot_be_kept_goes_out_at_once', S6 = 's6_clear_chat_sends_what_waits_and_a_contact_that_is_gone_gets_nothing', S7 = 's7_a_stop_that_came_too_late_says_nothing_beside_the_whole_answer', M1 = 'm1_the_mode_goes_out_at_each_open_and_when_the_agent_chat_ends', OFF = 'the_switch_off_is_the_app_without_it';
const csh = (id, file, why, find, replace, red) => ({ id, kind: 'csh', file, why, find, replace, red: red.map((t) => (t.includes('.') ? t : 'AgentWorkTests.' + t)) });
const pin = (id, file, why, find, replace, red) => ({ id, kind: 'pins', file, why, find, replace, red });
const page = (id, file, why, find, replace, red) => ({ id, kind: 'page', file, why, find, replace, red });

runBreaks([
  csh('h-yes', WK, 'a contact with no yes counts', 'group != null || !on(f) || ', 'group != null || f == null || ', [H1]),
  csh('h-group', WK, 'a packet through a group counts', 'if (group != null || !on(f)', 'if (!on(f)', [H1]),
  csh('h-version', RU, 'another version is read', 'e.GetProperty("v").GetInt32() != 1 || ', '', [H2]),
  csh('h-thread-sign', RU, 'a thread below 0 is read', 't < 0 || ', '', [H2]),
  csh('h-state', RU, 'an unknown state is read', '!(type == Stopped || what is Working or Idle)', 'false', [H2]),
  csh('h-label-type', RU, 'null is a text', 'f.GetString() ?? throw new FormatException()', 'f.GetString() ?? ""', [H2]),
  csh('h-id-long', RU, 'an id of any length', 'id.Length > MaxId || ', '', [H2]),
  csh('h-size', RU, 'no limit of the size', 'if (raw.Length > MaxPacket) return null;', '', [H3]),
  csh('h-depth', RU, 'no limit of the depth', 'new JsonDocumentOptions { MaxDepth = MaxDepth }', 'new JsonDocumentOptions { MaxDepth = 5000 }', [H3]),
  csh('h-exists', WK, 'a thread that does not exist gets a state', ' || !SThreads.exists(f!, w.t)', '', [H4]),
  csh('h-often', RU, 'each packet counts', 'if (now - signAt < EveryMs) return false;', '', [H5, W1]),
  csh('h-bidi', 'Spixi/Utils/ThreadRules.cs', 'direction characters stay in a line', 'else if (k != System.Globalization.UnicodeCategory.Format || c.Value == 0x200D) line', 'else line', [H6, 'ThreadTests.c4_a_name_is_one_short_line_of_plain_text']),
  csh('h-cut', RU, 'a label of any length', 'ThreadList.nameOf(words, MaxLabel)', 'ThreadList.nameOf(words)', [H6]),
  csh('h-word', RU, 'the word of the app twice', 'words.Equals(Working, StringComparison.OrdinalIgnoreCase) ? "" : ', '', [H6]),
  csh('h-id', WK, 'a known packet counts again', 'if (w.id.Length > 0 && knownIds.Contains(key(f!) + w.id)) return true;', '', [H7]),
  csh('w-silence', RU, 'the line stays for a minute', 'SignMs = 30000', 'SignMs = 60000', [W1]),
  csh('w-idle', RU, 'idle hides Stop', 'lineUntil = Math.Min(lineUntil, now + GraceMs); return true;', 'lineUntil = stopUntil = Math.Min(lineUntil, now + GraceMs); return true;', [W1, W3]),
  csh('w-answer', RU, 'the answer does not end the line', 'lineUntil = Math.Min(lineUntil, now);', '', [H7, W1, W2]),
  csh('w-stopped', RU, '"stopped" without our word leaves the line', 'lineUntil = stopUntil = now; if (note', 'if (note', [W1, S1]),
  csh('w-own', WK, 'my own message is an answer', 'if (m.localSender || !on(f)) return;', 'if (!on(f)) return;', [W2]),
  csh('w-row-tick', WK, 'a row that ended by time stays', 'ended = works.Keys.Select(k => k.address).Distinct().Where(rowChanged).ToList()', 'ended = new List<string>()', [W3]),
  csh('w-latch', PW, 'the page gets each state again', 'if (AgentChatRules.changed(ref workPushed, string.Join("\\n", now)))', 'if (AgentChatRules.changed(ref workPushed, string.Join("\\n", now)) || true)', [H5, W2, 'ThreadTests.a_chat_with_only_the_main_chat_gets_no_push_and_a_group_goes_the_way_of_before']),
  csh('w-switch', PT, 'another thread shows the state of the old one', '            pushWork();\n', '', [W2]),
  csh('s-thread', PW, 'the verb stops a thread that is not on the page', 'if (n != selectedChannel)', 'if (n < 0)', [S1]),
  csh('s-twice', RU, 'a second tap sends a second word', '!stopping && now < stopUntil', 'now < stopUntil', [S1]),
  csh('s-limit', WK, 'no limit of our own', 'end(f, n, AgentThreadWork.Silent, at); show(f);', 'show(f);', [S2]),
  csh('s-late', RU, 'a late answer is not told', 'if (note == Silent) note = AgentWire.Stopped;', '', [S2]),
  csh('s-hold', WK, 'nothing waits', 'of(f, m.channel)?.stopping == true && done(', 'false && done(', [S2, S3, S4, S5, S6]),
  csh('s-order', WK, 'the stop is over before what waited is out', 'if (go.Length == 0) { s.ended(how);', 's.ended(how); if (go.Length == 0) {', [S3, S5]),
  csh('s-deleted', WK, 'a message that was deleted goes out', 'if (row == null || !string.IsNullOrEmpty(row.message)) Core', 'Core', [S3, S6]),
  csh('s-edited', WK, 'the old text goes out', 'if (row != null && m.type == SpixiMessageCode.chat) m.data = Encoding.UTF8.GetBytes(row.message);', '', [S3, S6]),
  csh('s-left', WK, 'what waited is not sent at the start', 'public static void sendLeft() => empty("*", true);', 'public static void sendLeft() => empty("*", false);', [S4, S5]),
  csh('s-again', WK, 'the file stays when it was sent', 'if (f != null || !goesOut || address != "*") File.Delete(path);', 'if (!goesOut) File.Delete(path);', [S4, S5, S6]),
  csh('s-nobody', WK, 'a contact that is not there at the start loses what waited', 'if (f != null || !goesOut || address != "*") File', 'File', [S4]),
  csh('h-window', WK, 'one packet is remembered', 'KnownIds = 64', 'KnownIds = 1', [H7]),
  csh('s-unread', WK, 'a file that was not read is deleted', 'if (read) done(', 'if (sent > 0) done(', [S5]),
  csh('s-disk', WK, 'a message that is not on the disk waits', 'done("keep a message", () =>', 'null != (object)done("keep a message", () =>', [S5]),
  csh('s-clear', WK, 'what waited is lost with "Clear chat"', 'empty(address ?? "*", address != null);', 'empty(address ?? "*", false);', [S6]),
  csh('s-whole', RU, '"Stopped" beside the whole answer', 'answeredToo ? "" : how', 'how', [S7]),
  csh('m-often', WK, 'the mode at each open', 'now - at < ModeEveryMs', 'now - at < 0', [M1]),
  csh('m-no', WK, '"no" to the question tells the agent', '(!agentChat && !was)', 'false', [M1]),
  csh('m-claim', WK, 'an agent with no word hears the mode', 'if (!SAgentChat.claims(f)) return;', '', [M1]),
  csh('switch', WK, 'the switch does not stop the receiver', 'if (!AgentWorkFlags.On || !AgentWire.isFor', 'if (!AgentWire.isFor', [OFF]),

  pin('c-hook', SP, 'a mini app gets the packet too', 'if (!SAgentWork.receive(friend, spixi_message.data, group_sender_address)) handle', 'SAgentWork.receive(friend, spixi_message.data, group_sender_address); handle', { c1: ['hook'], c7: ['left'] }),
  pin('c-group', SP, 'the member of a group is not told', 'SAgentWork.receive(friend, spixi_message.data, group_sender_address)', 'SAgentWork.receive(friend, spixi_message.data, null)', { c1: ['hook'], c7: ['left'] }),
  pin('c-open', PG, 'the open says nothing', 'SAgentWork.opened(friend); ', '', { c2: ['open'] }),
  pin('c-hold', PG, 'a caption does not wait', 'if (!SAgentWork.hold(friend, spixi_message, cm.id)) ', '', { c3: ['all', 'four'] }),
  pin('c-start', NODE, 'the start does not look', ' SAgentWork.sendLeft();', '', { c4: ['start'] }),
  pin('c-answer', NODE, 'the answer is not told', ' SAgentWork.answered(friend, channel, friend_message);', '', { c4: ['answer'] }),
  pin('c-reset', PG, 'a new document gets no state', ' workPushed = "0";', '', { c5: ['reset'] }),
  pin('c-row', HOMECS, 'the row asks after "typing"', 'if (SAgentWork.rowOf(friend) is string work) {', 'if (!friend.isTyping && SAgentWork.rowOf(friend) is string work) {', { c5: ['row'], c7: ['left'] }),
  pin('c-switch', SF, 'the switch is not read', '            AgentWorkFlags.read();\n', '', { c6: ['init'], c7: ['read'] }),
  pin('c-was', CH, 'the end of an agent chat is not told', 'SAgentWork.chosen(f, was, answer == true);', 'SAgentWork.chosen(f, false, answer == true);', { c2: ['chosen'] }),
  pin('c-log', WK, 'a line names the thread', 'done("send", () => CoreStreamProcessor', 'done("send" + words, () => CoreStreamProcessor', { c8: ['plain'] }),

  pin('c-clear', 'Spixi/Utils/SContacts.cs', 'the rows go before what waits is sent', 'SAgentWork.forget(friend.walletAddress.ToString()); if', 'if', { c4: ['gone'], c7: ['read'] }),
  page('p-album', CHAT, 'a photo of an album is no row', 'getRow: (id) => rows.get(id)', 'getRow: (id) => box.querySelector(\'[data-msgid="\' + id + \'"]\')', { P6: ['album'] }),
  page('p-focus', COMP, 'Stop keeps the focus', "if (!byTouch && matchMedia('(hover: hover)').matches) input.focus(); else action.blur();", '', { P5: ['focus', 'mouse', 'touch'] }),
  page('p-touch', COMP, 'a finger on a device with a pointer opens the keyboard', 'if (!byTouch && matchMedia', 'if (matchMedia', { P5: ['touch'] }),
  page('p-other', JS, 'the end of a stop is said for another thread', 'was = n === thread ? now : \'\'', 'was = now', { P6: ['quiet'] }),
  page('p-keep', CHAT, 'the line stays where it was', 'agentChat.keep(); agentWork.keep();', 'agentChat.keep();', { P2: ['afterRender', 'afterRow', 'noLabel', 'one', 'text'], P5: ['busy'], P6: ['album', 'both', 'silent', 'stays', 'stopped'] }),
  page('p-pill', CHAT, 'the typing pill beside the line', 'if (agentWork.on) return;   // the line says more', '', { P2: ['stillNone'] }),
  page('p-html', JS, 'the label is markup', 'b.textContent = label;', 'b.innerHTML = label;', { P2: ['text'] }),
  page('p-said', JS, 'each label is said', 'else if (lineOn && !said)', 'else if (lineOn)', { P3: ['again', 'once'] }),
  page('p-text', COMP, 'Stop stays with a text in the field', "&& !composerCtx.has(el) && !hasText() && !mediaN();", "&& !composerCtx.has(el) && !mediaN();", { P4: ['send'], P5: ['canWrite'] }),
  page('p-reply', COMP, 'Stop stays with a reply', "&& !composerCtx.has(el) && !hasText() && !mediaN();", "&& !hasText() && !mediaN();", { P4: ['edit', 'reply'] }),
  page('p-guard', COMP, 'a double tap on Send stops the agent', 'if (performance.now() - stopFlipAt < STOP_GUARD_MS) return;', '', { P5: ['guard', 'once'] }),
  page('p-finger', COMP, 'the button changes under a finger', 'if (pressed && stopHere !== stopNext) return;', '', { P5: ['finger'] }),
  page('p-busy', COMP, 'a stop that runs takes a tap', "if (!s || s.state !== '1') return;", 'if (!s) return;', { P5: ['once'] }),
  page('p-note', JS, 'the line of a stop stands at the end', 'if (at && at.parentNode === log) at.after(note); else if (after) note.remove(); else log.append(note);', 'log.append(note);', { P6: ['rowGone', 'stays', 'stopped'] }),
  page('p-peer', CHAT, 'another contact gets the state', "agentWork.setAgentWork('0'); closePay", 'closePay', { P7: ['button', 'line', 'note'] }),
  page('p-draft', HOME, 'a draft hides the work', " || excerptKind === 'working';", ';', { P8: ['bare', 'text', 'tick', 'working'] }),
  page('p-kind', HOME, 'the page does not know the kind', "'reaction', 'text', 'working',", "'reaction', 'text',", { P8: ['bare', 'tick', 'working'] }),
  page('p-tick', HOME, 'a presence tick takes the work away', " || c.excerpt.type === 'working')", ')', { P8: ['tick'] }),
  page('p-offline', ITEM, '"Offline" beside the work', "(excerpt.type === 'typing' || excerpt.type === 'working')", "(excerpt.type === 'typing')", { P8: ['bare'] }),
], { pins: ['pins-ag4/a-cs', /^ {2}✗ ag4 (c\d+) .*failing: (\[[^\]]*\])$/gmu], page: ['pins-ag4/b-page', /^ {2}✗ ag4 (P\d+) .*failing: (\[[^\]]*\])$/gmu] });

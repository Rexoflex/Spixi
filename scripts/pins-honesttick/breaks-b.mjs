/* A message that Core could not decrypt — the C# side: the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-honesttick/breaks-b.mjs [--dry] [<break id> ...]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and `../Ixian-Core` linked
 * beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in ONE file (`find` must stand exactly
 * once), the run, and the file is put back.
 *   kind 'pins' - `node scripts/run-pins.mjs --root <copy> pins-honesttick/b-cs`; a red row is read as its id (`★ honesttick <id> ...`) and
 *                 the key list after `failing: `. PASS = the red rows AND their failing keys are exactly `red`.
 *   kind 'csh'  - `node scripts/run-csh.mjs` in the copy; PASS = the red tests are exactly `red` (a bare name = OpenFailRulesTests.<name>;
 *                 another class is written `Class.name`) and nothing else is red.
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. The red sets were TRACED by reading
 *   b-cs.mjs and the tests, then OBSERVED (the full run is in the builder's report). A break that turns several rows or keys red says so in
 *   `red` and in `why`; the `whole` key of b2 is red with every OpenFail.cs break (the file is held whole). `--dry` checks only that every
 *   `find` stands exactly once. The csh breaks need the .NET SDK of the harness (run-csh.mjs). The Core breaks (o1, o2) edit a COPY of the
 *   sibling Ixian-Core (cpSync, no .git) and put the link back after; they need `../Ixian-Core` beside the repo.
 * firstrow re-base: k1x and k4x follow the longer notice expression; six csh breaks name one of the two new tests in `red` too. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SP = 'Spixi/Network/StreamProcessor.cs', SCP = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', OF = 'Spixi/Utils/OpenFail.cs', OR = 'Spixi/Utils/OpenFailRules.cs';
const SL = 'Spixi/Utils/SystemLineRules.cs', UR = 'Spixi/Utils/UnreadRule.cs', SF = 'Spixi/Utils/SpixiFlags.cs', RU = 'Spixi/Utils/SwitchRowRules.cs';
const CORE_SM = '../Ixian-Core/Streaming/StreamMessage.cs';
const CSHP = 'scripts/csh/csh.csproj', LANG = (c) => 'Spixi/Resources/Raw/lang/' + c + '.txt';
const B = ['pins-honesttick/b-cs'];
const CALL = '            if (OpenFail.take(rdr, fireLocalNotification, alert)) { return rdr; }\n';
const W = (...k) => [...k, 'whole'].sort();
/* the five tests of SwitchRowTests that read the table (the table, the verbs, the store, the positions, the count) */
const SWITCH_ROW_TESTS = ['SwitchRowTests.eight_rows_devpage_reader_absent', 'SwitchRowTests.every_name_maps_to_its_key', 'SwitchRowTests.positions_argument',
  'SwitchRowTests.store_only_in_dev_mode_with_a_good_tail', 'SwitchRowTests.table_order_and_keys'];

const BREAKS = [
  /* ===== b1 the call ===== */
  { id: 'p1', kind: 'pins', file: SP, why: 'the call stands after the channel line (not directly after the null-payload return)',
    find: CALL + '            int channel = spixi_message.channel;\n', replace: '            int channel = spixi_message.channel;\n' + CALL,
    red: { b1: ['place'] } },
  { id: 'p2', kind: 'pins', file: SP, why: 'StreamProcessor.cs grows by one line (a comment above the call)',
    find: CALL, replace: '            // the notice\n' + CALL,
    red: { b1: ['lines'] } },
  { id: 'p3', kind: 'pins', file: SP, why: 'a code line elsewhere in StreamProcessor.cs changes (the reserved-id warning)',
    find: 'Logging.warn("chat: a message with a reserved one-byte id was dropped");', replace: 'Logging.warn("chat: a message with a reserved id was dropped");',
    red: { b1: ['codeIsBase'] } },
  /* ===== b2 the glue ===== */
  { id: 'g1', kind: 'pins', file: OF, why: 'the switch is read inside the failure test\'s try (not the first statement)',
    find: '        if (!OpenFailFlags.On) return false;\n        try\n        {\n            if (!OpenFailRules', replace: '        try\n        {\n            if (!OpenFailFlags.On) return false;\n            if (!OpenFailRules',
    red: { b2: W('onlyTestFallsBack', 'switchFirst', 'test') } },
  { id: 'g2', kind: 'pins', file: OF, why: 'the failure test is turned round (originalData == null)',
    find: 'rdr.streamMessage.originalData != null))', replace: 'rdr.streamMessage.originalData == null))',
    red: { b2: W('onlyTestFallsBack', 'test') } },
  { id: 'g3', kind: 'pins', file: OF, why: 'an exception of the failure test is handled (true) instead of the old path',
    find: '        catch (Exception) { return false; }\n', replace: '        catch (Exception) { return true; }\n',
    red: { b2: W('end', 'onlyTestFallsBack', 'test') } },   // end: a second `return true;`
  { id: 'g4', kind: 'pins', file: OF, why: 'the house rule loses `approved` (a request counts as a contact)',
    find: 'friend.type == FriendType.Normal && friend.approved && friend.state', replace: 'friend.type == FriendType.Normal && friend.state',
    red: { b2: W('house') } },
  { id: 'g5', kind: 'pins', file: OF, why: 'newestIsNotice reads a one-byte line as the notice too (isReservedId)',
    find: 'SystemLineRules.isOpenFailNoticeId(lm.id)', replace: 'SystemLineRules.isReservedId(lm.id)',   // round 1 fix: the newest row is read as `lm`
    red: { b2: W('newest') } },
  { id: 'u1', kind: 'pins', file: OF, why: 'round 1 fix: the newest row is the notice also when it is not a standard row (a peer\'s requestFunds, file, invite or reaction with a notice-shaped id)',
    find: ' && lm.type == FriendMessageType.standard', replace: '',
    red: { b2: W('newest', 'newestStandard') } },
  { id: 'u2', kind: 'pins', file: OF, why: 'round 1 fix: the newest row is the notice also when it is a local sender row',
    find: ' && !lm.localSender', replace: '',
    red: { b2: W('newest', 'newestRemote') } },
  { id: 'a1', kind: 'pins', file: OF, why: 'round 1 fix: written is true although the add call returned no row (the `!= null` is gone)',
    find: 'fireLocalNotification, alert) != null;', replace: 'fireLocalNotification, alert) != null || true;',
    red: { b2: W('written') } },
  { id: 'a2', kind: 'pins', file: OF, why: 'round 1 fix: written is set to true after the call whatever it returned (the old shape)',
    find: 'fireLocalNotification, alert) != null;\n', replace: 'fireLocalNotification, alert) != null;\n                written = true;\n',
    red: { b2: W('written') } },
  { id: 'g6', kind: 'pins', file: OF, why: 'wantsReceipt is always true (typing and receipts get a notice)',
    find: 'coreLeaves, rdr.streamMessage.requireRcvConfirmation,', replace: 'coreLeaves, true,',
    red: { b2: W('receipt') } },
  { id: 'g7', kind: 'pins', file: OF, why: 'a handled packet returns false (the caller runs the old path after the notice)',
    find: '        return true;\n    }\n}', replace: '        return false;\n    }\n}',
    red: { b2: W('end', 'onlyTestFallsBack') } },
  { id: 'g9', kind: 'pins', file: OF, why: 'a throw AFTER the failed test falls back to the old path (the empty row and the receipt) — a CASCADE: without the `o = default` catch the second try has no end, so the in-try keys go red too',
    find: 'catch (Exception) { o = default; }', replace: 'catch (Exception) { return false; }',
    red: { b2: W('coreLeaves', 'house', 'newest', 'noNoticeOnThrow', 'onlyTestFallsBack') } },
  { id: 'g10', kind: 'pins', file: OF, why: 'a read that can throw (the friend\'s metaData) moves into the failure test\'s try: its throw would be the old path',
    find: '            if (!OpenFailRules.decryptFailed(', replace: '            var probe = rdr.friend!.metaData.lastMessage;\n            if (!OpenFailRules.decryptFailed(',
    red: { b2: W('onlyTestFallsBack', 'test') } },
  { id: 'g8', kind: 'pins', file: OR, why: 'decryptFailed is true for an unencrypted message',
    find: '=> encrypted && !decrypted;', replace: '=> encrypted || !decrypted;',
    red: { b2: ['rule'] } },
  /* ===== b3 the notice ===== */
  { id: 'n1', kind: 'pins', file: OF, why: 'the notice goes to channel 1',
    find: 'friend!.walletAddress, 0, text,', replace: 'friend!.walletAddress, 1, text,',
    red: { b2: ['whole'], b3: ['args', 'insideNotice'] } },
  { id: 'n2', kind: 'pins', file: OF, why: 'the notice is a requestAdd row, not standard',
    find: 'FriendMessageType.standard, friend!.walletAddress', replace: 'FriendMessageType.requestAdd, friend!.walletAddress',
    red: { b2: ['whole'], b3: ['args', 'insideNotice'] } },
  { id: 'n3', kind: 'pins', file: OF, why: 'the notice is written for every handled packet (not only for o.Notice)',
    find: 'if (o.Notice)', replace: 'if (true || o.Notice)',
    red: { b2: ['whole'], b3: ['insideNotice', 'nativeText'] } },
  { id: 'n4', kind: 'pins', file: OF, why: 'the glue sends a receipt that names the packet id',
    find: 'fireLocalNotification, alert) != null;\n', replace: 'fireLocalNotification, alert) != null;\n                StreamProcessor.sendReceivedConfirmation(friend, rdr.streamMessage.id, 0);\n',
    red: { b2: ['whole'], b3: ['noPacketId', 'noReceipt'] } },
  { id: 'n5', kind: 'pins', file: OF, why: 'the notice reads another native key',
    find: '_SL("chat-open-failed")', replace: '_SL("chat-open-fail")',
    red: { b2: ['whole'], b3: ['nativeText'] } },
  /* ===== b4 the read line ===== */
  { id: 'r1', kind: 'pins', file: SCP, why: 'the notice id takes a msgRead again (the added test is gone)',
    find: ' || SystemLineRules.isOpenFailNoticeId(message.id)))', replace: '))',
    red: { b4: ['inMember', 'once'] } },
  { id: 'r2', kind: 'pins', file: SCP, why: 'another line of SingleChatPage changes (a comment of the same member)',
    find: 'never for the added-to-group line {7} (#1231)', replace: 'never for the added-to-group line (#1231)',
    red: { b4: ['fileIsBase'] } },
  { id: 'r3', kind: 'pins', file: SCP, why: 'SingleChatPage grows by one line',
    find: '        private void updateMessageReadStatus(FriendMessage message, int channel, bool wasSeen = false)\n', replace: '\n        private void updateMessageReadStatus(FriendMessage message, int channel, bool wasSeen = false)\n',
    red: { b4: ['fileIsBase', 'lines'] } },
  /* ===== b5 reserved ids ===== */
  { id: 's1', kind: 'pins', file: SL, why: 'isReservedId is one byte only (a peer can write the notice id)',
    find: 'return (id != null && id.Length == 1) || isOpenFailNoticeId(id);', replace: 'return id != null && id.Length == 1;',
    red: { b5: ['reserved'] } },
  { id: 's2', kind: 'pins', file: SL, why: 'the notice shape is eight bytes',
    find: 'id.Length == 9 && id[0] == 8', replace: 'id.Length == 8 && id[0] == 8',
    red: { b5: ['shape'] } },
  { id: 's3', kind: 'pins', file: UR, why: 'the unread rule takes the notice as a system line (no unread, no notification)',
    find: 'id[0] == 5 || id[0] == AddedToGroupLineId);', replace: 'id[0] == 5 || id[0] == AddedToGroupLineId) || (id != null && id.Length == 9 && id[0] == 8);',
    red: { b5: ['unreadIsBase'] } },
  /* ===== b6 the switch ===== */
  { id: 'f1', kind: 'pins', file: SF, why: 'the switch is OFF without a stored value',
    find: 'public const string OnKey = "flagOpenFail";\n        public static bool On { get; private set; } = true;', replace: 'public const string OnKey = "flagOpenFail";\n        public static bool On { get; private set; } = false;',
    red: { b6: ['block'] } },
  { id: 'f2', kind: 'pins', file: SF, why: 'SpixiFlags.init does not read the switch',
    find: '            AddAgainFlags.read();\n            OpenFailFlags.read();\n', replace: '            AddAgainFlags.read();\n',
    red: { b6: ['afterAddAgain', 'outsideIf', 'readOnce', 'restIsBase'] } },
  { id: 'f3', kind: 'pins', file: SF, why: 'the switch is read before AddAgainFlags',
    find: '            AddAgainFlags.read();\n            OpenFailFlags.read();\n', replace: '            OpenFailFlags.read();\n            AddAgainFlags.read();\n',
    red: { b6: ['afterAddAgain'] } },
  { id: 'f4', kind: 'pins', file: SF, why: 'another switch of SpixiFlags.cs changes (AddAgainFlags OFF by default)',
    find: 'public const string OnKey = "flagAddAgain";\n        public static bool On { get; private set; } = true;', replace: 'public const string OnKey = "flagAddAgain";\n        public static bool On { get; private set; } = false;',
    red: { b6: ['restIsBase'] } },
  { id: 'f5', kind: 'pins', file: SF, why: 'the [FLAGS] line loses its "on="',
    find: '"[FLAGS] openfail on="', replace: '"[FLAGS] openfail "',
    red: { b6: ['block'] } },
  { id: 'f6', kind: 'pins', file: RU, why: 'the tenth row is gone from SwitchRowRules.Rows',
    /* train7 re-base: the pushrow pair of fixb7 follows; the openfail pair is cut where it stands (the red set unchanged) */
    find: ',\n        ("openfail", OpenFailFlags.OnKey),\n', replace: ',\n',
    red: { b6: ['rowsEnd', 'rowsRestIsBase', 'tenRows'] } },
  { id: 'f7', kind: 'pins', file: OF, why: 'the glue reads the switch a second time (as its answer)',
    find: '        return true;\n    }\n}', replace: '        return OpenFailFlags.On;\n    }\n}',
    red: { b2: W('end'), b6: ['onReadByGlue'] } },
  /* ===== b7 the log lines ===== */
  { id: 'l1', kind: 'pins', file: OF, why: 'the failure line logs the address instead of the exception type',
    find: '(" + e.GetType().Name + ")"', replace: '(" + friend!.walletAddress + ")"',
    red: { b2: ['whole'], b7: ['warn'] } },
  { id: 'l2', kind: 'pins', file: OR, why: 'the log line prints the bool as a word',
    find: 'notice=" + (notice ? 1 : 0)', replace: 'notice=" + notice',
    red: { b7: ['logLine'] } },
  { id: 'l3', kind: 'pins', file: OF, why: 'a third log line',
    find: 'fireLocalNotification, alert) != null;\n', replace: 'fireLocalNotification, alert) != null;\n                IXICore.Meta.Logging.info("[OPENFAIL] written");\n',
    red: { b2: ['whole'], b7: ['two'] } },
  /* ===== b8 the frozen bridge ===== */
  { id: 'k1', kind: 'pins', file: SL, why: 'a spixi.* key in the batch\'s C#',
    find: '    public static class SystemLineRules\n    {\n', replace: '    public static class SystemLineRules\n    {\n        public const string K = "spixi.openfail";\n',
    red: { b8: ['lines'] } },
  /* ===== b9 the words ===== */
  { id: 'w1', kind: 'pins', file: LANG('fr-fr'), why: 'the French line uses the other apostrophe',
    find: 'Un message n’a pas pu être ouvert.', replace: 'Un message n\'a pas pu être ouvert.',
    red: { b9: ['fr-fr'] } },
  { id: 'w2', kind: 'pins', file: LANG('en-us'), why: 'another English line changes',
    find: 'chat-text-too-long = Text is too long.', replace: 'chat-text-too-long = The text is too long.',
    red: { b9: ['en-us'] } },
  /* ===== b10 the word ===== */
  { id: 't1', kind: 'pins', file: OR, why: 'the batch name stands in a comment of app code',
    find: 'OpenFail.cs is the glue in StreamProcessor.receiveData. */', replace: 'OpenFail.cs is the glue in StreamProcessor.receiveData (honesttick). */',
    red: { b10: ['none'] } },
  /* ===== b11 the harness ===== */
  { id: 'c1', kind: 'pins', file: CSHP, why: 'the harness also compiles the glue',
    find: '<Compile Include="../../Spixi/Utils/OpenFailRules.cs" />', replace: '<Compile Include="../../Spixi/Utils/OpenFailRules.cs" /><Compile Include="../../Spixi/Utils/OpenFail.cs" />',
    red: { b11: ['compiled'] } },
  { id: 'c2', kind: 'pins', file: OR, why: 'the rules file takes a using directive',
    find: '\nnamespace SPIXI;\n', replace: '\nusing System;\n\nnamespace SPIXI;\n',
    red: { b11: ['usings'] } },

  /* ===== b12 Core's premise (round 1 fix; the Core file is edited in a COPY of Ixian-Core made for the break: `core: true`) ===== */
  { id: 'o1', kind: 'pins', core: true, file: CORE_SM, why: 'round 1 fix: Core assigns originalData BEFORE the branch (also when the decrypt failed)',
    find: '            if (decrypted_data != null)\n            {\n                originalData = data;\n', replace: '            originalData = data;\n            if (decrypted_data != null)\n            {\n',
    red: { b12: ['inBranch'] } },
  { id: 'o2', kind: 'pins', core: true, file: CORE_SM, why: 'round 1 fix: a second writer of originalData in Core (calculateChecksum clears it)',
    find: '        public byte[] calculateChecksum()\n        {\n', replace: '        public byte[] calculateChecksum()\n        {\n            originalData = null;\n',
    red: { b12: ['noOtherWriter'] } },
  { id: 'o3', kind: 'pins', file: SL, why: 'round 1 fix: a writer of originalData in the app (a method of SystemLineRules)',
    find: '    public static class SystemLineRules\n    {\n', replace: '    public static class SystemLineRules\n    {\n        internal static void zz(IXICore.Streaming.StreamMessage m) { m.originalData = null; }\n',
    red: { b12: ['noOtherWriter'] } },

  /* ===== the rule, executed (csh) ===== */
  { id: 'k1x', kind: 'csh', file: OR, why: 'the newest row is not read: a second failure adds a second notice',
    find: ' && wantsReceipt && !newestIsNotice && !coreOwn;', replace: ' && wantsReceipt && !coreOwn;',
    red: ['row_contact_newest_is_the_notice_gets_none', 'exactly_the_two_contact_cells_get_a_notice_in_the_whole_grid', 'a_readable_copy_after_a_failed_one_is_stored_and_shown', 'core_own_changes_only_the_notice_of_the_two_contact_cells'] },
  { id: 'k2x', kind: 'csh', file: OR, why: 'a contact that is not approved gets a notice too',
    find: 'bool notice = sender == Sender.Contact && wantsReceipt', replace: 'bool notice = (sender == Sender.Contact || sender == Sender.NotApproved) && wantsReceipt',
    red: ['row_not_approved_unknown_bot_group_path_get_no_notice', 'exactly_the_two_contact_cells_get_a_notice_in_the_whole_grid', 'core_own_changes_only_the_notice_of_the_two_contact_cells'] },
  { id: 'k3x', kind: 'csh', file: OR, why: 'the switch OFF is not the old path',
    find: 'if (!switchOn || !failed)', replace: 'if (!failed)',
    red: ['switch_off_or_not_failed_is_the_old_path_only_over_the_whole_grid', 'exactly_the_two_contact_cells_get_a_notice_in_the_whole_grid', 'a_readable_copy_after_a_failed_one_is_stored_and_shown', 'core_own_changes_only_the_notice_of_the_two_contact_cells'] },
  { id: 'k4x', kind: 'csh', file: OR, why: 'a header that asks no receipt (typing, a receipt) gets a notice',
    find: ' && wantsReceipt && !newestIsNotice && !coreOwn;', replace: ' && !newestIsNotice && !coreOwn;',
    red: ['row_contact_header_asks_no_receipt_gets_none', 'exactly_the_two_contact_cells_get_a_notice_in_the_whole_grid', 'core_own_changes_only_the_notice_of_the_two_contact_cells'] },
  { id: 'k5x', kind: 'csh', file: OR, why: 'core-receipt is logged for a chat type too',
    find: '!chatType && wantsReceipt && (', replace: 'wantsReceipt && (',
    red: ['row_contact_asks_a_receipt_newest_not_the_notice_gets_one_notice', 'row_contact_newest_is_the_notice_gets_none', 'row_not_approved_unknown_bot_group_path_get_no_notice', 'row_contact_core_own_packet_gets_no_notice'] },
  { id: 'k6x', kind: 'csh', file: OR, why: 'a bot wins over an unknown sender',
    find: '!known ? Sender.Unknown : bot ? Sender.Bot', replace: 'bot ? Sender.Bot : !known ? Sender.Unknown',
    red: ['senderOf_group_path_then_unknown_then_bot_then_contact_or_not_approved'] },
  { id: 'k7x', kind: 'csh', file: OR, why: 'decryptFailed ignores the encryption type',
    find: '=> encrypted && !decrypted;', replace: '=> !decrypted;',
    red: ['decryptFailed_is_encrypted_and_not_decrypted'] },
  { id: 'k8x', kind: 'csh', file: SL, why: 'the notice shape is ten bytes',
    find: 'id.Length == 9 && id[0] == 8', replace: 'id.Length == 10 && id[0] == 8',
    red: ['noticeId_is_eight_then_the_eight_bytes', 'the_notice_shape_and_isReservedId', 'the_notice_counts_as_unread_and_never_takes_a_msgRead'] },
  { id: 'k9x', kind: 'csh', file: SL, why: 'isReservedId is one byte only',
    find: 'return (id != null && id.Length == 1) || isOpenFailNoticeId(id);', replace: 'return id != null && id.Length == 1;',
    red: ['noticeId_is_eight_then_the_eight_bytes', 'the_notice_shape_and_isReservedId'] },
  { id: 'k10x', kind: 'csh', file: OR, why: 'the log line loses "core-receipt="',
    find: '" core-receipt=" +', replace: '" core=" +',
    red: ['logLine_fixed_words_and_only_zero_or_one', 'row_contact_core_own_packet_gets_no_notice'] },
  { id: 'k11x', kind: 'csh', file: SF, why: 'the [FLAGS] line loses its "on="',
    find: '"[FLAGS] openfail on="', replace: '"[FLAGS] openfail "',
    red: ['switch_rule_and_the_flags_line'] },
  { id: 'k12x', kind: 'csh', file: SF, why: 'a stored 0 acts outside dev mode (no effectiveFlag) for this switch',
    find: 'public const string OnKey = "flagOpenFail";\n        public static bool On { get; private set; } = true;\n\n        internal static void read()\n        {\n            try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1));',
    replace: 'public const string OnKey = "flagOpenFail";\n        public static bool On { get; private set; } = true;\n\n        internal static void read()\n        {\n            try { On = Preferences.Default.Get(OnKey, 1) == 1;',
    red: ['switch_rule_and_the_flags_line'] },
  { id: 'k13x', kind: 'csh', file: RU, why: 'the tenth row is gone from the table',
    /* train7 re-base: the pushrow pair of fixb7 follows; with openfail cut, pushrow is the tenth, so PushRowTests.developer_row is red too */
    find: ',\n        ("openfail", OpenFailFlags.OnKey),\n', replace: ',\n',
    red: ['the_tenth_developer_row', 'AddAgainRulesTests.switch_row_and_flag', ...SWITCH_ROW_TESTS, 'PushRowTests.developer_row'] },
];

const DRY = process.argv.includes('--dry');
const wanted = process.argv.slice(2).filter((x) => x !== '--dry');
const ids = BREAKS.map((b) => b.id);
if (ids.length !== new Set(ids).size) { console.error('breaks-b: a break id is used twice'); process.exit(2); }
const unknown = wanted.filter((id) => !ids.includes(id));
if (unknown.length) { console.error('breaks-b: unknown break id(s): ' + unknown.join(' ')); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

if (DRY) {
  let bad = 0;
  for (const b of selected) {
    const n = readFileSync(join(tree, b.file), 'utf8').replace(/\r\n/g, '\n').split(b.find).length - 1;
    if (n !== 1) { bad += 1; console.log('DRY ' + b.id + ': `find` stands ' + n + ' times in ' + b.file); }
  }
  console.log('DRY: ' + (selected.length - bad) + '/' + selected.length + ' finds stand exactly once');
  process.exit(bad ? 1 : 0);
}
const top = mkdtempSync(join(tmpdir(), 'openfail-break-'));
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const copy = join(top, 'spixi');
mkdirSync(copy);
{
  const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
  if (list.status !== 0) { console.error('git ls-files failed: ' + list.stderr); process.exit(2); }
  for (const rel of list.stdout.toString('utf8').split('\0').filter(Boolean)) {
    if (rel === 'node_modules' || rel.startsWith('node_modules/')) continue;
    const src = join(tree, rel);
    if (!existsSync(src)) continue;
    mkdirSync(dirname(join(copy, rel)), { recursive: true });
    copyFileSync(src, join(copy, rel));
  }
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
}
const run = (args) => spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* -> { '<row id>': [failing keys, sorted] } of the red rows */
function runPins() {
  const r = run(['scripts/run-pins.mjs', '--root', copy, ...B]);
  const out = String(r.stdout || '');
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  const red = {};
  let rows = 0;
  for (const m of out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)) {
    rows += 1;
    if (m[1] === '✓') continue;
    const id = (/^★ honesttick (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
    let keys = ['<no key list>'];
    try { keys = JSON.parse((/failing: (\[[^\]]*\])/.exec(m[2]) || [])[1]); } catch (e) { /* keeps the marker */ }
    red[id] = keys.slice().sort();
  }
  return { red, rows };
}
/* -> every red test as `Class.name`, sorted, and every other red line */
function runCsh() {
  const r = run(['scripts/run-csh.mjs']);
  const out = String(r.stdout || '') + String(r.stderr || '');
  const m = /CSH pass=(\d+) fail=(\d+)/.exec(out);
  if (!m) throw new Error('the harness did not run: ' + out.slice(-800));
  const lines = [...out.matchAll(/^ {2}✗ (.*)$/gmu)].map((x) => x[1]);
  const named = lines.map((l) => (/^(\w+)\.(\w+)/.exec(l) || []).slice(1, 3).join('.')).filter((x) => x.includes('.'));
  return { red: named.sort(), unnamed: lines.filter((l) => !/^\w+\.\w+/.test(l)), pass: Number(m[1]), fail: Number(m[2]) };
}
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));
const fullName = (n) => (n.includes('.') ? n : 'OpenFailRulesTests.' + n);

let controlOk = true;
{
  const notes = [];
  try {
    if (selected.some((b) => b.kind === 'pins')) { const c = runPins(); notes.push(B.join(' + ') + ': ' + c.rows + ' rows, ' + Object.keys(c.red).length + ' red' + (Object.keys(c.red).length ? ' ' + JSON.stringify(c.red) : '')); if (Object.keys(c.red).length || !c.rows) controlOk = false; }
    if (selected.some((b) => b.kind === 'csh')) { const c = runCsh(); notes.push('csh: pass=' + c.pass + ' fail=' + c.fail); if (c.fail) controlOk = false; }
  } catch (e) { controlOk = false; notes.push('ERROR ' + e.message); }
  console.log((controlOk ? 'CONTROL: ' : 'CONTROL FAILED: ') + notes.join(' | '));
}

let good = 0;
const coreLink = join(top, 'Ixian-Core'), coreReal = realpathSync(join(tree, '..', 'Ixian-Core'));
for (const b of selected) {
  const file = join(copy, b.file);
  /* round 1 fix: a break of a Core file edits a COPY of Ixian-Core (the real tree is never written); the link is put back after */
  if (b.core) { unlinkSync(coreLink); cpSync(coreReal, coreLink, { recursive: true, filter: (p) => !/[\\/]\.git([\\/]|$)/.test(p) }); }
  const text = readFileSync(file, 'utf8');
  let verdict, pass = false;
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file + ' (must be exactly once)');
    writeFileSync(file, text.split(b.find).join(b.replace));
    if (b.kind === 'csh') {
      const got = runCsh();
      const plan = b.red.map(fullName).sort();
      pass = same(got.red, plan) && got.unnamed.length === 0;
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH - planned ' + JSON.stringify(plan)) + ' - red ' + JSON.stringify(got.red) + (got.unnamed.length ? ' | OTHER RED ' + JSON.stringify(got.unnamed.slice(0, 5)) : '');
    } else {
      const got = sortRed(runPins().red), plan = sortRed(b.red);
      pass = same(got, plan);
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH - planned ' + JSON.stringify(plan)) + ' - red ' + JSON.stringify(got);
    }
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally { writeFileSync(file, text); if (b.core) { rmSync(coreLink, { recursive: true, force: true }); symlinkSync(coreReal, coreLink); } }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);

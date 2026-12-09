/* "Add again" on the already-in-your-contacts card: the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-renewkeys/breaks-a.mjs [<break id> ...]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and `../Ixian-Core`
 * linked beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in ONE file (`find` must stand
 * exactly once), the run, and the file is put back.
 *   kind 'pins' - `node scripts/run-pins.mjs --root <copy> <modules>`; a red row is read as its id (`* renewkeys <id> ...`) and the key
 *                 list after `failing: `. PASS = the red rows AND their failing keys are exactly `red`. The break names the modules it
 *                 runs: BOTH (pins-renewkeys/a-card + b-cs) for an edit of src/, B (b-cs only) for an edit of C# or a doc.
 *                 `rebuild` says what the built shells need after the edit (a-card reads the BUILT files of Spixi/Resources/Raw/html):
 *                   'bundle'      the edit is in src/components or src/bridge: `build-demo-bundle`, then `build-shells contact_new home`;
 *                   'contact_new' | 'home' | 'dev'   the edit is in that shell source: `build-shells <key>`.
 *                 After the run the source AND everything a build writes (the html folder, src/demo/spixi.iife.js, legal-docs.js)
 *                 are put back from a stash taken before the first break.
 *   kind 'csh'  - `node scripts/run-csh.mjs` in the copy; PASS = the red tests are exactly `red` (a bare name = AddAgainRulesTests.<name>;
 *                 another class is written `Class.name`) and nothing else is red. A csh break mutates Spixi/Utils/AddAgainRules.cs, or
 *                 SpixiFlags.cs / SwitchRowRules.cs for the switch and the ninth row.
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * BEFORE THE FIRST RUN: b-cs.mjs HOME_BASE_SHA must be filled (the SHA-256 of the base HomePage.xaml.cs, see its head); with the empty
 *   value the key b2.baseFile is red in the CONTROL, and the control fails.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. The red sets were TRACED by reading the
 *   component and the C# text, and not yet run: a MISMATCH on the first run is a prediction to correct, or a hole in a pin, and is read
 *   before it is believed. A break that turns several rows red says so in `red`, with the reason in `why`; the cascade breaks (c8, c13,
 *   h3, c17) are the ones whose lists are longest. A pin run on a rebuilt shell needs the bundle preflight of build-shells: a 'bundle'
 *   break always runs build-demo-bundle first. The csh breaks need the .NET SDK of the harness (run-csh.mjs). */
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CS = 'src/components/contacts-shell.js', CN = 'src/shells/contact_new.html', HM = 'src/shells/home.html', CP = 'src/bridge/contacts-page.js', DEV = 'src/shells/dev.html';
const CNP = 'Spixi/Pages/Contacts/ContactNewPage.xaml.cs', HP = 'Spixi/Pages/Home/HomePage.xaml.cs', SA = 'Spixi/Utils/SAddAgain.cs', AR = 'Spixi/Utils/AddAgainRules.cs';
const SF = 'Spixi/Utils/SpixiFlags.cs', RU = 'Spixi/Utils/SwitchRowRules.cs', CSHP = 'scripts/csh/csh.csproj', TESTS = 'scripts/csh/AddAgainRulesTests.cs', BC = 'docs/bridge-contract.json';
const HTML = 'Spixi/Resources/Raw/html', STASHED_FILES = ['src/demo/spixi.iife.js', 'src/components/legal-docs.js'];
const BOTH = ['pins-renewkeys/a-card', 'pins-renewkeys/b-cs'], B = ['pins-renewkeys/b-cs'];
const DEV_ROW = '    [\'addagain\', \'Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)\'],\n';

/* the tests of AddAgainRulesTests, by a short name (the names of the file) */
const T = {
  table: 'mayOffer_state_table_rows', grid: 'exactly_two_start_states_of_the_whole_grid_are_offered', word: 'offerWord_follows_mayOffer',
  consts: 'constants_follow_cores_numbers', refuse: 'tryStart_refusals_return_false_and_call_nothing', before: 'nothing_runs_or_answers_before_a_native_yes',
  no: 'a_no_answers_unlatch_once_and_runs_nothing', odd: 'a_confirmation_that_throws_faults_or_is_cancelled_unlatches_without_a_run',
  yes: 'a_yes_runs_once_with_the_same_entry_logs_one_line_and_answers_sent', sent: 'a_request_that_is_still_RequestSent_runs_too',
  group: 'a_refused_remove_answers_group_with_the_group_text_and_names_the_contact', moved: 'a_state_that_moved_while_the_dialog_was_open_runs_nothing',
  runres: 'a_run_result_of_moved_or_a_run_that_throws_unlatches_and_logs_its_word', ansThrow: 'an_answer_that_throws_still_frees_the_latch',
  busy: 'isBusy_is_true_while_open_and_false_after_every_way_out', second: 'a_second_request_while_one_is_open_is_unlatched_and_never_confirmed_or_run',
  secondThrow: 'a_second_request_whose_answer_throws_does_not_throw', fast: 'fast_yes_runs_once_per_completed_confirmation_and_never_twice_for_one',
  eight: 'eight_requests_at_once_open_exactly_one_confirmation', name: 'dialogName_nick_else_short_address',
  short: 'shortAddress_is_six_dots_six_and_short_ones_are_unchanged', clean: 'dialogName_drops_control_and_bidi_characters_and_caps_at_48',
  texts: 'confirmTexts_and_groupText_put_the_name_only_into_the_zero_argument', stray: 'a_translation_with_a_stray_brace_falls_back_to_text_space_name',
  hostile: 'the_dialog_of_a_real_request_carries_a_hostile_nick_literally', logline: 'logLine_is_one_of_four_fixed_lines_for_every_value',
  rule: 'switch_rule_and_the_flags_line', row: 'switch_row_and_flag',
};
const t = (...ks) => ks.map((k) => { if (!T[k]) throw new Error('unknown test key ' + k); return T[k]; });
/* the five tests of SwitchRowTests that read the ninth row (the table, the verbs, the store, the positions, the count) */
const SWITCH_ROW_TESTS = ['SwitchRowTests.eight_rows_devpage_reader_absent', 'SwitchRowTests.every_name_maps_to_its_key', 'SwitchRowTests.positions_argument',
  'SwitchRowTests.store_only_in_dev_mode_with_a_good_tail', 'SwitchRowTests.table_order_and_keys'];

const BREAKS = [
  /* ===== the card, in the component and the hosts (a-card; b-cs reads the handler lines) ===== */
  { id: 'c1', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'the offer word is not read: every known contact shows Add again',
    find: "if (info.offer === 'addagain' && knownAddress && typeof onAddAgain === 'function') {", replace: "if (knownAddress && typeof onAddAgain === 'function') {",
    red: { a2: ['hidden'], a8: ['variantsHidden'] } },
  { id: 'c2', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'the offer word is compared loosely (trim and lower case: AddAgain, ADDAGAIN and the padded words offer)',
    find: "info.offer === 'addagain'", replace: "String(info.offer || '').trim().toLowerCase() === 'addagain'",
    red: { a2: ['hidden'], a8: ['variantsHidden'] } },
  { id: 'c3', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'the click sends the text the user typed, not the address C# gave',
    find: 'const a = knownAddress;', replace: 'const a = input.value.trim();',
    red: { a4: ['exactVerb', 'notTyped'], a6: ['clickAgain'], a7: ['oneRequest'], a9: ['clickAgain', 'lastClick', 'oneMessage'] } },
  { id: 'c4', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'the line takes the name as a replacement STRING ($& and $1 $` $\' are replacement syntax; O-12)',
    find: ".replace('{name}', () => whom);", replace: ".replace('{name}', whom);",
    red: { a3: ['dollarAmp', 'dollarMix'], a8: ['lines'] } },
  { id: 'c5', kind: 'pins', pins: BOTH, file: CN, rebuild: 'contact_new', why: 'host 1: the quiet answer ("0","") of an Add again shows the default error line (the againCtrl case is gone; the error also hides the known and Add again rows)',
    find: "      if (c === againCtrl) { againCtrl = null; try { c.fail(String(message || '')); } catch (_) {} return; }\n", replace: '',
    red: { a6: ['clickAgain', 'groupText', 'noErrorLine', 'usableAgain'] } },
  { id: 'c6', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'the component shows an error line for an empty failure message of Add again (both hosts)',
    find: 'if (msg) setError(String(msg), { field: false });', replace: "setError(String(msg || 'x'), { field: false });",
    red: { a6: ['clickAgain', 'groupText', 'noErrorLine', 'usableAgain'], a9: ['clickAgain', 'groupText', 'quiet'] } },
  { id: 'c7', kind: 'pins', pins: BOTH, file: CN, rebuild: 'contact_new', why: 'host 1 arms the 6 s guard of Send for an Add again too (it fails the button 6 s after the click)',
    find: "onAddAgain: (addr, ctrl) => { sendCtrl = ctrl; againCtrl = ctrl; bridge.send('ixian:request:' + addr); },",
    replace: "onAddAgain: (addr, ctrl) => { sendCtrl = ctrl; againCtrl = ctrl; bridge.send('ixian:request:' + addr); sendGuard = setTimeout(() => { sendGuard = null; if (sendCtrl !== ctrl) return; sendCtrl = null; againCtrl = null; try { ctrl.fail('guard'); } catch (_) {} }, 6000); },",
    red: { a7: ['noErrorLine', 'stillInFlight'], b1: ['handlerHost1'] } },
  { id: 'c8', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'the Send guard for a known address is gone: Enter in the field sends a request (a CASCADE: the Send in flight blocks the Add again click, its answer hides the card)',
    find: '    if (knownAddress || !known.hidden) {\n      input.focus();\n      return;\n    }\n', replace: '',
    red: { a4: ['exactVerb', 'inflight', 'oneMessage', 'secondClick'], a5: ['nothingSent'], a6: ['clickAgain', 'groupText', 'noErrorLine', 'usableAgain'],
      a9: ['clickAgain', 'groupText', 'guard', 'inflight', 'oneMessage', 'quiet'] } },
  { id: 'c9', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'the Add again row is appended to the body, outside the card group',
    find: '  group.append(again);', replace: '  body.append(again);',
    red: { a1: ['inCard'], a8: ['inCard'] } },
  { id: 'c10', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'the button label is "Add Again"',
    find: "createButton({ label: strings.addAgain || 'Add again', type: 'text', size: 32 })", replace: "createButton({ label: strings.addAgain || 'Add Again', type: 'text', size: 32 })",
    red: { a1: ['fallbackLabel'] } },   // the built shell loads its strings, so only the text read of the fallback sees it (first run: no red = a pin hole, closed in a1)
  { id: 'c11', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'the line says something else',
    find: "'Use this when messages with {name} do not arrive.'", replace: "'Use this when messages with {name} are late.'",
    red: { a1: ['fallbackLine'] } },   // as c10: the fallback is never shown in a built shell; the text read of a1 sees it
  { id: 'c12', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'the offer hides View contact (the known row loses its button)',
    find: 'knownBtn.hidden = !knownAddress || !onViewContact;', replace: "knownBtn.hidden = !knownAddress || !onViewContact || info.offer === 'addagain';",
    red: { a1: ['view'], a8: ['view'] } },
  { id: 'c13', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'a failed Add again does not restore the card (the button stays in flight; a CASCADE: no new click, no control Send)',
    find: '      (msg) => {\n        restore();\n        if (msg) setError(String(msg), { field: false });', replace: '      (msg) => {\n        if (msg) setError(String(msg), { field: false });',
    red: { a6: ['clickAgain', 'controlSent', 'controlShowsError', 'groupText', 'groupUsable', 'usableAgain'],
      a9: ['clickAgain', 'controlError', 'groupText', 'lastClick', 'panelClosed', 'quiet'] } },
  { id: 'c14', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'the click handler throws after the request is sent (a page error in the three built-shell runs)',
    find: "    try { onAddAgain(a, ctrl); } catch { ctrl.fail(''); }", replace: "    try { onAddAgain(a, ctrl); } catch { ctrl.fail(''); }\n    againBtn.noSuchMethodForTheBreak();",
    red: { a14: ['host1', 'host2', 'timer'] } },
  { id: 'c15', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'Send stays enabled under the known row (the submit guard still refuses it)',
    find: '    sendBtn.disabled = true;', replace: '    // sendBtn.disabled = true;',
    red: { a1: ['sendDisabled'], a5: ['disabled'], a8: ['sendDisabled'], a9: ['guard'] } },
  { id: 'c16', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'the line goes into innerHTML (a nick with markup makes an element)',
    find: 'againText.textContent = (strings.addAgainLine', replace: 'againText.innerHTML = (strings.addAgainLine',
    red: { a3: ['html'], a8: ['lines'] } },
  { id: 'c17', kind: 'pins', pins: BOTH, file: CS, rebuild: 'bundle', why: 'the offer word is mistyped in the component: the row never shows (a CASCADE: no click, no answer)',
    find: "info.offer === 'addagain'", replace: "info.offer === 'addagainX'",
    red: { a1: ['again', 'line'], a2: ['control'], a3: ['brace', 'dollarAmp', 'dollarMix', 'html', 'none'], a4: ['exactVerb', 'inflight', 'oneMessage', 'secondClick'],
      a6: ['clickAgain', 'groupText', 'usableAgain'], a7: ['oneRequest', 'stillInFlight'], a8: ['again', 'line', 'lines', 'variantControl'],
      a9: ['clickAgain', 'groupText', 'inflight', 'lastClick', 'oneMessage', 'panelClosed'] } },
  { id: 'g1', kind: 'pins', pins: BOTH, file: CN, rebuild: 'contact_new', why: 'the 6 s guard of Send never fires (the control of a7 is not a control any more)',
    find: '}, 6000);', replace: '}, 6000000);',
    red: { a7: ['controlFired', 'oneRequest', 'stillInFlight'] } },   // first run: the control Send stays in flight, so the host is busy and the Add again click sends nothing either (a cascade of one cause)
  { id: 'h1', kind: 'pins', pins: BOTH, file: CN, rebuild: 'contact_new', why: 'host 1 sends a new verb ixian:addagain: for the click',
    find: "onAddAgain: (addr, ctrl) => { sendCtrl = ctrl; againCtrl = ctrl; bridge.send('ixian:request:' + addr); },",
    replace: "onAddAgain: (addr, ctrl) => { sendCtrl = ctrl; againCtrl = ctrl; bridge.send('ixian:addagain:' + addr); },",
    red: { a4: ['exactVerb'], a6: ['clickAgain'], a7: ['oneRequest'], b1: ['handlerHost1', 'verbsFrozen'] } },
  { id: 'h2', kind: 'pins', pins: BOTH, file: CP, rebuild: 'bundle', why: 'host 2 sends a new verb ixian:addagain: for the click',
    find: "onAddAgain: (addr, ctrl) => { addSendCtrl = ctrl; bridge.send('ixian:request:' + addr); },",
    replace: "onAddAgain: (addr, ctrl) => { addSendCtrl = ctrl; bridge.send('ixian:addagain:' + addr); },",
    red: { a9: ['clickAgain', 'lastClick', 'oneMessage'], b1: ['handlerHost2', 'verbsFrozen'] } },
  { id: 'h3', kind: 'pins', pins: BOTH, file: HM, rebuild: 'home', why: 'the home shell does not forward the offer word to the contacts view (host 2 never offers; a CASCADE in a9)',
    find: 'contactsView.addKnownAddress(kind, address, nick, checked, offer);', replace: 'contactsView.addKnownAddress(kind, address, nick, checked);',
    red: { a8: ['again', 'line', 'lines', 'variantControl'], a9: ['clickAgain', 'groupText', 'inflight', 'lastClick', 'oneMessage', 'panelClosed'] } },

  /* ===== the dev shell (a-card a10-a13) ===== */
  { id: 'd1', kind: 'pins', pins: BOTH, file: DEV, rebuild: 'dev', why: 'the addagain row is gone from the dev shell (nine digits no longer fit: no table row at all)',
    find: DEV_ROW, replace: '',
    red: { a10: ['aria', 'label', 'nineRows', 'ninth', 'row', 'switch'], a11: ['ninthOff', 'ninthOn'], a12: ['sendsItsVerb'], a13: ['noRow'] } },
  { id: 'd2', kind: 'pins', pins: BOTH, file: DEV, rebuild: 'dev', why: 'the label of the row does not say "(next start)"',
    find: "flagAddAgain (next start)'],", replace: "flagAddAgain'],",
    red: { a10: ['aria', 'label'] } },
  { id: 'd3', kind: 'pins', pins: BOTH, file: DEV, rebuild: 'dev', why: 'every row reads the digit of the next row (the ninth reads the first)',
    find: 'SWITCH_ROWS.forEach(([name, label], i) => rows.push([name, label, flagsDevRows[i]]));',
    replace: 'SWITCH_ROWS.forEach(([name, label], i) => rows.push([name, label, flagsDevRows[(i + 1) % flagsDevRows.length]]));',
    red: { a11: ['ninthOff', 'ninthOn'], a12: ['sendsItsVerb'] } },
  { id: 'd4', kind: 'pins', pins: BOTH, file: DEV, rebuild: 'dev', why: 'the dev shell also takes the old eight-digit second argument',
    find: 'flagsDevRows = parts.length === SWITCH_ROWS.length && parts.every(', replace: 'flagsDevRows = (parts.length === SWITCH_ROWS.length || parts.length === 8) && parts.every(',
    red: { a13: ['noRow'] } },

  /* ===== HomePage.xaml.cs: the one line (b-cs b2, b1) ===== */
  { id: 'p1', kind: 'pins', pins: B, file: HP, why: 'HomePage grows by one line (a comment above onShellContactRequest)',
    find: 'private void onShellContactRequest(string address)', replace: '// an added line\n        private void onShellContactRequest(string address)',
    red: { b2: ['baseFile', 'lines'] } },
  { id: 'p2', kind: 'pins', pins: B, file: HP, why: 'a comment far from the member is edited (same line count, same code: only the whole-file hash of the base sees it)',
    find: 'using IXICore.SpixiBot;   // ★ MUTE-UX:', replace: 'using IXICore.SpixiBot;   // ★ MUTE-UX (edited):',
    red: { b2: ['baseFile'] } },
  { id: 'p3', kind: 'pins', pins: B, file: HP, why: 'the line asks tryStart twice',
    find: 'if (!SAddAgain.tryStart(this, address, outcome)) Utils.sendUiCommand(this, "onRequestResult", "0", msg);',
    replace: 'if (!SAddAgain.tryStart(this, address, outcome) && !SAddAgain.tryStart(this, address, outcome)) Utils.sendUiCommand(this, "onRequestResult", "0", msg);',
    red: { b2: ['baseFile', 'insideMember', 'lastStatement', 'once', 'oneLine'] } },
  { id: 'p4', kind: 'pins', pins: B, file: HP, why: 'the line answers with a new push name',
    find: 'if (!SAddAgain.tryStart(this, address, outcome)) Utils.sendUiCommand(this, "onRequestResult", "0", msg);',
    replace: 'if (!SAddAgain.tryStart(this, address, outcome)) Utils.sendUiCommand(this, "onRequestResultX", "0", msg);',
    red: { b1: ['pushesFrozen'], b2: ['baseFile', 'lastStatement', 'oneLine'] } },

  /* ===== ContactNewPage.xaml.cs (b-cs b3) ===== */
  { id: 'n1', kind: 'pins', pins: B, file: CNP, why: 'onRequest asks SAddAgain.tryStart for every outcome (before the InvalidAddress block), not only AlreadyContact',
    find: '            if (outcome == AddContactOutcome.InvalidAddress)', replace: '            if (SAddAgain.tryStart(this, recipient_address_string, outcome)) { return; }\n            if (outcome == AddContactOutcome.InvalidAddress)',
    red: { b3: ['otherOutcomes', 'tryStartOnce'] } },
  { id: 'n2', kind: 'pins', pins: B, file: CNP, why: 'onRequest pushes the old refusal first and asks tryStart after it',
    find: '                if (SAddAgain.tryStart(this, recipient_address_string, outcome))\n                {\n                    return;\n                }\n                Utils.sendUiCommand(this, "onRequestResult", "0", SpixiLocalization._SL("contact-new-invalid-address-exists-text"));\n',
    replace: '                Utils.sendUiCommand(this, "onRequestResult", "0", SpixiLocalization._SL("contact-new-invalid-address-exists-text"));\n                if (SAddAgain.tryStart(this, recipient_address_string, outcome))\n                {\n                    return;\n                }\n',
    red: { b3: ['beforeAlert', 'exactBlock'] } },
  { id: 'n3', kind: 'pins', pins: B, file: CNP, why: 'answerCheckAddress sends the 6-argument form for every known contact on the plain path (no offer.Length test)',
    find: '                    if (offer.Length > 0)\n                    {\n                        Utils.sendUiCommand(page, "onKnownAddress", "contact", routing.ToString(), known.nickname == null ? "" : known.nickname, address, "", offer);',
    replace: '                    if (true)\n                    {\n                        Utils.sendUiCommand(page, "onKnownAddress", "contact", routing.ToString(), known.nickname == null ? "" : known.nickname, address, "", offer);',
    red: { b3: ['offerTokens', 'sixOnlyWithOffer', 'sixTwice'] } },
  { id: 'n4', kind: 'pins', pins: B, file: CNP, why: 'a refused remove is ignored for an Add again only (addAgain == null added to the refusal)',
    find: 'if (!FriendList.removeFriend(old_friend) && !old_friend.pendingDeletion)', replace: 'if (!FriendList.removeFriend(old_friend) && !old_friend.pendingDeletion && addAgain == null)',
    red: { b3: ['coreCond', 'coreSig', 'refuseOnly'] } },
  { id: 'n5', kind: 'pins', pins: B, file: CNP, why: 'the answer of removeFriend is ignored (no RemoveRefused; the contact of a group is added again over its group)',
    find: 'if (!FriendList.removeFriend(old_friend) && !old_friend.pendingDeletion)\n                    {\n                        return AddContactOutcome.RemoveRefused;\n                    }', replace: 'FriendList.removeFriend(old_friend);',
    red: { b3: ['coreCond', 'refuseOnly'] } },
  { id: 'n6', kind: 'pins', pins: B, file: CNP, why: 'one of the five clears of the re-add is gone (the muted flag stays)',
    find: 'SNotificationPrefs.forgetContact(old_friend.walletAddress?.ToString());', replace: '',
    red: { b3: ['clearsInOrder'] } },
  { id: 'n7', kind: 'pins', pins: B, file: CNP, why: 'the known branch takes ANY add-again entry, not the one the user confirmed (no ReferenceEquals)',
    find: 'if (old_friend.pendingDeletion || (addAgain != null && ReferenceEquals(old_friend, addAgain)))', replace: 'if (old_friend.pendingDeletion || addAgain != null)',
    red: { b3: ['clearsInOrder', 'coreCond', 'coreSig', 'elseAlready', 'refuseOnly', 'removeOnce'] } },
  { id: 'n8', kind: 'pins', pins: B, file: CNP, why: 'RemoveRefused is not the last member of the enum',
    find: 'public enum AddContactOutcome { Sent, InvalidAddress, SelfAddress, AlreadyContact, RemoveRefused }', replace: 'public enum AddContactOutcome { Sent, InvalidAddress, SelfAddress, RemoveRefused, AlreadyContact }',
    red: { b3: ['enumLast'] } },
  { id: 'n9', kind: 'pins', pins: B, file: CNP, why: 'the offer word is a literal in C# (every known contact is offered, switch OFF too)',
    find: 'SAddAgain.offerWord(known)', replace: '"addagain"',
    red: { b3: ['offerOnce'] } },

  /* ===== SAddAgain.cs (b-cs b4, b1) ===== */
  { id: 's1', kind: 'pins', pins: B, file: SA, why: 'the native confirmation asks with another verb (RemoveHistory)',
    find: 'SafetyRules.ConfirmVerb.RemoveContact', replace: 'SafetyRules.ConfirmVerb.RemoveHistory',
    red: { b4: ['confirm'] } },
  { id: 's2', kind: 'pins', pins: B, file: SA, why: 'find asks FriendList twice',
    find: 'snapshot(FriendList.getFriend(new ExtendedAddress(address).RoutingAddress));',
    replace: 'snapshot(FriendList.getFriend(new ExtendedAddress(address).RoutingAddress) ?? FriendList.getFriend(new ExtendedAddress(address).RoutingAddress));',
    red: { b4: ['find'] } },
  { id: 's3', kind: 'pins', pins: B, file: SA, why: 'run passes no entry (addContactCore adds the contact as an AlreadyContact refusal)',
    find: 'ContactNewPage.addContactCore(address, out sentName, (Friend)entry) switch', replace: 'ContactNewPage.addContactCore(address, out sentName, null) switch',
    red: { b4: ['run'] } },
  { id: 's4', kind: 'pins', pins: B, file: SA, why: 'a method writes a Friend field (state)',
    find: 'private static AddAgainContact? snapshot(Friend? f) => f == null ? null', replace: 'private static void touch(Friend f) { f.state = FriendState.Approved; }\n\n        private static AddAgainContact? snapshot(Friend? f) => f == null ? null',
    red: { b4: ['noFriendWrite', 'noHandshakeNames'] } },
  { id: 's5', kind: 'pins', pins: B, file: SA, why: 'the log effect writes a second Logging call',
    find: 'public void log(string line) => IXICore.Meta.Logging.info(line);', replace: 'public void log(string line) { IXICore.Meta.Logging.info(line); IXICore.Meta.Logging.info("x"); }',
    red: { b4: ['oneLoggingCall'] } },
  { id: 's6', kind: 'pins', pins: B, file: SA, why: 'the group answer pushes a name that is not a literal',
    find: 'Utils.sendUiCommand(page, "onRequestResult", "0", message);', replace: 'Utils.sendUiCommand(page, nameOfPush(), "0", message);',
    red: { b1: ['pushesNamed'], b4: ['answersOnly'] } },
  { id: 's7', kind: 'pins', pins: B, file: SA, why: 'the page is told another name than the one the add returned',
    find: 'cnp.finishSent(sentName)', replace: 'cnp.finishSent(null)',
    red: { b4: ['nameInUiCommandOnly'] } },
  { id: 's8', kind: 'pins', pins: B, file: SA, why: 'the word of the batch (an internal name) is in a comment of app code',
    find: '/* "Add again" on the Add contact card — the effects of AddAgainRules', replace: '/* renewkeys: "Add again" on the Add contact card — the effects of AddAgainRules',
    red: { b6: ['none'] } },
  { id: 's9', kind: 'pins', pins: B, file: SA, why: 'the switch key is written from the driver (Preferences.Set of OnKey)',
    find: 'public static class SAddAgain\n    {', replace: 'public static class SAddAgain\n    {\n        private static void zz() { Microsoft.Maui.Storage.Preferences.Default.Set(AddAgainFlags.OnKey, 1); }',
    red: { b5: ['namedTwoFiles', 'noWriter'] } },

  /* ===== AddAgainRules.cs, the harness project, the tests file (b-cs b4, b7) ===== */
  { id: 'r1', kind: 'pins', pins: B, file: AR, why: 'the log line of a yes carries the stored name',
    find: 'fx.log(logLine(r));', replace: 'fx.log(logLine(r) + c.Nick);',
    red: { b4: ['logFromRules'] } },
  { id: 'r2', kind: 'pins', pins: B, file: AR, why: 'the rules file takes an IXICore using',
    find: 'using System;\nusing System.Threading;', replace: 'using System;\nusing IXICore;\nusing System.Threading;',
    red: { b7: ['pure', 'usings'] } },
  { id: 'r3', kind: 'pins', pins: B, file: CSHP, why: 'the harness project also compiles SAddAgain.cs',
    find: '<Compile Include="../../Spixi/Utils/AddAgainRules.cs" />', replace: '<Compile Include="../../Spixi/Utils/AddAgainRules.cs" /><Compile Include="../../Spixi/Utils/SAddAgain.cs" />',
    red: { b7: ['compiled'] } },
  { id: 'r4', kind: 'pins', pins: B, file: TESTS, why: 'the test class is no longer the [TestClass] public class AddAgainRulesTests of the pin',
    find: 'public class AddAgainRulesTests', replace: 'public sealed class AddAgainRulesTests',
    red: { b7: ['tests'] } },
  { id: 'r5', kind: 'pins', pins: B, file: AR, why: 'the rules file calls Logging itself',
    find: 'fx.log(logLine(r));', replace: 'fx.log(logLine(r)); IXICore.Meta.Logging.info("x");',
    red: { b4: ['logFromRules'], b7: ['pure'] } },

  /* ===== the switch (b-cs b5) ===== */
  { id: 'f1', kind: 'pins', pins: B, file: SF, why: 'the switch is OFF without a stored value',
    find: 'public static bool On { get; private set; } = true;', replace: 'public static bool On { get; private set; } = false;',
    red: { b5: ['defaultOn'] } },
  { id: 'f2', kind: 'pins', pins: B, file: SF, why: 'the key string changed',
    find: 'public const string OnKey = "flagAddAgain";', replace: 'public const string OnKey = "flagAddAgainX";',
    red: { b5: ['keyOnce'] } },
  { id: 'f3', kind: 'pins', pins: B, file: SF, why: 'SpixiFlags.init does not read the switch',
    find: '            UnobservedFlags.read();\n            AddAgainFlags.read();\n', replace: '            UnobservedFlags.read();\n',
    red: { b5: ['afterUnobserved', 'outsideIf', 'readOnce'] } },
  { id: 'f4', kind: 'pins', pins: B, file: SF, why: 'a stored 0 acts outside dev mode (no S16PassRules.effectiveFlag)',
    find: 'S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1))', replace: 'Preferences.Default.Get(OnKey, 1) == 1',
    red: { b5: ['rule'] } },
  { id: 'f5', kind: 'pins', pins: B, file: SF, why: 'a second [FLAGS] line',
    find: 'try { Logging.info(flagsLine(On)); } catch (Exception) { }', replace: 'try { Logging.info(flagsLine(On)); Logging.info(flagsLine(On)); } catch (Exception) { }',
    red: { b5: ['oneLine'] } },
  { id: 'f6', kind: 'pins', pins: B, file: RU, why: 'the ninth row is gone from SwitchRowRules.Rows',
    find: '("netpause", NetPauseFlags.PauseKey),\n        ("addagain", AddAgainFlags.OnKey) };', replace: '("netpause", NetPauseFlags.PauseKey) };',
    red: { b5: ['namedTwoFiles', 'nineRows', 'rowsEnd'] } },
  { id: 'f7', kind: 'pins', pins: B, file: RU, why: 'the ninth row names its key as a string (a second place that holds "flagAddAgain")',
    find: '("addagain", AddAgainFlags.OnKey) };', replace: '("addagain", "flagAddAgain") };',
    red: { b5: ['keyOnce', 'namedTwoFiles', 'rowsEnd'] } },

  /* ===== the frozen bridge and the word (b-cs b1, b6) ===== */
  { id: 'q1', kind: 'pins', pins: B, file: BC, why: 'the bridge contract holds one verb more (198)',
    find: '  "verbs": {\n    "about": {', replace: '  "verbs": {\n    "zzextra": {},\n    "about": {',
    red: { b1: ['contractFrozen'] } },
  { id: 'q2', kind: 'pins', pins: B, file: CS, why: 'the Add again handler holds a spixi.* storage key (in dead code)',
    find: '    clearTimeout(checkTimer);\n    const a = knownAddress;', replace: "    clearTimeout(checkTimer);\n    const a = knownAddress;\n    if (a === '') { localStorage.setItem('spixi.addagain', a); }",
    red: { b1: ['keysFrozen', 'noLocalStorage'] } },

  /* ===== the rules, executed (csh AddAgainRulesTests; each mutates AddAgainRules.cs unless a file is named) ===== */
  { id: 'k1', kind: 'csh', file: AR, why: 'mayOffer takes any state (no state test)',
    find: '\n        && (c.State == StateApproved || c.State == StateRequestSent);', replace: ';',
    red: t('table', 'grid', 'word', 'refuse', 'moved') },
  { id: 'k2', kind: 'csh', file: AR, why: 'mayOffer also offers RequestReceived (state 1)',
    find: '(c.State == StateApproved || c.State == StateRequestSent)', replace: '(c.State == StateApproved || c.State == StateRequestSent || c.State == 1)',
    red: t('table', 'grid', 'word', 'refuse', 'moved') },
  { id: 'k3', kind: 'csh', file: AR, why: 'mayOffer does not read approved',
    find: '!c.Bot && c.Approved', replace: '!c.Bot',
    red: t('table', 'grid', 'refuse') },
  { id: 'k4', kind: 'csh', file: AR, why: 'mayOffer offers a bot',
    find: 'c.Type == TypeNormal && !c.Bot && c.Approved', replace: 'c.Type == TypeNormal && c.Approved',
    red: t('table', 'grid', 'word', 'refuse', 'moved', 'second') },
  { id: 'k5', kind: 'csh', file: AR, why: 'mayOffer offers a group row and the other types',
    find: '!c.PendingDeletion && c.Type == TypeNormal && ', replace: '!c.PendingDeletion && ',
    red: t('table', 'grid', 'word', 'refuse') },
  { id: 'k6', kind: 'csh', file: AR, why: 'mayOffer offers a contact with pendingDeletion',
    find: 'switchOn && c != null && !c.PendingDeletion && ', replace: 'switchOn && c != null && ',
    red: t('table', 'grid', 'word', 'refuse', 'moved') },
  { id: 'k7', kind: 'csh', file: AR, why: 'mayOffer does not read the switch (tryStart still does)',
    find: 'switchOn && c != null && !c.PendingDeletion', replace: 'c != null && !c.PendingDeletion',
    red: t('table', 'grid', 'word') },
  { id: 'k8', kind: 'csh', file: AR, why: 'tryStart does the lookup with the switch OFF',
    find: 'if (!switchOn || !alreadyContact || string.IsNullOrEmpty(address)) return false;', replace: 'if (!alreadyContact || string.IsNullOrEmpty(address)) return false;',
    red: t('refuse', 'second') },
  { id: 'k9', kind: 'csh', file: AR, why: 'tryStart takes an outcome that is not AlreadyContact',
    find: 'if (!switchOn || !alreadyContact || string.IsNullOrEmpty(address)) return false;', replace: 'if (!switchOn || string.IsNullOrEmpty(address)) return false;',
    red: t('refuse') },
  { id: 'k10', kind: 'csh', file: AR, why: 'tryStart does the lookup for a null or empty address',
    find: 'if (!switchOn || !alreadyContact || string.IsNullOrEmpty(address)) return false;', replace: 'if (!switchOn || !alreadyContact) return false;',
    red: t('refuse') },
  { id: 'k11', kind: 'csh', file: AR, why: 'a lookup that throws is not caught in tryStart',
    find: 'try { c = fx.find(address); } catch (Exception) { return false; }', replace: 'c = fx.find(address);',
    red: t('refuse') },
  { id: 'k12', kind: 'csh', file: AR, why: 'the busy latch is not a latch (a second request runs: it opens its own confirmation)',
    find: 'if (Interlocked.CompareExchange(ref busy, 1, 0) != 0)', replace: 'if (Interlocked.CompareExchange(ref busy, 1, 0) == 7)',
    red: t('second', 'secondThrow', 'eight') },
  { id: 'k13', kind: 'csh', file: AR, why: 'the busy latch is never taken',
    find: 'if (Interlocked.CompareExchange(ref busy, 1, 0) != 0)', replace: 'if (Interlocked.CompareExchange(ref busy, 0, 0) != 0)',
    red: t('before', 'busy', 'second', 'secondThrow', 'eight') },
  { id: 'k14', kind: 'csh', file: AR, why: 'isBusy always says false',
    find: 'public static bool isBusy => Volatile.Read(ref busy) != 0;', replace: 'public static bool isBusy => false;',
    red: t('before', 'busy', 'second') },
  { id: 'k15', kind: 'csh', file: AR, why: 'a no still runs',
    find: 'if (!yes)', replace: 'if (!yes && yes)',
    red: t('no', 'odd', 'ansThrow', 'second') },
  { id: 'k16', kind: 'csh', file: AR, why: 'the contact is not looked up again after the yes',
    find: 'try { now = fx.find(address); } catch (Exception) { now = null; }', replace: 'now = c;',
    red: t('yes', 'sent', 'group', 'moved', 'runres', 'ansThrow', 'second') },
  { id: 'k17', kind: 'csh', file: AR, why: 'another entry under the address still runs (no ReferenceEquals)',
    find: '|| !ReferenceEquals(now.Entry, c.Entry)', replace: '',
    red: t('moved') },
  { id: 'k18', kind: 'csh', file: AR, why: 'the re-lookup is not read by mayOffer (a bot now, RequestReceived now, pendingDeletion now still run)',
    find: '|| !mayOffer(true, now)', replace: '',
    red: t('moved') },
  { id: 'k19', kind: 'csh', file: AR, why: 'a re-lookup of none is not checked (a null entry is dereferenced)',
    find: 'now == null || !ReferenceEquals(now.Entry, c.Entry)', replace: '!ReferenceEquals(now.Entry, c.Entry)',
    red: t('moved') },
  { id: 'k20', kind: 'csh', file: AR, why: 'a run that throws is read as Moved',
    find: 'catch (Exception) { r = RunResult.Failed; }', replace: 'catch (Exception) { r = RunResult.Moved; }',
    red: t('runres') },
  { id: 'k21', kind: 'csh', file: AR, why: 'the log line comes after the answer',
    find: '            fx.log(logLine(r));\n            if (r == RunResult.Sent) fx.answer(Answer.Sent, "");\n            else if (r == RunResult.Refused) fx.answer(Answer.Group, groupText(name, fx.text));\n            else fx.answer(Answer.Unlatch, "");',
    replace: '            if (r == RunResult.Sent) fx.answer(Answer.Sent, "");\n            else if (r == RunResult.Refused) fx.answer(Answer.Group, groupText(name, fx.text));\n            else fx.answer(Answer.Unlatch, "");\n            fx.log(logLine(r));',
    red: t('yes', 'sent', 'group', 'moved', 'runres', 'ansThrow', 'second') },
  { id: 'k22', kind: 'csh', file: AR, why: 'a sent request answers Unlatch, not Sent',
    find: 'if (r == RunResult.Sent) fx.answer(Answer.Sent, "");', replace: 'if (r == RunResult.Sent) fx.answer(Answer.Unlatch, "");',
    red: t('yes', 'sent', 'ansThrow', 'second') },
  { id: 'k23', kind: 'csh', file: AR, why: 'the group answer carries no message',
    find: 'fx.answer(Answer.Group, groupText(name, fx.text))', replace: 'fx.answer(Answer.Group, "")',
    red: t('group') },
  { id: 'k24', kind: 'csh', file: AR, why: 'a no answers nothing (the card would stay in flight)',
    find: '            if (!yes)\n            {\n                fx.answer(Answer.Unlatch, "");\n                return;\n            }', replace: '            if (!yes)\n            {\n                return;\n            }',
    red: t('no', 'odd', 'ansThrow', 'second') },
  { id: 'k25', kind: 'csh', file: AR, why: 'run is called BEFORE the native confirmation',
    find: '            bool yes = false;\n', replace: '            try { fx.run(c.Entry, address); } catch (Exception) { }\n            bool yes = false;\n',
    red: t('before', 'no', 'odd', 'yes', 'sent', 'group', 'moved', 'runres', 'ansThrow', 'second', 'secondThrow', 'fast', 'eight') },
  { id: 'k26', kind: 'csh', file: AR, why: 'the Refused line says "refused"',
    find: 'RunResult.Refused => "group",', replace: 'RunResult.Refused => "refused",',
    red: t('group', 'logline') },
  { id: 'k27', kind: 'csh', file: AR, why: 'the default log line (Failed, and any other value) says "moved"',
    find: '_ => "failed",', replace: '_ => "moved",',
    red: t('runres', 'logline') },
  { id: 'k28', kind: 'csh', file: AR, why: 'fill replaces {0} by string and has no FormatException fallback',
    find: 'try { return string.Format(s, name); } catch (FormatException) { return s + " " + name; }', replace: 'return s.Replace("{0}", name);',
    red: t('stray') },
  { id: 'k29', kind: 'csh', file: AR, why: 'a translation with a stray brace returns the text without the name',
    find: 'return s + " " + name;', replace: 'return s;',
    red: t('stray') },
  { id: 'k30', kind: 'csh', file: AR, why: 'the name is formatted a second time (a nick with {1} throws and falls back)',
    find: 'try { return string.Format(s, name); }', replace: 'try { return string.Format(string.Format(s, name), name); }',
    red: t('group', 'texts', 'hostile') },
  { id: 'k31', kind: 'csh', file: AR, why: 'the nick is not trimmed',
    find: 'string n = (nick ?? "").Trim();', replace: 'string n = nick ?? "";',
    red: t('name') },
  { id: 'k32', kind: 'csh', file: AR, why: 'a nick equal to the address is shown as the name',
    find: 'n.Length == 0 || n == (address ?? "")', replace: 'n.Length == 0',
    red: t('name') },
  { id: 'k33', kind: 'csh', file: AR, why: 'a 13-character address is cut',
    find: 's.Length <= 13', replace: 's.Length <= 12',
    red: t('short') },
  { id: 'k34', kind: 'csh', file: AR, why: 'the short address keeps 5 characters in front',
    find: 's.Substring(0, 6)', replace: 's.Substring(0, 5)',
    red: t('group', 'name', 'short', 'hostile') },
  { id: 'k35', kind: 'csh', file: AR, why: 'a fifth run result',
    find: 'public enum RunResult { Sent, Refused, Moved, Failed }', replace: 'public enum RunResult { Sent, Refused, Moved, Failed, Extra }',
    red: t('consts') },
  { id: 'k36', kind: 'csh', file: AR, why: 'the offer word is addAgain',
    find: 'public const string OfferWord = "addagain";', replace: 'public const string OfferWord = "addAgain";',
    red: t('word') },
  { id: 'k37', kind: 'csh', file: AR, why: 'offerWord says the word for any stored contact',
    find: 'mayOffer(switchOn, c) ? OfferWord : ""', replace: 'c != null ? OfferWord : ""',
    red: t('word') },
  { id: 'k38', kind: 'csh', file: AR, why: 'the OK label is formatted with the name',
    find: 'sl("contact-new-addagain-ok") ?? ""', replace: 'fill(sl("contact-new-addagain-ok"), name)',
    red: t('texts') },
  { id: 'k39', kind: 'csh', file: AR, why: 'the title and the text swap their keys',
    find: 'fill(sl("contact-new-addagain-title"), name), fill(sl("contact-new-addagain-text"), name)', replace: 'fill(sl("contact-new-addagain-text"), name), fill(sl("contact-new-addagain-title"), name)',
    red: t('before', 'texts', 'stray', 'hostile') },
  { id: 'k40', kind: 'csh', file: AR, why: 'the group text uses the key of the confirmation text',
    find: 'fill(sl("contact-new-addagain-group"), name)', replace: 'fill(sl("contact-new-addagain-text"), name)',
    red: t('group', 'texts', 'stray') },
  { id: 'k41', kind: 'csh', file: SF, why: 'a stored 0 acts outside dev mode (no effectiveFlag)',
    find: 'S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1))', replace: 'Preferences.Default.Get(OnKey, 1) == 1',
    red: t('rule') },
  { id: 'k42', kind: 'csh', file: SF, why: 'the [FLAGS] line loses its "on="',
    find: '"[FLAGS] addagain on="', replace: '"[FLAGS] addagain "',
    red: t('rule') },
  { id: 'k43', kind: 'csh', file: RU, why: 'the ninth row is gone from the table',
    find: '("netpause", NetPauseFlags.PauseKey),\n        ("addagain", AddAgainFlags.OnKey) };', replace: '("netpause", NetPauseFlags.PauseKey) };',
    red: [...t('row'), ...SWITCH_ROW_TESTS] },
  { id: 'k44', kind: 'csh', file: RU, why: 'the ninth row reads the netpause key',
    find: '("addagain", AddAgainFlags.OnKey) };', replace: '("addagain", NetPauseFlags.PauseKey) };',
    red: [...t('row'), ...SWITCH_ROW_TESTS] },
  { id: 'k45', kind: 'csh', file: AR, why: 'a confirmation that throws, faults or is cancelled counts as a yes',
    find: 'catch (Exception) { yes = false; }', replace: 'catch (Exception) { yes = true; }',
    red: t('odd') },
  { id: 'k46', kind: 'csh', file: AR, why: 'run is called twice after a yes',
    find: 'try { r = fx.run(c.Entry, address); }', replace: 'try { fx.run(c.Entry, address); r = fx.run(c.Entry, address); }',
    red: t('before', 'yes', 'sent', 'group', 'runres', 'ansThrow', 'second', 'secondThrow', 'fast', 'eight') },
  { id: 'k47', kind: 'csh', file: AR, why: 'dialogName skips SafetyRules.dialogName (no cleaning, no cap)',
    find: 'return SafetyRules.dialogName(n.Length == 0 || n == (address ?? "") ? null : n, shortAddress(address));', replace: 'return n.Length == 0 || n == (address ?? "") ? shortAddress(address) : n;',
    red: t('name', 'clean') },
];

const wanted = process.argv.slice(2);
const ids = BREAKS.map((b) => b.id);
if (ids.length !== new Set(ids).size) { console.error('breaks-a: a break id is used twice'); process.exit(2); }
const unknown = wanted.filter((id) => !ids.includes(id));
if (unknown.length) { console.error('breaks-a: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + ids.join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'renewkeys-break-'));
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

/* the stash of everything a build writes: the html folder of the built shells, the bundle, the legal-docs source */
const stash = join(top, 'stash');
const needsStash = selected.some((b) => b.rebuild);
if (needsStash) {
  mkdirSync(stash);
  cpSync(join(copy, HTML), join(stash, 'html'), { recursive: true });
  for (const f of STASHED_FILES) { mkdirSync(dirname(join(stash, f)), { recursive: true }); copyFileSync(join(copy, f), join(stash, f)); }
}
function unstash() {
  rmSync(join(copy, HTML), { recursive: true, force: true });
  cpSync(join(stash, 'html'), join(copy, HTML), { recursive: true });
  for (const f of STASHED_FILES) copyFileSync(join(stash, f), join(copy, f));
}

/* a-> { '<row id>': [failing keys, sorted] } of the red rows; throws when the run printed no RESULT line */
function runPins(pins) {
  const r = run(['scripts/run-pins.mjs', '--root', copy, ...pins]);
  const out = String(r.stdout || '');
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  const red = {};
  let rows = 0;
  for (const m of out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)) {
    rows += 1;
    if (m[1] === '✓') continue;
    const id = (/^★ renewkeys (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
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
function step(args) {
  const r = run(args);
  if (r.status !== 0) throw new Error(args.join(' ') + ' failed (exit ' + r.status + '): ' + (String(r.stderr) + String(r.stdout)).slice(-600));
}
function rebuild(what) {
  if (what === 'bundle') { step(['scripts/build-demo-bundle.mjs']); step(['scripts/build-shells.mjs', 'contact_new', 'home']); }
  else step(['scripts/build-shells.mjs', what]);
}
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));
const fullName = (n) => (n.includes('.') ? n : 'AddAgainRulesTests.' + n);

let controlOk = true;
{
  const notes = [];
  try {
    const pinMods = [...new Set(selected.filter((b) => b.kind === 'pins').flatMap((b) => b.pins))];
    if (pinMods.length) { const c = runPins(pinMods); notes.push(pinMods.join(' + ') + ': ' + c.rows + ' rows, ' + Object.keys(c.red).length + ' red' + (Object.keys(c.red).length ? ' ' + JSON.stringify(c.red) : '')); if (Object.keys(c.red).length || !c.rows) controlOk = false; }
    if (selected.some((b) => b.kind === 'csh')) { const c = runCsh(); notes.push('csh: pass=' + c.pass + ' fail=' + c.fail); if (c.fail) controlOk = false; }
  } catch (e) { controlOk = false; notes.push('ERROR ' + e.message); }
  console.log((controlOk ? 'CONTROL: ' : 'CONTROL FAILED: ') + notes.join(' | '));
}

let good = 0;
for (const b of selected) {
  const file = join(copy, b.file);
  const text = readFileSync(file, 'utf8');
  let verdict, pass = false;
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file + ' (must be exactly once)');
    writeFileSync(file, text.split(b.find).join(b.replace));
    if (b.rebuild) rebuild(b.rebuild);
    if (b.kind === 'csh') {
      const got = runCsh();
      const plan = b.red.map(fullName).sort();
      pass = same(got.red, plan) && got.unnamed.length === 0;
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH - planned ' + JSON.stringify(plan)) + ' - red ' + JSON.stringify(got.red) + (got.unnamed.length ? ' | OTHER RED ' + JSON.stringify(got.unnamed.slice(0, 5)) : '');
    } else {
      const got = sortRed(runPins(b.pins).red), plan = sortRed(b.red);
      pass = same(got, plan);
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH - planned ' + JSON.stringify(plan)) + ' - red ' + JSON.stringify(got);
    }
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally {
    writeFileSync(file, text);
    if (b.rebuild) unstash();
  }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);

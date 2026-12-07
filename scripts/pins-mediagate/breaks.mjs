/* mediagate — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-mediagate/breaks.mjs [<break id> …]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and
 * `../Ixian-Core` linked beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in ONE
 * file (`find` must stand exactly once), the run, and the file is put back.
 *   kind 'pins' — `node scripts/run-pins.mjs --root <copy> <pins>`; a red row is read as its id (`★ mediagate <id> …`) and the
 *                 key list after `failing: `. PASS = the red rows AND their failing keys are exactly `red`.
 *   kind 'csh'  — `node scripts/run-csh.mjs` in the copy; PASS = the red tests are exactly `red` (MediaAutoTests.<name>).
 * The shell breaks edit the BUILT Spixi/Resources/Raw/html/chat.html (the pin reads the built file; no generator runs).
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. A break that turns several
 * rows red says so in `red`, with the reason in `why`. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const BUILT = 'Spixi/Resources/Raw/html/chat.html', SCP = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', FLAGS = 'Spixi/Utils/SpixiFlags.cs';
const A = ['pins-mediagate/a-shell'], B = ['pins-mediagate/b-page'];
const p = (prefix, keys) => keys.map((k) => prefix + k);
const CLOSED = ['tenorTap', 'giphyTap', 'noIcon', 'noRequest', 'noRemote'], OPENED = ['tenorLoads', 'giphyLoads', 'iconSet', 'oneRequestEach'];

const BREAKS = [
  /* ── the shell (pin a) ── */
  { id: 's1', kind: 'pins', pins: A, file: BUILT, why: 'the gate does not close on the Off state',
    find: "if (mediaWord === 'wait' || mediaWord === 'off') return false;", replace: "if (mediaWord === 'wait' || mediaWord === 'offf') return false;",
    red: { a1: [...CLOSED, 'bothOnFirst', 'bothOffFirst'], a5: ['bothTap', 'onlyIt', 'otherNeverAsked'], a8: ['closedFirst', 'neitherKeepsOff', 'oneRender'], a9: p('off.', CLOSED) } },
  { id: 's2', kind: 'pins', pins: A, file: BUILT, why: 'one edit: On wins when a list holds both words',
    find: "words.includes('mediaAutoOff') ? 'off' : (words.includes('mediaAutoOn') ? 'on' : ", replace: "words.includes('mediaAutoOn') ? 'on' : (words.includes('mediaAutoOff') ? 'off' : ",
    red: { a1: ['bothOnFirst', 'bothOffFirst'] } },
  { id: 's3', kind: 'pins', pins: A, file: BUILT, why: 'the On word closes the gate',
    find: "(words.includes('mediaAutoOn') ? 'on' : ", replace: "(words.includes('mediaAutoOn') ? 'off' : ",
    red: { a2: OPENED, a4: [...p('after.', OPENED), 'oneRender', ...p('withReply.', OPENED)], a6: ['openFirst'], a8: ['onOpens', 'oneRender', 'neitherKeepsOn'], a9: p('on.', OPENED) } },
  { id: 's4', kind: 'pins', pins: A, file: BUILT, why: 'the On word is not read: a later On does not undo an Off',
    find: "(words.includes('mediaAutoOn') ? 'on' : ", replace: "(words.includes('mediaAutoOnn') ? 'on' : ",
    red: { a8: ['onOpens', 'oneRender', 'neitherKeepsOn'] } },
  { id: 's5', kind: 'pins', pins: A, file: BUILT, why: 'a list with neither word closes the gate (the old path is lost)',
    find: "(mediaWord === 'wait' ? 'none' : mediaWord)", replace: "(mediaWord === 'wait' ? 'off' : mediaWord)",
    red: { a3: [...p('absent.', OPENED), ...p('keyOn.', OPENED), ...p('emptyList.', OPENED)], a7: p('envOffListNone.', OPENED), a9: p('neither.', OPENED) } },
  { id: 's6', kind: 'pins', pins: A, file: BUILT, why: "the page key 'off' is not honoured",
    find: "localStorage.getItem(MEDIA_AUTOLOAD_KEY) !== 'off'; } catch (_) { return true; }", replace: "localStorage.getItem(MEDIA_AUTOLOAD_KEY) !== 'offf'; } catch (_) { return true; }",
    red: { a3: p('keyOff.', CLOSED), a6: [...p('keyOff.', CLOSED), 'offAtNextRender'] } },
  { id: 's7', kind: 'pins', pins: A, file: BUILT, why: 'not closed before the first setCaps',
    find: "if (mediaWord === 'wait' || mediaWord === 'off') return false;", replace: "if (mediaWord === 'waitt' || mediaWord === 'off') return false;",
    red: { a4: [...p('before.', CLOSED), 'noTimerOpens', 'oneRender', ...p('after.', ['oneRequestEach']), ...p('withReply.', ['oneRequestEach'])], a7: p('envOnNoList.', CLOSED), a9: p('noList.', CLOSED) } },
  { id: 's8', kind: 'pins', pins: A, file: BUILT, why: 'no render when a setCaps changes the gate after the first paint',
    find: '|| autoBefore !== mediaAutoloadOn()) && firstRenderDone) renderLog();', replace: '|| autoBefore === mediaAutoloadOn()) && firstRenderDone) renderLog();',
    red: { a4: [...p('after.', OPENED), 'oneRender'], a8: ['onOpens', 'oneRender', 'neitherNoRender', 'laterNoRender'] } },
  { id: 's9', kind: 'pins', pins: A, file: BUILT, why: 'one tap opens every tile at the next render',
    find: 'autoload: mediaAutoloadOn() || loadedMedia.has(media.url),', replace: 'autoload: mediaAutoloadOn() || loadedMedia.size > 0,',
    red: { a5: ['otherNeverAsked'] } },
  { id: 's10', kind: 'pins', pins: A, file: BUILT, why: 'one edit: the Off word is read from the capability table, not from the list',
    find: "words.includes('mediaAutoOff') ? 'off' : ", replace: "bridge.cap('mediaAutoOff') ? 'off' : ",
    red: { a7: p('envOffListNone.', OPENED), a8: ['onOpens', 'oneRender', 'neitherKeepsOn'] } },
  { id: 's11', kind: 'pins', pins: A, file: BUILT, why: 'a store that throws closes the gate under On and under no word',
    find: "localStorage.getItem(MEDIA_AUTOLOAD_KEY) !== 'off'; } catch (_) { return true; }", replace: "localStorage.getItem(MEDIA_AUTOLOAD_KEY) !== 'off'; } catch (_) { return false; }",
    red: { a9: [...p('on.', OPENED), ...p('neither.', OPENED)] } },
  { id: 's12', kind: 'pins', pins: A, file: BUILT, why: 'the remote app icon does not ask the gate',
    find: '((remoteIcon && mediaAutoloadOn()) ? rawIcon : null)', replace: '((remoteIcon || mediaAutoloadOn()) ? rawIcon : null)',
    red: { a1: ['noIcon', 'noRequest', 'noRemote', 'bothOnFirst', 'bothOffFirst'], a3: p('keyOff.', ['noIcon', 'noRequest', 'noRemote']), a4: [...p('before.', ['noIcon', 'noRequest', 'noRemote']), 'noTimerOpens', ...p('after.', ['oneRequestEach']), ...p('withReply.', ['oneRequestEach'])],
      a6: [...p('keyOff.', ['noIcon', 'noRequest', 'noRemote']), 'offAtNextRender'], a7: p('envOnNoList.', ['noIcon', 'noRequest', 'noRemote']), a8: ['closedFirst', 'neitherKeepsOff', 'onOpens'], a9: [...p('off.', ['noIcon', 'noRequest', 'noRemote']), ...p('noList.', ['noIcon', 'noRequest', 'noRemote'])] } },
  { id: 's13', kind: 'pins', pins: A, file: BUILT, why: 'a 5 s timer frees the wait state and re-renders',
    find: "  let mediaWord = 'wait';", replace: "  let mediaWord = 'wait'; setTimeout(() => { if (mediaWord === 'wait') { mediaWord = 'none'; renderLog(); } }, 5000);",
    red: { a4: ['noTimerOpens', 'after.oneRequestEach', 'oneRender'] } },
  { id: 's14', kind: 'pins', pins: A, file: BUILT, why: 'every later setCaps re-renders the log, whether or not the gate changed',
    find: '|| autoBefore !== mediaAutoloadOn()) && firstRenderDone) renderLog();', replace: '|| true) && firstRenderDone) renderLog();',
    red: { a8: ['neitherNoRender', 'laterNoRender'] } },
  /* ── the page and the block (pin b) ── */
  { id: 'p1', kind: 'pins', pins: B, file: SCP, why: 'the page sends the opposite of the mirror',
    find: 'MediaAutoFlags.capWord(MediaAutoFlags.AutoWord, SAutoDownload.loadPictures);', replace: 'MediaAutoFlags.capWord(MediaAutoFlags.AutoWord, !SAutoDownload.loadPictures);',
    red: { b1: ['site', 'once', 'beforeHistory'] } },
  { id: 'p2', kind: 'pins', pins: B, file: SCP, why: 'the page does not ask the switch',
    find: 'MediaAutoFlags.capWord(MediaAutoFlags.AutoWord, SAutoDownload.loadPictures);', replace: 'MediaAutoFlags.capWord(true, SAutoDownload.loadPictures);',
    red: { b1: ['site', 'once', 'beforeHistory'], b2: ['namers'] } },
  { id: 'p3', kind: 'pins', pins: B, file: FLAGS, why: 'the two words swapped',
    find: 'loadPictures ? ",mediaAutoOn" : ",mediaAutoOff";', replace: 'loadPictures ? ",mediaAutoOff" : ",mediaAutoOn";',
    red: { b3: ['capWord'] } },
  { id: 'p4', kind: 'pins', pins: B, file: FLAGS, why: 'the [FLAGS] line carries the whole number',
    find: '"[FLAGS] mediagate autoword=" + (b & 1);', replace: '"[FLAGS] mediagate autoword=" + b;',
    red: { b3: ['line'] } },
  /* ★ re-based for the media word in the Settings page: the Settings verb's one write of the mirror moved, unchanged, to the partial
     SettingsPage.MediaWord.cs (writeLoadPictures), so p5 edits it there; the fault and the planned red are unchanged */
  { id: 'p5', kind: 'pins', pins: B, file: 'Spixi/Pages/Settings/SettingsPage.MediaWord.cs', why: 'a third writer of the mirror through its preference key',
    find: 'SAutoDownload.loadPictures = value;', replace: 'SAutoDownload.loadPictures = value; Preferences.Default.Set("photoAutoDlLoadPictures", value);',
    red: { b2: ['mirrorKey'] } },
  /* ── the C# rule, executed (csh MediaAutoTests) ── */
  { id: 'c1', kind: 'csh', file: FLAGS, why: 'the word is the opposite of the mirror',
    find: '=> !switchOn ? "" : loadPictures ? ",mediaAutoOn"', replace: '=> !switchOn ? "" : !loadPictures ? ",mediaAutoOn"',
    red: ['word_follows_the_mirror', 'word_in_a_caps_list', 'flags_read_lazily_one_line'],
    also: ['resend_reads_both_switches', 'resend_word_is_the_new_copy', 'settings_word_follows_the_copy_and_its_switch', 'settings_word_unknown_copy_is_off', 'resend_unknown_read_sends_off_or_a_known_on_read_back', 'resend_never_on_without_a_read_back_of_on'] },
  { id: 'c2', kind: 'csh', file: FLAGS, why: 'a word with the switch OFF, none with it ON',
    find: '=> !switchOn ? "" : loadPictures', replace: '=> switchOn ? "" : loadPictures',
    red: ['word_follows_the_mirror', 'switch_off_gives_no_word', 'word_in_a_caps_list', 'flags_read_lazily_one_line'],
    also: ['resend_nothing_without_a_word', 'resend_reads_both_switches', 'resend_word_is_the_new_copy', 'settings_word_follows_the_copy_and_its_switch', 'settings_word_unknown_copy_is_off', 'resend_unknown_read_sends_off_or_a_known_on_read_back', 'resend_never_on_without_a_read_back_of_on'] },
  { id: 'c3', kind: 'csh', file: FLAGS, why: 'an absent key reads 0',
    find: 'Preferences.Default.Get(AutoWordKey, 1)', replace: 'Preferences.Default.Get(AutoWordKey, 0)',
    red: ['flags_absent_is_on', 'flags_own_switch'],
    also: ['flags_own_switches'] },
  { id: 'c4', kind: 'csh', file: FLAGS, why: 'a stored 0 acts outside dev mode',
    find: '            return S16PassRules.effectiveFlag(dev, s) ? 1 : 0;\n        }\n\n        /** The word for the setCaps list', replace: '            return S16PassRules.effectiveFlag(true, s) ? 1 : 0;\n        }\n\n        /** The word for the setCaps list',
    red: ['flags_stored_zero_acts_only_in_dev_mode'] },
  { id: 'c5', kind: 'csh', file: FLAGS, why: 'the [FLAGS] line carries the whole number',
    find: '"[FLAGS] mediagate autoword=" + (b & 1);', replace: '"[FLAGS] mediagate autoword=" + b;',
    red: ['flags_line_text'] },
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + BREAKS.map((b) => b.id).join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'mediagate-break-'));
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

/* → { '<row id>': [failing keys, sorted] } of the red rows; throws when the run printed no RESULT line */
function runPins(pins) {
  const r = run(['scripts/run-pins.mjs', '--root', copy, ...pins]);
  const out = String(r.stdout || '');
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  const red = {};
  let rows = 0;
  for (const m of out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)) {
    rows += 1;
    if (m[1] === '✓') continue;
    const id = (/^★ mediagate (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
    let keys = ['<no key list>'];
    try { keys = JSON.parse((/failing: (\[[^\]]*\])/.exec(m[2]) || [])[1]); } catch (e) { /* keeps the marker */ }
    red[id] = keys.slice().sort();
  }
  return { red, rows };
}
/* → the red test names of MediaAutoTests, sorted, and every other red line */
function runCsh() {
  const r = run(['scripts/run-csh.mjs']);
  const out = String(r.stdout || '') + String(r.stderr || '');
  const m = /CSH pass=(\d+) fail=(\d+)/.exec(out);
  if (!m) throw new Error('the harness did not run: ' + out.slice(-800));
  const lines = [...out.matchAll(/^ {2}✗ (.*)$/gmu)].map((x) => x[1]);
  const mine = lines.map((l) => (/^MediaAutoTests\.(\w+)/.exec(l) || [])[1]).filter(Boolean).sort();
  /* ★ re-based for the media word in the Settings page: MediaWordTests calls the same capWord and MediaAutoFlags.read, so a break of
     them also turns those tests red; each break lists them in `also` (exactly), any other red test still fails the break */
  const word = lines.map((l) => (/^MediaWordTests\.(\w+)/.exec(l) || [])[1]).filter(Boolean).sort();
  return { mine, word, others: lines.filter((l) => !/^MediaAutoTests\./.test(l) && !/^MediaWordTests\./.test(l)), pass: Number(m[1]), fail: Number(m[2]) };
}
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));

let controlOk = true;
{
  const notes = [];
  try {
    const pins = [...new Set(selected.filter((b) => b.kind === 'pins').flatMap((b) => b.pins))];
    if (pins.length) { const c = runPins(pins); notes.push(pins.join(' + ') + ': ' + c.rows + ' rows, ' + Object.keys(c.red).length + ' red'); if (Object.keys(c.red).length || !c.rows) controlOk = false; }
    if (selected.some((b) => b.kind === 'csh')) { const c = runCsh(); notes.push('csh: pass=' + c.pass + ' fail=' + c.fail); if (c.fail) controlOk = false; }
  } catch (e) { controlOk = false; notes.push('ERROR ' + e.message); }
  console.log((controlOk ? 'CONTROL: ' : 'CONTROL FAILED: ') + notes.join(' · '));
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
    if (b.kind === 'csh') {
      const got = runCsh();
      pass = same(got.mine, b.red.slice().sort()) && same(got.word, (b.also || []).slice().sort()) && got.others.length === 0;
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(b.red.slice().sort())) + ' — red ' + JSON.stringify(got.mine) + (got.word.length || b.also ? ' · MediaWordTests red ' + JSON.stringify(got.word) : '') + (got.others.length ? ' · OTHER RED ' + JSON.stringify(got.others.slice(0, 5)) : '');
    } else {
      const got = sortRed(runPins(b.pins).red), plan = sortRed(b.red);
      pass = same(got, plan);
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(plan)) + ' — red ' + JSON.stringify(got);
    }
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally { writeFileSync(file, text); }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);

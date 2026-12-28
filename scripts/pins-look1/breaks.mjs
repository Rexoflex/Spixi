/* look1 — the deliberate-break runner of the phone's font (P182) and of the first welcome screen. BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-look1/breaks.mjs [<break id> …]
 * One temp copy of the tree (tracked and untracked-not-ignored files; node_modules and ../Ixian-Core linked beside it). A control
 * runs first on the unedited copy: 0 red. Per break: one replacement in one file (`find` stands exactly once), the run, the file
 * is put back.
 *   kind 'csh'  — scripts/run-csh.mjs; the red tests (Class.method) must be exactly `red`.
 *   kind 'pins' — scripts/run-pins.mjs pins-look1/a-font pins-look1/b-welcome; the red rows and their failing keys must be exactly `red`.
 *   kind 'run'  — scripts/pins-look1/run.mjs (PhoneFont.cs over the model of Android); the red lines must start as `red` says.
 * Exit 0 only when the control and every selected break are as planned. A regression that is not written here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const RU = 'Spixi/Utils/PhoneFontRules.cs', PF = 'Spixi/Platforms/Android/PhoneFont.cs', WV = 'Spixi/Platforms/Android/WebViewRenderer.cs', SF = 'Spixi/Utils/SpixiFlags.cs', SR = 'Spixi/Utils/SwitchRowRules.cs';
const DEV = 'src/shells/dev.html', PAGE = 'Spixi/Resources/Raw/html/lock.html', BUN = 'Spixi/Resources/Raw/html/spixi.bundle.js', TOK = 'src/styles/tokens.css';
const t = (...n) => n.map((x) => 'PhoneFontTests.pf_' + x), FOUR = 'one_rule_for_each_file', VAR = 'a_variable_font_spans_its_weights', ONE = 'a_weight_without_a_file_has_no_rule', NO = 'no_change', ROBOTO = 'roboto_is_known_by_its_file', WHY = 'why_names_the_rule_the_weight_and_the_file', DIRS = 'each_read_only_folder_and_the_size_limit', PLACE = 'the_place_in_the_page', SWITCH = 'the_switch_and_its_row', NAME = 'a_name_of_its_own';
const csh = (id, file, why, find, replace, red) => ({ id, kind: 'csh', file, why, find, replace, red });
const pin = (id, file, why, find, replace, red) => ({ id, kind: 'pins', file, why, find, replace, red });
const run1 = (id, file, why, find, replace, red) => ({ id, kind: 'run', file, why, find, replace, red });

const BREAKS = [
  /* the rules */
  csh('x1', RU, '"sans-serif" is a font of its own', ' && family.Trim() != "sans-serif"', '', t(NAME)),
  csh('x2', RU, 'Roboto under another name changes the page', 'Roboto.IsMatch(drawn[0].Path ?? "")', 'false', t(ROBOTO)),
  csh('x21', RU, 'a font with a name like Roboto counts as Roboto', '/Roboto(Static)?-', '/Ro[A-Za-z]*-', t(ROBOTO)),
  csh('x22', RU, 'an italic of Roboto refuses the whole family', 'Roboto.IsMatch(drawn[0].Path ?? "") ? ("roboto", drawn[0])', 'drawn.Any(d => Roboto.IsMatch(d.Path ?? "")) ? ("roboto", drawn[0])', t(ROBOTO)),
  csh('x23', RU, 'the log names the first weight, not the refused one', '" weight=" + f.Weight', '" weight=" + drawn[0].Weight', t(WHY)),
  csh('x24', RU, 'the log gets the name as it is', 'Regex.Replace((f.Path ?? "").Split(\'/\')[^1], "[^A-Za-z0-9._-]", "_")', '(f.Path ?? "").Split(\'/\')[^1]', t(WHY)),
  csh('x3', RU, 'a file that is not ok is left out, and the rest goes in', 'if (why(drawn).Length > 0) return "";', 'if (why(drawn) is "rule=upright" || why(drawn).Contains("=roboto")) return ""; drawn = drawn.Where(d => no(d) == "").ToList();', t(NO)),
  csh('x4', RU, 'a folder that apps can write', '(system|system_ext|product|vendor)/fonts/', '(system|system_ext|product|vendor|data)/fonts/(files/)?', t(NO, WHY)),
  csh('x5', RU, 'a file name with a quote', '[A-Za-z0-9._-]*', '[^/]*', t(NO)),
  csh('x6', RU, 'a line end behind the name', '[oO][tT][fF])\\z"', '[oO][tT][fF])$"', t(NO)),
  csh('x7', RU, 'a collection', 'f.Ttc != 0 ?', 'false ?', t(NO, WHY)),
  csh('x8', RU, 'no size limit', '> 0 and <= MaxBytes', '> 0', t(NO)),
  csh('x9', RU, 'one rule for each answer, not for each file', 'drawn.GroupBy(f => f.Path!, StringComparer.Ordinal)', 'drawn.GroupBy(f => f.Path! + new string(\'\\0\', drawn.ToList().IndexOf(f)), StringComparer.Ordinal)', t(FOUR, VAR)),
  csh('x10', RU, 'a variable font has its first weight only', '(f.Max > f.Min ? " " + f.Max : "")', '""', t(VAR)),
  csh('x11', RU, 'an upright file is the italic', 'g.All(f => f.Italic)', 'g.Any(f => f.Italic)', t(VAR)),
  csh('x12', RU, 'a late file makes the text jump', 'font-display:optional', 'font-display:swap', t(FOUR, VAR, ONE)),
  csh('x13', RU, 'the page does not ask for the files before its first paint', 'string.Concat(files.Select(f => "<link rel=\\"preload\\" as=\\"font\\" href=\\"" + f.Url + "\\">"))', '""', t(FOUR)),
  csh('x14', RU, 'the block stands in front of the tokens', 'IndexOf("</head>"', 'IndexOf("<style>"', t(PLACE)),
  csh('x17', RU, 'an italic is the plain text', ' || drawn[0].Italic', '', t(NO, WHY)),
  csh('x18', RU, 'an empty file', 'f.Bytes is not (> 0 and <=', 'f.Bytes is not (<=', t(NO, WHY)),
  csh('x19', RU, 'a weight that CSS does not know', 'f.Weight is not (>= 1 and <= 1000) ? "weight" : ""', '""', t(NO, WHY)),
  csh('x15', SF, 'the switch has the key of another', 'OnKey = "flagPhoneFont"', 'OnKey = "flagAgentLook"', t(SWITCH).concat(['every_name_maps_to_its_key', 'store_only_in_dev_mode_with_a_good_tail', 'table_order_and_keys'].map((x) => 'SwitchRowTests.' + x))),
  csh('x16', RU, 'the largest file is refused', '<= MaxBytes', '< MaxBytes', t(DIRS)),
  /* the glue over the model */
  run1('r1', PF, 'Android 11 is asked', 'OperatingSystem.IsAndroidVersionAtLeast(31)', 'OperatingSystem.IsAndroidVersionAtLeast(31) || true', ['Android 11', '… Android was not asked']),
  run1('r2', PF, 'a mini app gets the font', ' || SafetyRules.isMiniAppMarker(classId)', '', ['a mini app']),
  run1('r3', PF, 'the switch OFF still changes the page', '!PhoneFontFlags.On || ', '', ['the switch OFF', '… Android was not asked']),
  run1('r4', PF, 'the italic is not asked for', '.Append(drawn(400, true))', '', ['the Motorola: four files, in front of the stack', 'found one time for eight pages and warm(), one line in the log']),
  run1('r5', PF, 'found again for each page', 'string css = block.Value;', 'string css = find();', ['Android 11', 'Android throws', 'a collection', 'a file that is not there', 'a font that is not from a file', 'a name that Android does not know gives Roboto', 'a variable font with a narrow width that Android sets', 'a variable font with an axis of its own', 'an empty name', 'found one time for eight pages and warm(), one line in the log', 'no such text in this Android', 'the A52s: sans-serif, nothing is drawn']),
  run1('r6', PF, 'the weight that was drawn is not read', 'over >= 1 ? (int)over : font.Style.Weight', 'font.Style.Weight', ['Android 15: a variable font with one entry keeps its real weights']),
  run1('r7', PF, 'another axis is lost in silence', 'a.Tag is "wght" or "ital" or "slnt" ||', 'a.Tag is "wght" or "ital" or "slnt" or "GRAD" ||', ['a variable font with an axis of its own']),
  run1('r8', PF, 'each width is the normal one', ' && a.StyleValue == 100', '', ['a variable font with a narrow width that Android sets']),
  csh('x20', RU, 'what Android sets in the file is not looked at', 'f.Lost ?', 'false ?', t(NO, WHY)),
  run1('r9', PF, 'the old question: is it the file of "sans-serif"', 'css = PhoneFontRules.block(drawn);', 'css = ask("sans-serif")[0].Path == drawn[0].Path ? "" : PhoneFontRules.block(drawn);', ['... and names one that Android does not know: the font that the phone draws', 'a phone maker who draws sans-serif with his own font, too', 'found one time for eight pages and warm(), one line in the log']),
  run1('r10', PF, 'each page has the probe', 'Interlocked.Exchange(ref asked, 1) == 0', 'true', ['... and names one that Android does not know: the font that the phone draws', 'a phone maker who draws sans-serif with his own font, too', 'only the first page of a test build has the probe', 'the Motorola: four files, in front of the stack']),
  run1('r11', PF, 'the log does not say why', '"same " + PhoneFontRules.why(drawn)', '"same"', ['a collection', 'a file that is not there', 'a font that is not from a file', 'a name that Android does not know gives Roboto', 'a variable font with a narrow width that Android sets', 'a variable font with an axis of its own']),
  /* the source text */
  pin('s1', WV, 'the font goes in after the page went to the WebView', '        html = PhoneFont.page(html, Element?.ClassId);\n', '', { f1: ['load', 'once'] }),
  pin('s2', WV, 'the renderer does not say which WebView it is', 'PhoneFont.page(html, Element?.ClassId)', 'PhoneFont.page(html, null)', { f1: ['load'] }),
  pin('s3', PF, 'the mini app guard is out', ' || SafetyRules.isMiniAppMarker(classId)', '', { f1: ['guard'] }),
  pin('s12', PF, 'a store build puts the probe into the page', '#if SPIXI_DEV_COEXIST\n        if (css.Length', '#if !STORE\n        if (css.Length', { f5: ['fenced'] }),
  pin('s13', PF, 'a store build writes the line', '#if SPIXI_DEV_COEXIST\n        try { Logging', '#if !STORE\n        try { Logging', { f5: ['fenced'] }),
  pin('s14', PF, 'the probe sends what it saw to the app', 'console.info("[FONT] page', 'location.href="ixian:font";console.info("[FONT] page', { f5: ['quiet'] }),
  pin('s4', PF, 'the resources that do not see the pick of the user', 'Android.App.Application.Context.Resources!', 'Android.Content.Res.Resources.System!', { f2: ['resources'] }),
  pin('s5', PF, 'a fixed path', 'string css = "", end = "old";', 'string css = "/product/fonts/A.ttf", end = "old";', { f2: ['files', 'folders'] }),
  pin('s6', WV, 'the first page waits for the whole question', '        PhoneFont.warm();\n', '', { f2: ['start'] }),
  pin('s7', TOK, 'the stack of the tokens changes alone', '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;\n', '"Segoe UI", Roboto, sans-serif;\n', { f3: ['stack'] }),
  pin('s8', PAGE, 'a page declares the name again', '</head>', '<style>:root{--font-ui-native: serif}</style></head>', { f3: ['pages'] }),
  pin('s9', DEV, 'the label does not name the key', 'flagPhoneFont (next start)', 'next start', { f4: ['label'] }),
  pin('s10', SR, 'the row is not in the table', ',\n        ("phonefont", PhoneFontFlags.OnKey)', '', { f4: ['sameNames'] }),
  pin('s11', SF, 'the switch is not read', '            PhoneFontFlags.read();\n', '', { f2: ['oneSwitch'] }),
  /* the welcome */
  pin('w1', BUN, 'the bubble is white again', '#8792ff', '#ffffff', { w1: ['bubble'] }),
  pin('w2', BUN, 'the moon stands where it stood', 'cx="257" cy="76" r="75.6"', 'cx="195" cy="116" r="75.6"', { w1: ['moon'] }),
  pin('w3', BUN, 'a star on the moon', '<circle cx="257" cy="76" r="75.6"', '<circle cx="250" cy="60" r="1" fill="#fff"/><circle cx="257" cy="76" r="75.6"', { w1: ['stars'] }),
  pin('w4', BUN, 'the new light shines into screen 2', 'opacity:calc(1 - var(--p));', '', { w3: ['fresh'] }),
  pin('w5', BUN, 'the stars of screen 2 stand on the moon', '--i:0;z-index:calc(1 - var(--p))', '--i:0', { w3: ['front'] }),
  pin('w6', BUN, 'another screen changes too', 'id="w1oz@@" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0cf"', 'id="w1oz@@" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0ce"', { w2: ['hash'] }),
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks: unknown break id(s): ' + unknown.join(' ')); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'look1-break-'));
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const copy = join(top, 'spixi');
mkdirSync(copy);
{
  const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
  if (list.status !== 0) { console.error('git ls-files failed: ' + list.stderr); process.exit(2); }
  for (const rel of list.stdout.toString('utf8').split('\0').filter(Boolean)) {
    if (rel === 'node_modules' || rel.startsWith('node_modules/') || !existsSync(join(tree, rel))) continue;
    mkdirSync(dirname(join(copy, rel)), { recursive: true });
    copyFileSync(join(tree, rel), join(copy, rel));
  }
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
}
const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return String(r.stdout || '') + String(r.stderr || ''); };
const runners = {
  csh() {
    const out = run(['scripts/run-csh.mjs']);
    if (!/CSH pass=\d+ fail=\d+/.test(out)) throw new Error('the harness did not run: ' + out.slice(-800));
    return [...out.matchAll(/^ {2}✗ ([^:]*)/gmu)].map((m) => m[1].trim()).sort();
  },
  pins() {
    const out = run(['scripts/run-pins.mjs', '--root', copy, 'pins-look1/a-font', 'pins-look1/b-welcome']);
    if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line: ' + out.slice(-800));
    return Object.fromEntries([...out.matchAll(/^ {2}✗ ★ look1 ([fw]\d+) .*failing: (\[[^\]]*\])/gmu)].map((m) => [m[1], JSON.parse(m[2]).sort()]));
  },
  run() {
    const out = run(['scripts/pins-look1/run.mjs']);
    if ((out.match(/^RESULT red=\d+/gm) || []).length !== 2) throw new Error('the run printed no two RESULT lines: ' + out.slice(-800));
    return [...new Set([...out.matchAll(/^RED {2}(.*?)(?: — .*)?$/gmu)].map((m) => m[1]))].sort();
  },
};
const planned = (red) => JSON.stringify(Array.isArray(red) ? [...red].sort() : red);

let controlOk = true;
for (const kind of new Set(selected.map((b) => b.kind))) {
  const red = runners[kind](), none = Object.keys(red).length === 0;
  if (!none) controlOk = false;
  console.log((none ? 'CONTROL: ' : 'CONTROL FAILED: ') + kind + ' red ' + JSON.stringify(red));
}
let good = 0;
for (const b of selected) {
  const file = join(copy, b.file), text = readFileSync(file, 'utf8');
  let verdict = 'ERROR';
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file);
    writeFileSync(file, text.split(b.find).join(b.replace));
    const got = JSON.stringify(runners[b.kind]());
    const pass = got === planned(b.red);
    if (pass) good += 1;
    verdict = (pass ? 'red for exactly its reason' : 'MISMATCH, planned ' + planned(b.red)) + ' — red ' + got;
  } catch (e) { verdict = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
  console.log('BREAK ' + b.id + ' (' + b.why + '): ' + verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);

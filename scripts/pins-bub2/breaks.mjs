/* The deliberate breaks of the pins of bub2, and of the C# tests PhotoViewTests. BY HAND, not a pin, not in the smoke:  node scripts/pins-bub2/breaks.mjs [<break id> …]
 * The runner is the one of pins-bub1/breaks.mjs: one temp copy of the tree, a CONTROL first (0 red), then per break ONE replacement (`find` stands exactly once; a pattern with /g: every place), the bundle
 * and the shells built, the pin, the file put back. PASS = the red rows are exactly `red`. Pin 'csh' = the C# harness, and only its red tests of PhotoViewTests may be there. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHAT = 'src/shells/chat.html', VIEW = 'src/components/photo-view.js', MV = 'src/components/media-viewer.js', MB = 'src/components/media-bubble.js', EV = 'src/components/chat-event.js', AC = 'src/components/agent-chat.js';
const AS = 'src/components/attach-sheet.js', TOK = 'src/styles/tokens.css', RE = 'src/components/reactions.js', DA = 'src/components/desktop-anchors.js', ACSS = 'src/styles/agent.css';
const PH = 'Spixi/Pages/Chat/SingleChatPage.Photos.cs', RU = 'Spixi/Utils/S11MediaRules.cs', PG = 'Spixi/Meta/SPhotoGroups.cs', AN = 'Spixi/Platforms/Android/SFileOperations.cs', IO = 'Spixi/Platforms/iOS/SFileOperations.cs', HOME = 'Spixi/Pages/Home/HomePage.xaml.cs', AG = 'Spixi/Utils/AlbumGeoFlags.cs';
const k = (pin) => (id, file, find, to, ...red) => ({ id, pin, file, find, to, red });
const a = k('b-album'), v = k('c-view'), l = k('d-looks'), c = k('a-cs'), t = k('csh');
const BREAKS = [
  v('save-the-first', VIEW, "run: (it) => sendOnce('ixian:savePhoto:' + it.token)", "run: (it, view) => sendOnce('ixian:savePhoto:' + view.items()[0].token)", 'V1', 'V2'),
  v('reply-stays-open', VIEW, 'const rec = recOf(it); view.close(); chat.reply(rec);', 'const rec = recOf(it); chat.reply(rec);', 'V1'),
  v('delete-asks-nothing', CHAT, "askDelete: (id, host) => askDelete(1, () => { const rec = model.get(String(id)); if (rec) onMenuAction('delete', rec); }, host),", "askDelete: (id) => { const rec = model.get(String(id)); if (rec) onMenuAction('delete', rec); },", 'V2'),
  v('the-question-stays', MV, '    if (i === at) clear();\n', '', 'V2', 'V10'),
  v('a-deleted-photo-stays', CHAT, '      photoView.gone(id);\n', '', 'V2'),
  v('the-name-of-the-chat', CHAT, "!mode.isMulti ? peerQuoteName() || truncateAddressMiddle(who.address) : h.senderIsAddress", "true ? peerQuoteName() || truncateAddressMiddle(who.address) : h.senderIsAddress", 'V3', 'V9'),
  v('delete-in-a-bot-room', CHAT, 'canDelete: (rec) => isMenuableRec(rec) && canDeleteRec(rec),', 'canDelete: (rec) => isMenuableRec(rec),', 'V3'),
  v('a-gone-photo-opens', CHAT, /\brec\.localGone\b(?! =)/g, 'false', 'V4'),   // three guards stand one behind the other: all of them out
  v('not-loaded-in-the-view', CHAT, 'g ? g.members.filter(viewThumbOf) : []', 'g ? g.members : []', 'V4'),
  v('save-all-for-all', VIEW, "const saves = chat.cap('savePhotos'), of", 'const saves = true, of', 'V5'),
  v('half-is-good', VIEW, "      if (!bad) chat.toast(ok === 1", "      if (ok) chat.toast(ok === 1", 'V6'),
  v('a-size-of-nothing', VIEW, '      if (!value) continue;   // C# does not know every size\n', '', 'V7'),
  v('two-taps-two-files', VIEW, '    if (verb === sent && Date.now() - sentAt < AGAIN_MS) return;\n', '', 'V8'),
  v('no-sign-of-mine', VIEW, 'mark: (it) => chat.mine(recOf(it)),', "mark: () => '',", 'V8'),
  v('the-old-chat-stays', CHAT, ' photoView.keep(() => false);', '', 'V10'),
  v('a-log-made-anew', CHAT, '      if (!prependAnswer) photoView.keep((id) => model.has(String(id)));\n', '', 'V10'),
  v('focus-on-nothing', VIEW, 'setTimeout(() => chat.focus(it.id), 0)', '0', 'V9'),
  v('light-view', MV, "  el.dataset.theme = 'dark';   // a photo stands on dark in both themes\n", '', 'V9'),
  a('no-places', CHAT, 'return Date.now() < a.until ? missing(a) : [];', 'return [];', 'A1', 'A2', 'A3', 'A6', 'A7', 'A9'),
  a('one-by-one', CHAT, "    for (const m of groupOffers(g)) askAccept(m, true);", "    for (const m of groupOffers(g).slice(0, 1)) askAccept(m, true);", 'A2', 'A2b', 'A8'),
  a('alone-in-the-ring', CHAT, 'if (withAlbum) aloneIds.delete(String(rec.id)); else aloneIds.add(String(rec.id));', '', 'A2b', 'A8'),
  a('places-for-ever', CHAT, 'const PLACES_MS = 120000;', 'const PLACES_MS = 12e7;', 'A3'),
  a('a-stored-photo-is-a-place', CHAT, '    for (const r of list) a.seen.add(r.group.index);\n', '', 'A7', 'A8', 'A9'),
  a('one-away-stops-all', CHAT, 'live.every((m) => waits(m) || single(m))', '!live.length', 'A8'),
  a('opened-again-is-a-run', CHAT, 'const single = (m) => !was && !m.acceptAskedAt && !m.cameAt;', 'const single = () => false;', 'A8'),
  a('auto-found-too-late', CHAT, 'if (live.some((m) => m.cameAt && !m.acceptAskedAt)) run.auto = true;', 'if (!was) run.auto = live.some((m) => m.cameAt && !m.acceptAskedAt);', 'A9'),
  a('the-old-count-goes-on', CHAT, '    if (!(albumRuns.get(g.key) || {}).auto) albumRuns.delete(g.key);   // a new tap, a new count\n', '', 'A8'),
  a('a-gap-between-two-photos', CHAT, 'if (!live.length && !(was && was.auto && g.places.length))', 'if (!live.length)', 'A9'),
  a('the-ring-counts-what-runs', CHAT, 'const of = run.auto ? mine : ', 'const of = false ? mine : ', 'A9'),
  a('no-switch', CHAT, "if (!bridge.cap('albumGeo') || !gridEligible(rec)", 'if (!gridEligible(rec)', 'A4'),
  a('places-in-an-old-chat', CHAT, 'if (!existing && !rec.fromLoad && !prependBatch) { noteAlbum(rec);', 'if (!existing) { noteAlbum(rec);', 'A4', 'A8'),
  a('no-menu-on-the-button', MB, 'if (cell) cell.dispatchEvent(', 'if (false) cell.dispatchEvent(', 'A6'),
  l('an-old-name', CHAT, '  function repaintEvents() {\n', '  function repaintEvents() {\n    return;\n', 'L1', 'L2'),
  l('my-own-group', CHAT, "!m.relation || m.relation === 'self' || ", '!m.relation || ', 'L2'),
  l('an-address-for-a-name', CHAT, '!m.name || isAddressShaped(m.name)) return null;', '!m.name) return null;', 'L2'),
  l('no-gutter', AC, "(log.offsetWidth - log.clientWidth) / 2 + 'px'", "'0px'", 'L3'),
  l('four-pixels', ACSS, 'max(0px, calc(var(--spacing-8) - var(--log-gutter, 0px)))', 'max(0px, calc(var(--spacing-4) - var(--log-gutter, 0px)))', 'L3'),
  l('no-colour', AS, 'tile.dataset.action', 'tile.dataset.kind', 'L4'),
  l('a-pale-sign', TOK, '--attach-app-ink: #a3266a;', '--attach-app-ink: #c2568f;', 'L4'),
  l('a-narrow-invite', RE, "if (bubble.offsetWidth < need) bubble.style.minWidth", 'bubble.style.minWidth', 'L5'),
  l('the-menu-on-its-button', DA, 'if (ctx.button) clearOfButton(', 'if (false) clearOfButton(', 'L6'),
  c('save-on-the-iphone', IO, 'PhotoCaps = ",sharePhotos"', 'PhotoCaps = ",savePhoto,sharePhotos"', 'C1'),
  c('gallery-on-android-9', AN, 'Build.VERSION.SdkInt >= BuildVersionCodes.Q;', 'true;', 'C1'),
  c('a-path-of-the-page', PH, 'return SharedItems.localPathOf(fm);', 'return System.IO.Path.Combine("x", name);', 'C2'),
  c('a-space-before-the-code', HOME, ' && SpixiLocalization._SL("index-excerpt-self") is { Length: > 0 } self)', ' && SpixiLocalization._SL("index-excerpt-self") is { } self)', 'C3'),
  c('a-switch-that-is-not-read', 'Spixi/Utils/SpixiFlags.cs', '            AlbumGeoFlags.read();', '', 'C4'),
  c('an-english-text', 'src/strings/fr-fr.json', '"Enregistrer toutes les photos ({n})"', '"Save all photos ({n})"', 'C5'),
  t('a-gone-photo-is-silent', PH, 'saves ? "save" : "share", done.ToString(), (gone + failed).ToString()', 'saves ? "save" : "share", done.ToString(), failed.ToString()', 'all_photos_get_one_answer_with_the_number_that_did_not_work', 'share_speaks_only_when_it_did_not_work', 'only_a_photo_of_the_shown_channel_that_is_on_this_device'),
  t('a-cancel-speaks', PH, 'if (!cancelled && (saves', 'if ((saves', 'all_photos_get_one_answer_with_the_number_that_did_not_work'),
  t('any-channel', PH, 'friend?.getMessage(selectedChannel, ', 'friend?.getMessage(0, ', 'only_a_photo_of_the_shown_channel_that_is_on_this_device'),
  t('the-same-photo-twice', RU, '.Count == ids.Length;', '.Count > 0;', 'ids_only_one_to_ten_different_ones'),
  t('write-over', RU, 'for (int n = 2; File.Exists(to); n++) to = Path.Combine(folder, stem + " (" + n + ")" + ext);', 'File.Delete(to);', 'a_copy_never_writes_over_a_file'),
  t('a-half-photo-stays', RU, 'try { File.Delete(to); } catch (Exception) { }   // no half photo stays', '', 'a_copy_never_writes_over_a_file'),
  t('the-album-stays-staged', PG, '                stage = default;\n', '', 'the_first_push_of_a_photo_names_its_album', 'the_switch_and_its_row'),
  t('the-switch-does-nothing', PG, 'if (AlbumGeoFlags.On && PhotoRules', 'if (PhotoRules', 'the_switch_and_its_row'),
  t('the-gallery-is-silent', PH, 'else if (code == S11MediaRules.SaveGallery) Utils', 'else if (false) Utils', 'one_photo_the_gallery_speaks_and_a_window_does_not'),
];
const only = process.argv.slice(2);
const picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const box = mkdtempSync(join(tmpdir(), 'bub2-breaks-')), tmp = join(box, 'spixi');   // the C# tests read the Core beside the tree
process.on('exit', () => rmSync(box, { recursive: true, force: true }));
if (existsSync(join(tree, '..', 'Ixian-Core'))) symlinkSync(join(tree, '..', 'Ixian-Core'), join(box, 'Ixian-Core'));
for (const f of execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')) {
  if (!f || !existsSync(join(tree, f))) continue;
  mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f));
}
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28 });
const run = (pin) => {
  if (pin === 'csh') { const out = node('scripts/run-csh.mjs').stdout || ''; if (!/CSH pass=/.test(out)) throw new Error('no sum: ' + out.slice(-300)); return out.split('\n').filter((x) => /^\s*✗/.test(x)).map((x) => ({ tag: (/PhotoViewTests\.(\w+)/.exec(x) || ['', '?'])[1], text: x.trim() })); }
  for (const x of ['scripts/build-demo-bundle.mjs', 'scripts/build-shells.mjs']) { const b = node(x); if (b.status) throw new Error(x + ' failed: ' + (b.stderr || b.stdout).slice(-300)); }
  const r = node('scripts/run-pins.mjs', 'pins-bub2/' + pin), out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300));
  return out.split('\n').filter((x) => /^\s*✗/.test(x)).map((x) => ({ tag: (/\(([A-Z]\d+b?)\)/.exec(x) || ['', '?'])[1], text: x.trim() }));
};
for (const pin of new Set(picked.map((b) => b.pin))) { const red = run(pin); if (red.length) { console.log('CONTROL RED ' + JSON.stringify(red)); process.exit(1); } }
console.log('control: green');
let good = 0;
for (const b of picked) {
  const p = join(tmp, b.file), was = readFileSync(p, 'utf8'), n = was.split(b.find).length - 1; let why = '', red = [];
  if (b.find.global ? n < 1 : n !== 1) why = 'find stands ' + n + ' times';
  else {
    writeFileSync(p, was.replace(b.find, () => b.to));
    try { red = run(b.pin); if (red.map((x) => x.tag).join() !== b.red.join()) why = 'red rows: ' + red.map((x) => x.tag).join() + ' (planned: ' + b.red.join() + ')'; } catch (e) { why = e.message; }
    writeFileSync(p, was);
  }
  if (!why) good += 1;
  console.log((why ? 'BAD  ' : 'ok   ') + b.id + (why ? ' — ' + why : ' — red: ' + b.red.join()));
  for (const x of red) console.log('       ' + x.tag + ' ' + x.text.slice(x.text.lastIndexOf('— ')).slice(0, 300));
}
console.log('BREAKS: ' + good + '/' + picked.length + ' red for exactly their reason');
process.exitCode = good === picked.length ? 0 : 1;

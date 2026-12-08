/* walkauto · a fake adb for scripts/pins-walkauto/b-auto-run.mjs (by hand; never a phone). The walk calls it through the test hook
 * ADBWALK_ADB (a small launcher written by the twin). One process per adb call: the phone state lives in FAKEADB_STATE (JSON), every argv
 * is appended to FAKEADB_TRACE (one JSON array per line, plus marker rows: FOCUS, READ, SCROLL, TAP, UNKNOWN), the behaviour comes from
 * FAKEADB_SCENARIO (one of scenario-*.json here); FAKEADB_PHONE is the path prefix of the phone files (-shot.png, -log.txt, -ui.xml);
 * FAKEADB_MAP (optional) is the a52s.json whose home / chat probes the screenshots satisfy (default: the map of the tree).
 * The app: screen none | home | chat | hub | dev | bg | foreign, one pid, the stored Developer rows (scenario "prefs", absent = 1) and
 * Developer mode (scenario "devMode", default true; the logged value is S16PassRules.effectiveFlag: 0 only for a stored 0 with Developer
 * mode on), the DOTNET lines since the last logcat -c in the real line shape (`MM-DD HH:MM:SS.mmm  <pid>  <tid> I DOTNET  :
 * MM-DD HH:MM:SS.mmmm|info|1: <message>`; every date, pid and number invented). A cold start writes "Starting Spixi" and the ten start
 * [FLAGS] lines in SpixiFlags.init order (the eight of the card plus s20addrhelp and the warmidle line, which no auto shape may pass).
 * Lazy lines, once per process: the first chat open writes `[FLAGS] mediagate autoword=<v>`; the first Account tab writes
 * `[FLAGS] mediaword settings=<v> resend=<v>`; `[P1] flags memlean memcollect=<v> cachetrim=<v> invskipblock=<v>` is written by the first
 * HOME key OR by the first screen read of the process, whichever comes first (the read stands for the app's other path, the first
 * network tick that reads InvSkipBlock: the walk must not depend on the HOME key alone). On the phone the line can come even earlier
 * (its first read on another path); the fake's lazy paths are the stricter case for a card that waits for it.
 * Taps (exact map points): chatRow1 on Chats -> the chat; tabAccount on Chats -> the Account hub (the WebView frames-tab-account line,
 * the SettingsPage frames line); tabChats on the hub -> Chats. On the hub a tap inside the shown bounds of the "Developer" row -> the
 * Developer page; on the Developer page a tap inside the shown bounds of a Switch flips that row's STORED value (it acts at the next
 * start; scenario tapNoStore: the app stores nothing); any other tap does nothing (traced TAP miss). BACK: chat -> home, dev -> hub,
 * hub -> home, home -> bg. HOME (keyevent 3) -> bg; am start -n brings the screen back. Swipes on the hub / the Developer page move the
 * scroll offset by -(y2 - y1), clamped (the trace row SCROLL also holds x1 and x2). The screen read (the ONE command umask 077; rm -f of
 * the phone file; uiautomator dump to it; the old bare dump is an UNKNOWN command) renders: the hub = a SYNTHETIC read (the wrapper of the
 * real read, invented geometry, no account data; each row ONE leaf android.widget.Button whose text is the label of
 * src/components/settings-shell.js and, where the shell has one, " " + its sub-line, as on the phone: "How to use Spixi Chats, payments
 * and apps", "About Links and legal"; "Developer" alone; no Developer row when Developer mode is off), the Developer page = fixtures/ui-dev.xml (the real read of 2026-12-07 with the log text replaced) with
 * every bound re-computed from a document y at the current offset (offset 0 = the real read byte for byte: the rows it shows keep their
 * real bounds), anything else = fixtures/ui-empty.xml (the real empty read). Scenario keys (all optional):
 *   prefs {row: 0|1}, devMode false, model "<text>", startRunning false, emptyReads {hub: n, dev: n} (the first n reads of each visit
 *   of that page are the empty read), foreignAfterDump k (after the k-th dump a dialog of another app takes the focus), foreignNode k (the
 *   k-th dump holds one node of another package), tapNoStore true, devDropRows [names] (those rows are not on the Developer page),
 *   devNoSwitch [names] (the row's label is there, its Switch node is not),
 *   devLabel {name: "<label>"} (the row shows another label), devDupRow "<name>" (the row is on the page twice), devStart <offset> (clamped: -99999 = the page at its top),
 *   noStartAfterTap true (after a row tap the app does not start again: the proof restart has no pid),
 *   crashOnDev true (the process is replaced while the Developer page opens: a new pid, the page shows), noLine [shape keys] (the app never
 *   writes that line), zen "<text>" (the answer of settings get global zen_mode, default "1"), hubBare true (the hub row "How to use
 *   Spixi" without its sub-line), hubDupDev true (a second, unrelated leaf "Developer" in the hub header), hubDevTop <y> (the hub opens
 *   with the Developer row's top at screen y; the scroll range grows to allow it), noScroll "dev" | "hub" (swipes on that page do not
 *   move it), tapFailRow true (a Switch tap is delivered and stored, then its adb call fails: exit 1), sigintAt <n> (at the n-th row tap
 *   the fake sends SIGINT to the walk's process, as Ctrl+C would: a driver stop inside a card), offlineAfterTap true (after the first row
 *   tap every adb call fails with exit 1 "device offline"), killAfterTap true (at the first adb call after the first row tap the fake
 *   sends SIGKILL to the walk: no finally runs), killOnRestore true (the stay_on restore of the finally: SIGKILL to the walk), zenSeq
 *   ["1", "0", ...] (the answers of the zen_mode reads in order; the last one repeats), hubNoSpace true (the hub text "How to use
 *   SpixiChats, payments and apps"), hubBoxTop <y> (the top of the hub's page box, default 332), devShiftOnPull <px> (each state pull
 *   scrolls the Developer page by px, as a log box that grows can), foreignAfterShot k (a foreign window takes the focus right after the
 *   k-th auto screenshot), failShotPull k (the pull of the k-th auto screenshot leaves a partial file and fails), memleanAtStart true (the
 *   memlean line right after each cold start), hubDevText true (the hub's Developer row is a TextView, not a Button), otherWvHub true (a
 *   WebView BEFORE the hub's with a hub-marker text and a leaf TextView "Developer"), devTwoCard true (a second WebView with the card title
 *   on the Developer page), killAfterForeign true (with foreignBeforeRowTap: the adb call after the foreign focus answer kills the walk), killInRowTap true (the
 *   first row tap is stored, then the walk is killed while that adb call runs), foreignBeforeRowTap true (after the state pull a on the Developer page, the focus query
 *   that follows the next ui rm -f answers a foreign window: the focus check right before a row tap), resultsDirAtPull true (the pull of
 *   the state pull a also makes a FOLDER results.md, not empty, in the run folder: no results.md can be written there), killAtZen k (the
 *   k-th zen_mode read kills the walk: SIGKILL), zenFailAt k (the k-th zen_mode read fails: exit 1), otherWv true (a second WebView in the
 *   hub dump, as the occluded Chats page, with a larger scroller and a leaf "Developer" of its own). The hub's account card holds an invented nickname "Fakenick Zeta". A tap on the Developer page above the page box top (y < 332, behind the
 *   header) is a miss, as on the phone.
 * A command it does not know: exit 1, traced ["UNKNOWN", cmd]. */
import { readFileSync, writeFileSync, appendFileSync, existsSync, copyFileSync, unlinkSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { ROWS, PKG, COMP, NAV, lineOf, PHONE_UI, DUMP, SHOT_AUTO, SHOT_OLD } from './contract.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const S = JSON.parse(readFileSync(process.env.FAKEADB_SCENARIO, 'utf8'));
const stF = process.env.FAKEADB_STATE;
const PH = process.env.FAKEADB_PHONE;
const F = { shot: PH + '-shot.png', log: PH + '-log.txt', ui: PH + '-ui.xml' };
const PHONE = { '/data/local/tmp/adbwalk-shot.png': F.shot, '/data/local/tmp/adbwalk-log.txt': F.log, [PHONE_UI]: F.ui };
const trace = (x) => appendFileSync(process.env.FAKEADB_TRACE, JSON.stringify(x) + '\n');
const st = existsSync(stF) ? JSON.parse(readFileSync(stF, 'utf8')) : {
  pid: S.startRunning === false ? null : 4301, nextPid: 4302, screen: S.startRunning === false ? 'none' : 'home', prev: 'home', lines: [], t: 0,
  prefs: Object.fromEntries(ROWS.map(([n]) => [n, S.prefs && n in S.prefs ? S.prefs[n] : 1])), once: {}, scroll: { hub: 0, dev: 0 }, visit: 0, dumps: 0,
};
let a = process.argv.slice(2);
trace(a);
if (a[0] === '-s') a = a.slice(2);
const save = () => writeFileSync(stF, JSON.stringify(st));
const out = (t, code = 0) => { save(); process.stdout.write(t); process.exit(code); };
const unknown = (c) => { trace(['UNKNOWN', c]); out('fake: unknown command\n', 1); };

/* ── the log ── */
const stamp = () => { st.t++; const s = String(10 + Math.floor(st.t / 60)).padStart(2, '0') + ':' + String(st.t % 60).padStart(2, '0'); return { a: '12-01 10:' + s + '.400', b: '12-01 10:' + s + '.4000' }; };
const log = (body) => { if (st.pid == null) return; const t = stamp(); st.lines.push({ pid: st.pid, line: t.a + '  ' + st.pid + '  ' + (st.pid + 19) + ' I DOTNET  : ' + t.b + '|info|1: ' + body }); };
const wv = (body, shell, ln) => log('[WEBVIEW] WARNING [P1] ' + body + ' (file:///android_asset/html/' + shell + '.html:' + ln + ')');
const devMode = S.devMode !== false;
const eff = (name) => (devMode && st.prefs[name] === 0 ? 0 : 1);
const vals = () => { const v = {}; for (const [n, , , f] of ROWS) v[f] = eff(n); return v; };
const say = (key) => { if (!(S.noLine || []).includes(key)) log(lineOf(key, vals())); };
const boot = () => {
  st.pid = st.nextPid++; st.screen = 'home'; st.once = {};
  log('Starting Spixi 0.9.30-fake (dev)');
  for (const k of ['start16', 's17bridge', 's17moments', 's20filesize', 's20g', 'v1ixihelp', 'v1hints']) say(k);
  log('[FLAGS] s20addrhelp=1');
  say('safety');
  log('[FLAGS] warmidle=1 sparerearm=1 sparekeep=1 noemptydetail=1');
  wv('shell boot home load=812', 'home', 83);
  // Scenario memleanAtStart: the memlean line comes right after the cold start (before any HOME key), once per process.
  if (S.memleanAtStart) { st.once.memlean = 1; say('memlean'); }
};
const front = () => ['home', 'chat', 'hub', 'dev'].includes(st.screen);
const toFront = () => { if (st.pid == null) boot(); else if (st.screen === 'bg' || st.screen === 'none') st.screen = st.prev || 'home'; else if (st.screen === 'foreign') st.screen = st.prev && st.prev !== 'bg' ? st.prev : 'home'; };
const enter = (page) => {
  st.screen = page; st.visit = 0; st.scroll[page] = 0;
  if (page === 'dev' && S.devStart) { const L = devModel().lay; st.scroll.dev = Math.min(L.max, Math.max(L.min, S.devStart)); }
  if (page === 'hub' && S.hubDevTop != null) { const L = hubLayout(); st.scroll.hub = Math.min(L.max, Math.max(L.min, L.start)); }
};

/* ── the screen reads ── */
const nodeRe = /<node [^>]*?\/?>|<\/node>/g;
const attr = (n, k) => { const m = new RegExp(' ' + k + '="([^"]*)"').exec(n); return m ? m[1] : ''; };
const B = (n) => { const m = /bounds="\[(-?[0-9]+),(-?[0-9]+)\]\[(-?[0-9]+),(-?[0-9]+)\]"/.exec(n); return m ? m.slice(1).map(Number) : null; };
const xmlEsc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unEsc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#10;/g, '\n').replace(/&amp;/g, '&');
const WV_TOP = 88, WV_BOT = 2358, DEV_BOX_TOP = 332;
// Parse a read into tokens: { raw, open, close, depth, parent, b, doc } (raw keeps every byte between tokens in `gap`).
function parse(xml) {
  const toks = []; let last = 0, m; const stack = [];
  nodeRe.lastIndex = 0;
  while ((m = nodeRe.exec(xml))) {
    const gap = xml.slice(last, m.index); last = m.index + m[0].length;
    if (m[0] === '</node>') { stack.pop(); toks.push({ gap, raw: m[0], close: true }); continue; }
    const t = { gap, raw: m[0], depth: stack.length, parent: stack.length ? stack[stack.length - 1] : -1, b: B(m[0]), cls: attr(m[0], 'class'), i: toks.length };
    toks.push(t);
    if (!m[0].endsWith('/>')) stack.push(t.i);
  }
  return { toks, tail: xml.slice(last) };
}
const kids = (toks, i) => toks.filter((t) => !t.close && t.parent === i);
const under = (toks, i) => { const o = []; const walk = (k) => { for (const c of kids(toks, k)) { o.push(c); walk(c.i); } }; walk(i); return o; };
// The document y of every node under the page box: shown bounds keep their real side; a hidden side is stacked from its siblings.
function layoutDev(P) {
  const { toks } = P;
  const box = toks.find((t) => !t.close && attr(t.raw, 'scrollable') === 'true' && t.cls === 'android.view.View');
  const label2 = (t) => kids(toks, t.i).some((k) => k.cls === 'android.widget.TextView' && unEsc(attr(k.raw, 'text')).length > 40);
  const H = (t) => {
    if (t.cls === 'android.widget.RadioGroup') return 400;
    if (t.cls === 'android.widget.Button') return t.b[0] > 100 ? 120 : 141;
    if (t.cls === 'android.widget.TextView') return attr(t.raw, 'scrollable') === 'true' ? 640 : 70;
    return label2(t) ? 161 : 115;
  };
  const C = kids(toks, box.i);
  for (const c of C) {
    const [, y1, , y2] = c.b;
    if (y1 > WV_TOP && y2 < WV_BOT) c.doc = [y1, y2];
    else if (y1 > WV_TOP && y1 < WV_BOT) c.doc = [y1, y1 + H(c)];
    else if (y1 === WV_TOP && y2 > WV_TOP) c.doc = [y2 - H(c), y2];
  }
  for (let k = C.length - 1; k >= 0; k--) if (!C[k].doc && C[k].b[1] === WV_TOP) { const nx = C[k + 1].doc[0]; C[k].doc = [nx - H(C[k]), nx]; }
  for (let k = 0; k < C.length; k++) if (!C[k].doc) {
    const p = C[k - 1];
    const sameLine = p && p.cls === C[k].cls && p.b[1] === WV_BOT && C[k].b[0] > p.b[2];
    C[k].doc = sameLine ? [p.doc[0], p.doc[1]] : [p.doc[1] + 20, p.doc[1] + 20 + H(C[k])];
  }
  for (const c of C) {
    let slot = 0;
    for (const n of under(toks, c.i)) {
      const [, y1, , y2] = n.b;
      const h = n.cls === 'android.widget.Switch' ? 84 : n.cls === 'android.widget.RadioButton' ? 100 : (c.doc[1] - c.doc[0] - 49);
      if (y1 > WV_TOP && y2 < WV_BOT) n.doc = [y1, y2];
      else if (y1 === WV_TOP && y2 > WV_TOP) n.doc = [y2 - h, y2];
      else if (c.cls === 'android.widget.RadioGroup') { n.doc = [c.doc[0] + 100 * slot, c.doc[0] + 100 * (slot + 1)]; slot++; }
      else if (n.cls === 'android.widget.Switch') { const m = Math.round((c.doc[0] + c.doc[1]) / 2); n.doc = [m - 42, m + 42]; }
      else n.doc = [c.doc[0] + 23, c.doc[1] - 26];
    }
  }
  return { box, min: Math.min(...C.map((c) => c.doc[0])) - box.b[1] - 30, max: Math.max(...C.map((c) => c.doc[1])) + 30 - box.b[3] };
}
const clip = (y) => Math.min(WV_BOT, Math.max(WV_TOP, y));
// Render a parsed read at offset s: every node with a document y gets its shown bounds (then `edit` may drop or change the node); the
// others keep their bytes.
function render(P, s, edit = (t, raw) => raw) {
  let o = '';
  for (const t of P.toks) {
    let raw = t.raw;
    if (t.doc) raw = raw.replace(/bounds="\[[^"]*\]"/, 'bounds="[' + t.b[0] + ',' + clip(t.doc[0] - s) + '][' + t.b[2] + ',' + clip(t.doc[1] - s) + ']"');
    o += t.gap + (t.close ? raw : edit(t, raw));
  }
  return o + P.tail;
}
const devXml = () => readFileSync(join(here, 'ui-dev.xml'), 'utf8');
const emptyXml = () => readFileSync(join(here, 'ui-empty.xml'), 'utf8');
let DEV = null;
const devModel = () => { if (!DEV) { DEV = parse(devXml()); DEV.lay = layoutDev(DEV); } return DEV; };
// The hub: the wrapper of the empty read, a header, the page box [0,332][1080,2180], the rows (invented geometry, 150 px each).
const N = (o) => '<node index="' + (o.index ?? 0) + '" text="' + xmlEsc(o.text || '') + '" resource-id="' + (o.rid || '') + '" class="' + o.cls + '" package="' + (o.pkg || PKG) + '" content-desc="' + xmlEsc(o.desc || '')
  + '" checkable="false" checked="false" clickable="' + !!o.click + '" enabled="true" focusable="' + !!o.click + '" focused="false" scrollable="' + !!o.scroll + '" long-clickable="false" password="false" selected="false" bounds="[' + o.b.join(',').replace(/^(-?\d+),(-?\d+),/, '$1,$2][') + ']"' + (o.kids ? '>' + o.kids + '</node>' : ' />');
// [label, kind, sub-line] (settings-shell.js: the sub-lines of Privacy, How to use Spixi and About).
const HUB_ROWS = () => [['Chat appearance'], ['Notifications'], ['Security & privacy', 'title'], ['App lock'], ['Confirm payments'], ['Change Spixi password'], ['Security level'],
  ['Privacy', 'row', 'Read receipts, typing, online status and media'], ['Declined requests'], ['Backup'], ['App', 'title'], [NAV.Hub, S.hubNoSpace ? 'nospace' : 'row', S.hubBare ? '' : 'Chats, payments and apps'],
  ['About', 'row', 'Links and legal'], ['Downloads'], ['Contributors'], ...(devMode ? [[NAV.Entry]] : []), ['Version', 'version']];
const HUB_BOX = [0, S.hubBoxTop == null ? 332 : S.hubBoxTop, 1080, 2180];
function hubLayout() {
  let y = 352; const rows = [{ kind: 'card', doc: [y, y + 300] }]; y += 300;
  for (const [label, kind, sub] of HUB_ROWS()) { const h = kind === 'title' ? 70 : 150; rows.push({ label, sub: sub || '', kind: kind || 'row', doc: [y, y + h] }); y += h; }
  const dev = rows.find((r) => r.label === NAV.Entry);
  const start = S.hubDevTop != null && dev ? dev.doc[0] - S.hubDevTop : null;
  return { rows, min: 0, max: Math.max(y + 40 - HUB_BOX[3], start == null ? 0 : start), start };
}
function hubXml(s) {
  const L = hubLayout();
  const sb = (d) => [clip(d[0] - s), clip(d[1] - s)];
  const inner = L.rows.map((r, k) => {
    const [t, b] = sb(r.doc);
    // The account card: an invented nickname and address line (account data the walk must never write anywhere).
    if (r.kind === 'card') { const [nt, nb] = sb([r.doc[0] + 60, r.doc[0] + 130]); return N({ index: k, cls: 'android.view.View', b: [45, t, 1035, b], kids: N({ index: 0, cls: 'android.widget.TextView', text: 'Fakenick Zeta', b: [96, nt, 1016, nb] }) }); }
    if (r.kind === 'title') return N({ index: k, cls: 'android.widget.TextView', text: r.label, b: [45, t, 1035, b] });
    // A row: ONE leaf Button, its text = the label, " " + the sub-line where there is one (the version row: its value).
    const text = r.kind === 'version' ? r.label + ' 0.9.30-fake' : r.label + (r.sub ? (r.kind === 'nospace' ? '' : ' ') + r.sub : '');
    // hubDevText: the Developer row is a TextView (not a clickable Button): not the entry.
    if (S.hubDevText && r.label === NAV.Entry) return N({ index: k, cls: 'android.widget.TextView', text, b: [45, t, 1035, b] });
    return N({ index: k, cls: 'android.widget.Button', text, click: true, b: [45, t, 1035, b] });
  }).join('');
  const dup = S.hubDupDev ? N({ index: 1, cls: 'android.widget.Button', text: NAV.Entry, click: true, b: [165, 290, 1060, 330] }) : '';
  const header = N({ index: 0, cls: 'android.view.View', b: [0, 88, 1080, 335], kids: N({ index: 0, cls: 'android.widget.TextView', text: 'Account', b: [165, 223, 1060, 287] }) + dup });
  const box = N({ index: 1, cls: 'android.view.View', scroll: true, b: HUB_BOX, kids: inner });
  const tabs = N({ index: 2, cls: 'android.view.View', b: [0, 2180, 1080, 2358], kids: ['Chats', 'Apps', 'Wallet', 'Account'].map((d, k) => N({ index: k, cls: 'android.widget.Button', desc: d, click: true, b: [k * 270, 2180, k * 270 + 270, 2358] })).join('') });
  const root = N({ index: 0, cls: 'android.view.View', rid: 'settings-root', b: [0, 88, 1080, 2358], kids: header + box + tabs });
  // The wrapper: the empty read with its (empty) WebView node opened around the page.
  // otherWv: a second WebView (the occluded Chats page) with a larger scroller and a leaf "Developer" of its own, after the hub's WebView.
  const other = S.otherWv ? N({ index: 1, cls: 'android.webkit.WebView', b: [0, 88, 1080, 2358], kids: N({ index: 0, cls: 'android.view.View', scroll: true, b: [0, 88, 1080, 2358],
    kids: N({ index: 0, cls: 'android.widget.Button', text: NAV.Entry, click: true, b: [45, 1500, 1035, 1650] }) }) }) : '';
  // otherWvHub: a WebView BEFORE the hub's, with a hub-marker text of its own and a leaf TextView "Developer".
  const first = S.otherWvHub ? N({ index: 1, cls: 'android.webkit.WebView', b: [0, 88, 1080, 2358], kids: N({ index: 0, cls: 'android.view.View', scroll: true, b: [0, 88, 1080, 2358],
    kids: N({ index: 0, cls: 'android.widget.TextView', text: NAV.Hub + ' Chats, payments and apps', b: [45, 600, 1035, 750] }) + N({ index: 1, cls: 'android.widget.TextView', text: NAV.Entry, b: [45, 1500, 1035, 1650] }) }) }) : '';
  return emptyXml().replace(/<node NAF="true" index="0" text="" resource-id="" class="android\.webkit\.WebView"([^>]*) \/>/, (m, rest) => first + '<node index="0" text="" resource-id="" class="android.webkit.WebView"' + rest.replace('clickable="true"', 'clickable="false"') + '>' + root + '</node>' + other);
}
// The shown bounds of the hub's Developer text / of each Switch of the Developer page at the current offset.
function hubDevBounds() { if (!devMode) return null; const s = st.scroll.hub; const r = hubLayout().rows.find((x) => x.label === NAV.Entry); return [45, clip(r.doc[0] - s), 1035, clip(r.doc[1] - s)]; }
function devSwitches() {
  const D = devModel(); const s = st.scroll.dev;
  const drop = new Set([...(S.devDropRows || []), ...(S.devNoSwitch || [])].map((n) => ROWS.find((r) => r[0] === n)[1]));
  return D.toks.filter((t) => t.cls === 'android.widget.Switch' && !drop.has(unEsc(attr(t.raw, 'content-desc'))))
    .map((t) => ({ desc: unEsc(attr(t.raw, 'content-desc')), b: [t.b[0], clip(t.doc[0] - s), t.b[2], clip(t.doc[1] - s)] }));
}
// The Developer page read: drops, other labels and a second copy per scenario (each changes only that row's label / Switch node).
// devTwoCard: a second WebView with the card title, at the end of the Developer page read.
const devExtra = (xml) => (S.devTwoCard ? xml.replace('</hierarchy>', N({ index: 9, cls: 'android.webkit.WebView', b: [0, 88, 1080, 2358], kids: N({ index: 0, cls: 'android.widget.TextView', text: NAV.Card, b: [45, 400, 1035, 480] }) }) + '</hierarchy>') : xml);
function devRead() {
  const D = devModel();
  const rowOf = (t) => { const d = unEsc(attr(t.raw, 'content-desc')) || unEsc(attr(t.raw, 'text')); const r = ROWS.find((x) => x[1] === d); return r ? r[0] : null; };
  return render(D, st.scroll.dev, (t, raw) => {
    const name = rowOf(t);
    if (!name) return raw;
    if ((S.devDropRows || []).includes(name)) return '';
    if ((S.devNoSwitch || []).includes(name) && t.cls === 'android.widget.Switch') return '';
    if (S.devLabel && S.devLabel[name]) return raw.split(xmlEsc(ROWS.find((r) => r[0] === name)[1])).join(xmlEsc(S.devLabel[name]));
    if (S.devDupRow === name && t.cls === 'android.widget.Switch') return raw + raw.replace(' index="1" ', ' index="2" ');
    return raw;
  });
}

/* ── the screenshot: a valid 1080 x 2400 RGB PNG, gray, with the probe points of the map's first set painted for home / chat ── */
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
function png(kind) {
  const cache = PH + '-png-' + kind + '.png';
  if (existsSync(cache)) return readFileSync(cache);
  const W = 1080, H = 2400, row = 1 + W * 3, raw = Buffer.alloc(row * H, 0x80);
  for (let y = 0; y < H; y++) raw[y * row] = 0;
  const map = JSON.parse(readFileSync(process.env.FAKEADB_MAP || join(here, '..', '..', 'device', 'a52s.json'), 'utf8'));
  const scr = map.screens[kind];
  const probes = scr ? (scr.sets ? scr.sets[0].probes : scr.probes) : [];
  for (const p of probes) {
    const v = [1, 3, 5].map((k) => parseInt(p.rgb.slice(k, k + 2), 16));
    for (let y = p.y - 2; y <= p.y + 2; y++) for (let x = p.x - 2; x <= p.x + 2; x++) for (let k = 0; k < 3; k++) raw[y * row + 1 + x * 3 + k] = v[k];
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  const b = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
  writeFileSync(cache, b);
  return b;
}

/* ── the commands ── */
if (a[0] === 'start-server') out('');
if (a[0] === 'devices') out('List of devices attached\nFAKESERIAL0001\tdevice\n\n');
// Scenario killAfterForeign: the first adb call after the foreign focus answer of foreignBeforeRowTap kills the walk.
if (st.killNext) { st.killNext = false; save(); trace(['SIGKILL', process.ppid]); try { process.kill(process.ppid, 'SIGKILL'); } catch { /* none */ } process.exit(1); }
// Scenario killAfterTap: the first adb call after the first row tap kills the walk (SIGKILL: no finally, no catch).
if (S.killAfterTap && st.rowTaps > 0 && !st.killed) { st.killed = true; save(); trace(['SIGKILL', process.ppid]); try { process.kill(process.ppid, 'SIGKILL'); } catch { /* none */ } process.exit(1); }
// Scenario offlineAfterTap: after the first row tap every later adb call fails as a lost link does.
if (st.offline) { save(); process.stderr.write('error: device offline\n'); process.exit(1); }
if (a[0] === 'pull') {
  const src = PHONE[a[1]];
  if (S.resultsDirAtPull && src === F.log && /-a\.txt$/.test(a[2]) && !st.resultsDir) { st.resultsDir = true; const d = join(dirname(a[2]), 'results.md'); try { unlinkSync(d); } catch { /* none */ } mkdirSync(d, { recursive: true }); writeFileSync(join(d, 'x'), 'x'); }
  // Scenario failShotPull: the pull of the k-th auto screenshot (shot-auto-<id>.png) leaves a partial local file and fails.
  if (src === F.shot && /[\\/]shot-auto-[a-z][a-z0-9-]*\.png$/.test(a[2])) {
    st.autoShotPulls = (st.autoShotPulls || 0) + 1;
    if (S.failShotPull === st.autoShotPulls) { save(); writeFileSync(a[2], Buffer.from([137, 80, 78, 71])); process.stderr.write('adb: error: closed\n'); process.exit(1); }
  }
  if (a.length === 3 && src && existsSync(src)) { copyFileSync(src, a[2]); out('1 file pulled'); }
  out('adb: error: failed to stat remote object\n', 1);
}
if (a[0] !== 'shell' || a.length !== 2) unknown(a.join(' '));
let c = a[1];
let pre = '';
const STAMP = 'date +%m-%dT%H:%M:%S.%N';
if (c === STAMP) out('12-01T10:00:00.123456789\n');
if (c.startsWith(STAMP + '; ')) { pre = '12-01T10:00:00.123456789\n'; c = c.slice(STAMP.length + 2); }
const done = (t = '', code = 0) => out(pre + t, code);

if (c === 'pidof ' + PKG) done(st.pid ? st.pid + '\n' : '', st.pid ? 0 : 1);
if (c === 'logcat -c') { st.lines = []; done(''); }
let m = /^logcat -d -v threadtime -s DOTNET:I \| grep -c((?: -e [A-Za-z0-9._=-]+)+)$/.exec(c);
if (m) { const pats = m[1].split(' -e ').filter(Boolean).map((p) => new RegExp(p.trim())); done(st.lines.filter((l) => pats.some((p) => p.test(l.line))).length + '\n'); }
m = /^logcat -d --pid=([0-9]+) -v threadtime -s DOTNET:I \| grep -E '([^']*)' > \/data\/local\/tmp\/adbwalk-log\.txt$/.exec(c);
if (m) {
  // The phone's grep -E with the command's own pattern on the lines of that pid.
  if (S.foreignBeforeRowTap && st.screen === 'dev' && !st.armDone) st.armPull = true;
  if (S.devShiftOnPull && st.screen === 'dev') { const L = devModel().lay; st.scroll.dev = Math.min(L.max, Math.max(L.min, st.scroll.dev + S.devShiftOnPull)); trace(['SHIFT', 'dev', st.scroll.dev]); }
  const re = new RegExp(m[2]); const p = Number(m[1]);
  const mine = st.lines.filter((l) => l.pid === p && re.test(l.line)).map((l) => l.line + '\n').join('');
  writeFileSync(F.log, mine); done('', mine ? 0 : 1);
}
if (c === 'rm -f ' + PHONE_UI && st.armPull && st.screen === 'dev') { st.armPull = false; st.armFocus = true; }
for (const [ph, local] of Object.entries(PHONE)) if (c === 'rm -f ' + ph) { try { unlinkSync(local); } catch { /* none */ } done(''); }
if (c === 'rm -f /data/local/tmp/adbwalk-raw.txt' || c === 'rm -f /data/local/tmp/adbwalk-cand.txt') done('');
if (c === 'am force-stop ' + PKG) { st.pid = null; st.screen = 'none'; done(''); }
if (c === 'am start -W -n ' + COMP || c === 'am start -n ' + COMP) {
  const cold = st.pid == null;
  if (!(cold && S.noStartAfterTap && st.tapped)) toFront();
  done('Starting: Intent { cmp=' + COMP + ' }\n' + (c.includes(' -W ') ? 'Status: ok\nLaunchState: ' + (cold ? 'COLD' : 'WARM') + '\nActivity: ' + COMP + '\nTotalTime: 900\nWaitTime: 910\nComplete\n' : ''));
}
if (c === 'input keyevent 3') { if (front()) st.prev = st.screen; st.screen = 'bg'; if (st.pid && !st.once.memlean) { st.once.memlean = 1; say('memlean'); } done(''); }
if (c === 'input keyevent 4') {
  if (st.screen === 'chat') st.screen = 'home'; else if (st.screen === 'dev') st.screen = 'hub'; else if (st.screen === 'hub') st.screen = 'home'; else if (st.screen === 'home') { st.prev = 'home'; st.screen = 'bg'; }
  done('');
}
m = /^input swipe ([0-9]{1,5}) ([0-9]{1,5}) ([0-9]{1,5}) ([0-9]{1,5}) ([0-9]{1,5})$/.exec(c);
if (m) {
  if (st.screen === 'hub' || st.screen === 'dev') {
    const L = st.screen === 'hub' ? hubLayout() : devModel().lay;
    if (S.noScroll !== st.screen) st.scroll[st.screen] = Math.min(L.max, Math.max(L.min, st.scroll[st.screen] - (Number(m[4]) - Number(m[2]))));
    trace(['SCROLL', st.screen, st.scroll[st.screen], Number(m[1]), Number(m[3])]);
  }
  done('');
}
m = /^input tap ([0-9]{1,5}) ([0-9]{1,5})$/.exec(c);
if (m) {
  const x = Number(m[1]), y = Number(m[2]);
  const inB = (b) => !!b && b[3] > b[1] && b[2] > b[0] && x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];
  const at = st.screen;
  let hit = 'miss';
  if (at === 'home' && x === 540 && y === 654) {
    st.screen = 'chat'; hit = 'chatRow1';
    log('[P1] chat read rows=20 passes=1 ms=40');
    if (!st.once.autoword) { st.once.autoword = 1; say('autoword'); }
  } else if (at === 'home' && x === 928 && y === 2268) {
    enter('hub'); hit = 'tabAccount';
    wv('shell frames-tab-account n=14 drop=0 max=17', 'home', 104);
    log('[P1] frames open-settingspage n=12 drop=0 max=16');
    if (!st.once.mediaword) { st.once.mediaword = 1; say('mediaword'); }
  } else if (at === 'hub' && x === 151 && y === 2268) {
    st.screen = 'home'; hit = 'tabChats';
    log('[P1] close settingspage done ms=30'); wv('shell frames-tab-chats n=9 drop=0 max=16', 'home', 104);
  } else if (at === 'hub' && inB(hubDevBounds())) {
    hit = 'developer';
    if (S.crashOnDev) { st.pid = st.nextPid++; st.once = {}; log('Starting Spixi 0.9.30-fake (dev)'); }
    enter('dev');
  } else if (at === 'dev' && y < DEV_BOX_TOP) {
    hit = 'miss-above-box';   // behind the page header: on the phone the header takes this tap, not the row
  } else if (at === 'dev') {
    const sw = devSwitches().find((w) => inB(w.b));
    if (sw) {
      const r = ROWS.find((x) => x[1] === sw.desc);
      hit = 'switch:' + (r ? r[0] : 'other');
      if (r && !S.tapNoStore) st.prefs[r[0]] = st.prefs[r[0]] === 0 ? 1 : 0;
      if (r) st.tapped = true;
      trace(['TAP', at, hit, sw.b]);
      st.rowTaps = (st.rowTaps || 0) + 1;
      if (S.sigintAt === st.rowTaps) { trace(['SIGINT', process.ppid]); save(); try { process.kill(process.ppid, 'SIGINT'); } catch { /* none */ } }
      if (S.tapFailRow) { save(); process.stderr.write('error: closed\n'); process.exit(1); }
      if (S.killInRowTap) { save(); trace(['SIGKILL', process.ppid]); try { process.kill(process.ppid, 'SIGKILL'); } catch { /* none */ } process.exit(1); }
      if (S.offlineAfterTap) { st.offline = true; }
      done('');
    }
  }
  trace(['TAP', at, hit]);
  done('');
}
if (c === DUMP) {
  st.dumps++;
  // The first screen read of a process stands for the app's other path of the memlean line (the first network tick).
  if (st.pid && !st.once.memlean) { st.once.memlean = 1; say('memlean'); }
  let xml;
  if (st.screen === 'hub' || st.screen === 'dev') {
    st.visit++;
    const n = (S.emptyReads && S.emptyReads[st.screen]) || 0;
    xml = st.visit <= n ? emptyXml() : st.screen === 'hub' ? hubXml(st.scroll.hub) : devExtra(devRead());
    trace(['READ', st.screen, st.visit <= n ? 'empty' : 'full', st.scroll[st.screen]]);
  } else { xml = emptyXml(); trace(['READ', st.screen, 'other', 0]); }
  if (S.foreignNode === st.dumps) xml = xml.replace('</hierarchy>', '').replace(/<\/node>$/, N({ cls: 'android.widget.FrameLayout', pkg: 'com.android.systemui', b: [0, 0, 1080, 400] }) + '</node></hierarchy>');
  writeFileSync(F.ui, xml);
  if (S.foreignAfterDump === st.dumps) { st.prev = st.screen; st.screen = 'foreign'; }
  done('UI hierchary dumped to: ' + PHONE_UI + '\n');
}
if (c === SHOT_OLD || c === SHOT_AUTO) {
  writeFileSync(F.shot, png(st.screen === 'home' || st.screen === 'chat' ? st.screen : 'none'));
  // Scenario foreignAfterShot: a window of another app takes the focus right after the k-th auto screenshot.
  if (c === SHOT_AUTO) { st.autoShots = (st.autoShots || 0) + 1; if (S.foreignAfterShot === st.autoShots) { st.prev = st.screen; st.screen = 'foreign'; } }
  done('');
}
if (c === 'dumpsys window | grep -e mCurrentFocus=' && st.armFocus) { st.armFocus = false; st.armDone = true; st.prev = st.screen; st.screen = 'foreign'; if (S.killAfterForeign) st.killNext = true; }
if (c === 'dumpsys window | grep -e mCurrentFocus=') {
  trace(['FOCUS', front() ? 'ours' : st.screen === 'foreign' ? 'foreign' : 'launcher']);
  if (front()) done('  mCurrentFocus=Window{8db8463 u0 ' + COMP + '}\n');
  if (st.screen === 'foreign') done('  mCurrentFocus=Window{1a2b3c u0 android/com.android.internal.app.ChooserActivity}\n');
  done('  mCurrentFocus=Window{1a2b3d u0 com.android.launcher3/com.android.launcher3.uioverrides.QuickstepLauncher}\n');
}
if (c === 'getprop ro.product.model') done((S.model || 'SM-A528B') + '\n');
if (c === 'getprop ro.build.version.release') done('14\n');
if (c === 'getprop ro.build.version.sdk') done('34\n');
if (c === 'dumpsys battery') done('Current Battery Service state:\n  level: 90\n');
if (c === 'pm path ' + PKG) done('package:/data/app/x/base.apk\n');
if (c === 'cmd package resolve-activity --brief -c android.intent.category.LAUNCHER ' + PKG) done('priority=0 preferredOrder=0\n' + COMP + '\n');
if (c === 'dumpsys package ' + PKG + ' | grep -e versionName= -e versionCode= -e lastUpdateTime=') done('    versionCode=1 minSdk=21\n    versionName=0.0.0-fake\n    lastUpdateTime=2026-12-01 09:00:00\n');
if (c === 'wm size') done('Physical size: 1080x2400\n');
if (c === 'wm density') done('Physical density: 420\n');
if (c === 'dumpsys display | grep -i -e framerate') done('renderFrameRate 120.0\n');
if (c === 'settings get global stay_on_while_plugged_in') done('0\n');
if (c === 'settings get global zen_mode') {
  st.zenReads = (st.zenReads || 0) + 1;
  if (S.killAtZen === st.zenReads) { save(); trace(['SIGKILL', process.ppid]); try { process.kill(process.ppid, 'SIGKILL'); } catch { /* none */ } process.exit(1); }
  if (S.zenFailAt === st.zenReads) { save(); trace(['ZEN', st.zenReads, 'fail']); process.stderr.write('error: closed\n'); process.exit(1); }
  const z = S.zenSeq ? S.zenSeq[Math.min(st.zenReads, S.zenSeq.length) - 1] : (S.zen == null ? '1' : S.zen);
  trace(['ZEN', st.zenReads, z]);
  done(z + '\n');
}
if (c === 'dumpsys power | grep -e mWakefulness=') done('  mWakefulness=Awake\n');
if (c === 'dumpsys window | grep -e mDreamingLockscreen= -e isKeyguardShowing= -e mShowingLockscreen= -e mKeyguardShowing= -e mCurrentFocus=') done('mDreamingLockscreen=false\n');
if (c === 'dumpsys activity activities | grep -e mKeyguardShowing=') done('mKeyguardShowing=false\n');
if (S.killOnRestore && /^settings put global stay_on_while_plugged_in /.test(c)) { save(); trace(['SIGKILL', process.ppid]); try { process.kill(process.ppid, 'SIGKILL'); } catch { /* none */ } process.exit(1); }
if (/^(logcat -G 16M|svc power stayon usb|input keyevent KEYCODE_WAKEUP|wm dismiss-keyguard|settings put global stay_on_while_plugged_in [0-9]{1,2})$/.test(c)) done('');
unknown(a[1]);

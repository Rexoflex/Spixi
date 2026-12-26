/* build-shells.mjs — production shell build (DECISIONS #176, spec docs/build-pipeline-spec.md).
 * Inlines the redesigned demo shells into SELF-CONTAINED HTML and writes them
 * into Spixi/Resources/Raw/html, where MAUI packages Raw/** automatically.
 *
 * Stage 4a (now): demo-backed shells with MOCK data, written to the LEGACY
 * filename each C# page already loads → renders in the real app on Windows with
 * ZERO C# change, fully git-reversible. Stage 4b later swaps native.js + setRoute
 * + the §5 C# repoint.
 *
 * RUN LOCALLY (the sandbox mount corrupts node file round-trips — #175):
 *   node scripts/build-shells.mjs            # default: chat + home (Round-1 targets)
 *   node scripts/build-shells.mjs all        # every mapped shell
 *   node scripts/build-shells.mjs apps settings
 *
 * Prereq: bundles are current — run build-demo-bundle.mjs + build-strings-iife.mjs first.
 * This is ENFORCED: a preflight (below) fails the build when a shell references a
 * window.Spixi symbol the bundle it is about to inline does not export.
 */
import { readFileSync, writeFileSync as _rawWriteFileSync, mkdirSync, cpSync as _rawCpSync, existsSync, statSync, readdirSync } from 'node:fs';

/* ★★ Session H review (auditor C, MAJOR-1 + MINOR-4). Two holes in one wrapper:
 *
 * 1. `--check` (MAJOR-1): the suite verified src/ structurally and the SHIPPED shells
 *    only at enumerated values — a tree where somebody forgot to run build-shells (the
 *    #285/#287/#288 class, hit three times) passed BASELINE OK with the feature absent
 *    from the artifacts the app loads. `--check` builds every DEFAULT shell in memory,
 *    writes NOTHING, and exits 1 naming each artifact that differs from a fresh build.
 *    smoke-test.mjs runs it the way it already runs i18n-overflow-audit.
 *    ⚠ The flag is FILTERED OUT of the key args below — auditor C's first prototype
 *    fell through to the key parser, compared zero shells and printed success over an
 *    empty set. A gate that passes on nothing is the defect class this file guards.
 *
 * 2. NUL / lone-surrogate / short-write (MINOR-4): build-demo-bundle has carried this
 *    gate since #255; the 18 shell writes had none, and #255/#262 both record NUL debris
 *    reaching Raw/html. Every write is now checked in memory AND read back.
 */
const CHECK = process.argv.includes('--check');
const checkDiffs = [];
/* ★ P-09 (perflean, docs/contract-perflean.md § 3.2): the writer below keeps every body it is handed, for the carrier
 * gate and the line invariant after the shell loop, and a NORMAL build HOLDS the writes of the GENERATED artifacts (the shells'
 * html, the three external scripts, the three external stylesheets, the flag-font js) until both have passed — a build that folds
 * a carrier writes none of them. Not held and not gated: the `images/` folder, a verbatim copy (cpSync) made BEFORE the gates
 * run, and the creation of the output folders. (--check writes nothing anyway.) */
const gateBodies = new Map();   // absolute output path → the exact body handed to writeFileSync
let holdWrites = !CHECK;
const heldWrites = [];
let gateState = null;           // null = the P-09 gates did not run · false = they failed (die() printed why) · string = their summary
process.on('exit', () => {      // P-09: a normal build that never reached the gates must not end looking like a success
  if (CHECK || gateState !== null || !heldWrites.length) return;
  console.error('\n✗ build-shells: ' + heldWrites.length + ' artifact(s) were held for the P-09 gates and NOT written — the build stopped before the gates ran\n');
  process.exitCode = 1;
});
const NUL_CH = String.fromCharCode(0);
function firstLoneSurrogateSh(text) {
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c >= 0xD800 && c <= 0xDBFF) {
      const n = text.charCodeAt(i + 1);
      if (!(n >= 0xDC00 && n <= 0xDFFF)) return i;
      i++;
    } else if (c >= 0xDC00 && c <= 0xDFFF) return i;
  }
  return -1;
}
function writeFileSync(p, body) {
  if (typeof body === 'string') {
    let hit = body.indexOf(NUL_CH);
    if (hit !== -1) throw new Error(p + ': generated output contains a NUL byte at offset ' + hit + ' — check the SOURCE first (the #255 rule; grep -rlP "\x00" src/)');
    hit = firstLoneSurrogateSh(body);
    if (hit !== -1) throw new Error(p + ': generated output contains a lone surrogate at offset ' + hit + ' — IO/mount corruption class (#175)');
  }
  gateBodies.set(p, body);                                         // P-09: what the gate reads is what reaches the disk
  if (holdWrites) { heldWrites.push([p, body]); return; }          // P-09: written after the gates passed (end of the file)
  if (CHECK) {
    let cur = null;
    try { cur = readFileSync(p, 'utf8'); } catch (e) { cur = null; }
    if (cur === null) checkDiffs.push(p + ' — MISSING on disk (never built)');
    else if (cur !== body) checkDiffs.push(p + ' — differs from a fresh build (' + Buffer.byteLength(cur, 'utf8') + ' bytes on disk vs ' + Buffer.byteLength(String(body), 'utf8') + ' rebuilt)');
    return;
  }
  _rawWriteFileSync(p, body);
  if (typeof body === 'string') {
    const written = readFileSync(p);
    if (written.includes(0)) throw new Error(p + ': WRITE corrupted — NUL on disk, the generated string was clean (#175)');
    if (written.length !== Buffer.byteLength(body, 'utf8')) throw new Error(p + ': SHORT WRITE — ' + written.length + ' bytes on disk vs ' + Buffer.byteLength(body, 'utf8') + ' generated (#175)');
  }
}
function cpSync(a, b, o) { if (!CHECK) _rawCpSync(a, b, o); }
process.on('exit', () => {
  if (!CHECK) return;
  if (checkDiffs.length) {
    console.error('\n\u2717 build-shells --check: the SHIPPED artifacts are STALE\n  ' + checkDiffs.join('\n  ')
      + '\n\n  Fix: node scripts/build-demo-bundle.mjs && node scripts/build-shells.mjs (bundle BEFORE shells, always)\n');
    process.exitCode = 1;
  } else if (gateState === false) {
    process.exitCode = 1;   // P-09: die() printed every gate problem
  } else if (!gateState) {
    console.error('\n\u2717 build-shells --check: the build stopped before the P-09 carrier gate / line invariant ran — nothing was compared, so nothing is proven\n');
    process.exitCode = 1;
  } else {
    console.log('build-shells --check: every generated artifact matches a fresh build \u2713 ' + gateState + ' (images/ are verbatim copies — not compared; Sora is EMBEDDED in the compared css; fonts/TwemojiCountryFlags.js — the flag font as a data: URL — is regenerated and compared)');
  }
});
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inlineHtml, inlineFonts } from './lib/inline.mjs';
import { carrierCounts, carrierDiff, formatCarrierDiff, lineCount, lineInvariant, EXTERNAL_JS, JS_LINE_ANCHORS } from './lib/lean-gates.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(root, 'Spixi', 'Resources', 'Raw', 'html');

// key → { in: demo source, out: legacy Resources/Raw/html filename (drop-in), page: C# class }
// (ARCHITECTURE §5 mapping; `out` is the Stage-4a drop-in target = the file that C# page loads today)
//
// ★ N75 (#391): LAUNCH IS NO LONGER SPECIAL. It used to be FIVE outputs of this one
// source — one per legacy C# page, each differing only by an injected bootView, i.e.
// five WebView boots of the same large document, which is the flicker Damir reported.
// LaunchPage now hosts every view in ONE WebView and switches in place, so there is
// ONE output again (intro.html). The boot view arrives as a generatePage carrier
// (*SL{LaunchBootView}) instead of an injected script. The three orphaned outputs
// (intro_new/intro_restore/intro_retry) and the onboarding tail (N76) are deleted.
const SHELLS = {
  chat:     { in: 'src/shells/chat.html',   out: 'chat.html',        page: 'SingleChatPage' },
  contact_details: { in: 'src/shells/contact_details.html', out: 'contact_details.html', page: 'ContactDetails' },
  contact_new: { in: 'src/shells/contact_new.html', out: 'contact_new.html', page: 'ContactNewPage' },
  home:     { in: 'src/shells/home.html',   out: 'index.html',       page: 'HomePage (chats tab)' },
  app_details: { in: 'src/shells/app_details.html', out: 'app_details.html', page: 'AppDetailsPage' },
  app_new:  { in: 'src/shells/app_new.html', out: 'app_new.html',    page: 'AppNewPage' },
  settings: { in: 'src/shells/settings.html', out: 'settings.html',   page: 'SettingsPage' },
  settings_backup:     { in: 'src/shells/settings_backup.html',     out: 'settings_backup.html',     page: 'BackupPage' },
  settings_encryption: { in: 'src/shells/settings_encryption.html', out: 'settings_encryption.html', page: 'EncryptionPassword' },
  downloads:    { in: 'src/shells/downloads.html',    out: 'downloads.html',    page: 'DownloadsPage' },
  dev:          { in: 'src/shells/dev.html',          out: 'dev.html',          page: 'DevPage' },
  contributors: { in: 'src/shells/contributors.html', out: 'contributors.html', page: 'ContributorsPage' },
  // launch — ONE page, ONE WebView, every view (★ N75)
  launch:   { in: 'src/shells/launch.html', out: 'intro.html',       page: 'LaunchPage (welcome/create/restore/retry)' },
  // B3 (#256): transaction details — Stage-4a drop-in over the legacy filename.
  // VIEW-ONLY (no compose/signing — the money path stays C#'s); loaded BOTH as a
  // pushed page (narrow) and swapped into HomePage.rightContent (wide pane).
  wallet_sent: { in: 'src/shells/wallet_sent.html', out: 'wallet_sent.html', page: 'WalletSentPage' },
  // Track C (#186+): scan + lock are now dedicated bridge-wired shells (adapters
  // scan-page.js / lock-page.js in the bundle). Drop in over the legacy filenames
  // the C# ScanPage / LockPage already load — ZERO C# change, frozen bridge.
  scan:     { in: 'src/shells/scan.html',   out: 'scan.html',        page: 'ScanPage' },
  lock:     { in: 'src/shells/lock.html',   out: 'lock.html',        page: 'LockPage' },
  // #248: desktop right-pane resting state (EmptyDetail) — replaces the always-dark
  // legacy page that clashed with light mode. Static, *SL{}-localized.
  empty_detail: { in: 'src/shells/empty_detail.html', out: 'empty_detail.html', page: 'EmptyDetail' },
  // Q4-③ (#270): THE native call surface (ring full-window / in-call top strip),
  // hosted by the new CallPage — the per-pane call-ui broadcasts are gone.
  call: { in: 'src/shells/call.html', out: 'call.html', page: 'CallPage' },
  // contacts still lives INSIDE the chats demo (takeover pattern) — needs a
  // dedicated src/shells/ entry (native.js + setRoute), not a demo drop-in.
};

// #288 review (MAJOR, SECOND occurrence): the launch drop-ins were not in DEFAULT,
// so every routine `node scripts/build-shells.mjs` left them inlining a STALE artifact —
// #285 and #287 both shipped them one dictionary behind (664 keys vs 665), i.e. English
// copy in the launch language picker for a translated user. The previous review caught the
// identical miss one batch earlier and fixed it by hand; hand-discipline did not hold, so
// launch builds by DEFAULT. (★ N75 collapsed the five outputs to one; the rule stands —
// the STALE-artifact class is what DEFAULT membership protects against.)
const DEFAULT = ['chat', 'contact_details', 'contact_new', 'home', 'settings', 'app_details', 'app_new',
  'settings_backup', 'settings_encryption', 'scan', 'lock', 'downloads', 'dev', 'contributors',
  'empty_detail', 'wallet_sent', 'call', 'launch'];   // bridge-wired shells (real C# data)
const arg = process.argv.slice(2).filter((x) => x !== '--check');   // ★ the flag is not a shell key (see the wrapper docblock)
// #288 review: `all` used to include the two still-LEGACY demo drop-ins — apps.html and
// wallet_send.html, the MONEY page — silently overwriting them with demo markup (#284 had
// to restore both from HEAD). Both targets are gone now (see below) — `all` = every key.
/* ★★ SESSION D (#678): the `payments` TARGET IS GONE, not merely excluded. It pointed at
 * src/demo/wallet.html → Resources/Raw/html/wallet_send.html for `WalletSendPage` — and
 * session A deleted BOTH the page and that HTML on Damir's "delete all legacy pages" ruling
 * (L1, #640). Excluding it from `all` was the #288 mitigation for a target that still had a
 * live destination; with the destination deleted, `build-shells payments` would have
 * RE-CREATED a money-page file under the legacy filename, out of demo markup, in the
 * shipped folder — the exact artifact L1 removed. An excluded target is still a loaded gun.
 * ★ SESSION N (legacy purge): the `apps` TARGET IS GONE the same way. It pointed at
 * src/demo/apps.html → Resources/Raw/html/apps.html for `AppsPage` — a page NOTHING ever
 * constructed (the Apps tab lives in the home shell). AppsPage + the legacy apps.html
 * (the last document loading bootstrap/jQuery/FontAwesome/css/spixiui-*) are deleted, so
 * an `apps` target here would re-create a file under a filename no page loads. With it
 * went LEGACY_DEMO_KEYS: every remaining key is a bridge-wired shell, `all` = every key. */
let keys = arg.length === 0 ? DEFAULT
  : arg.includes('all') ? Object.keys(SHELLS)
  : arg;
keys = [...new Set(keys)];

/* ─────────────────────────────────────────────────────────────────────────────
 * BUNDLE PREFLIGHT — "bundle BEFORE shells", enforced.
 *
 * Every shell consumes the component library as a destructure off the IIFE
 * global:  `const { createTopbar, attachCallUi, … } = window.Spixi;`  (plus the
 * odd `window.Spixi.x` member access). The bundle is inlined verbatim by the
 * inliner, so a STALE src/demo/spixi.iife.js — e.g. build-demo-bundle.mjs threw
 * and nobody noticed — silently yields `undefined` for the new symbols, and the
 * FIRST call throws while the initial view is still hidden: the app boots BLANK
 * with only a console error (Damir F5 2026-07-11 — a bundle without attachCallUi
 * blanked the whole home pane).
 *
 * Ruling (#46 loop over Batch A): FAIL LOUD here — never a runtime
 * `typeof x === 'function'` guard in the shells, which would silently ship a
 * feature-less app. Verified against the ARTIFACT we are about to inline (not
 * re-derived from sources) — staleness is exactly what we are hunting.
 *
 * False positives are the enemy: an unreadable destructure SKIPS that shell with
 * a warning instead of failing the build.
 * ─────────────────────────────────────────────────────────────────────────── */
const BUNDLE_REL = 'src/demo/spixi.iife.js';

/** Loud stop — generators never ship a half-wired artifact (DECISIONS #46). */
function die(lines) {
  console.error('\n✗ build-shells FAILED\n  ' + lines.join('\n  ') + '\n');
  process.exit(1);
}

/** Strip JS comments so commented-out code can't fake a reference, and a comment
 *  inside a destructure can't fake a symbol. `://` in URLs is preserved. */
function stripJsComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

/** Names the BUILT bundle exposes = its generated `window.Spixi = { a: a, … };` map. */
function readBundleExports() {
  let text = '';
  try {
    text = readFileSync(join(root, BUNDLE_REL), 'utf8');
  } catch {
    die([`${BUNDLE_REL} not found — the shells have no component library to inline.`,
      'Fix: node scripts/build-demo-bundle.mjs   (bundle BEFORE shells)']);
  }
  const maps = [...text.matchAll(/window\.Spixi\s*=\s*\{([^{}]*)\}/g)];
  const names = new Set();
  if (maps.length) {
    for (const part of maps[maps.length - 1][1].split(',')) {
      const key = part.split(':')[0].trim();
      if (/^[A-Za-z_$][\w$]*$/.test(key)) names.add(key);
    }
  }
  if (!names.size) {
    die([`could not read the export map out of ${BUNDLE_REL}.`,
      'Expected the generated `window.Spixi = { name: name, … };` line — the file looks',
      'corrupt, truncated or hand-edited, and inlining it would ship a dead app.',
      'Fix: node scripts/build-demo-bundle.mjs   (bundle BEFORE shells)']);
  }
  return names;
}

/** Bundle symbols a shell SOURCE references. `null` = the destructure is not
 *  machine-readable here → caller skips this shell (never fail a healthy tree). */
function shellBundleSymbols(src) {
  const code = stripJsComments(src);
  const names = new Set();
  for (const m of code.matchAll(/(?:const|let|var)\s*\{([^{}]*)\}\s*=\s*window\.Spixi\b/g)) {
    for (const raw of m[1].split(',')) {
      const entry = raw.trim();
      if (!entry) continue;
      if (entry.startsWith('...')) continue;            // rest element — nothing to verify
      const name = entry.split(/[:=]/)[0].trim();       // `{ a: b }` / `{ a = fallback }`
      if (!/^[A-Za-z_$][\w$]*$/.test(name)) return null; // exotic form → skip this shell
      names.add(name);
    }
  }
  for (const m of code.matchAll(/window\.Spixi\.([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  return names;
}

{
  const exposed = readBundleExports();
  const problems = [];
  const seen = new Set();
  /* ★ #346 (review of #345). This loop walked `keys` — the shells being built. That
     was correct while every shell inlined its OWN copy of the bundle, because a subset
     build left the rest self-consistent. Since #345 there is ONE spixi.bundle.js behind
     all 21 consumers, and it is rewritten unconditionally below, OUTSIDE the shell loop.
     So `build-shells.mjs chat` — an invocation this script's own header advertises, and
     one CLAUDE.md has used repeatedly — republished the bundle for every shell while
     checking only chat.html. Reproduced: drop one export, build `chat`, and the
     untouched settings.html gets `createSettingsHub === undefined`. The boot guard does
     not catch it either, because `window.Spixi` DOES exist — so the Account screen is
     dead with nothing but a console error, verbatim the outcome this preflight was
     written to prevent.
     Preflight EVERY shell, always. The cost is reading 22 files. */
  for (const key of Object.keys(SHELLS)) {
    const s = SHELLS[key];
    if (!s || seen.has(s.in)) continue;                 // launch: 5 outputs, ONE source
    seen.add(s.in);
    let src;
    try { src = readFileSync(join(root, s.in), 'utf8'); } catch { continue; } // the build loop reports it
    if (!src.includes('spixi.iife.js')) continue;       // shell doesn't use the bundle (e.g. empty_detail)
    const used = shellBundleSymbols(src);
    if (!used) {
      console.warn(`  ! ${s.in}: window.Spixi destructure not machine-readable — preflight SKIPPED for this shell`);
      continue;
    }
    const missing = [...used].filter((n) => !exposed.has(n));
    if (missing.length) problems.push(`${s.in}  →  ${missing.join(', ')}`);
  }
  if (problems.length) {
    die([
      `these shells reference symbols that ${BUNDLE_REL} does NOT export:`,
      '',
      ...problems.map((p) => '    ' + p),
      '',
      'The bundle on disk is STALE (or a component export was renamed/removed).',
      'A missing export lands as `undefined` in the shell\'s `const { … } = window.Spixi;`',
      'and the first call throws before the view is revealed → the app boots BLANK.',
      '',
      'Fix: node scripts/build-demo-bundle.mjs   ← bundle BEFORE shells, then re-run this script.',
      'Nothing was written.',
    ]);
  }
  console.log(`  · bundle preflight OK — ${exposed.size} exports cover every shell reference`);

  /* STRINGS-IIFE PREFLIGHT (Q3 review, #269 loop) — "build-strings-iife BEFORE shells".
   * The shells inline src/demo/strings.iife.js verbatim, and the DOCUMENT LOCALE is set
   * there (SpixiStrings.get → setDocLang → document.documentElement.lang), which is what
   * timestamp.js docLocale() reads for every Intl/toLocale* call. A stale strings IIFE
   * therefore ships silently: correct translated copy, but en-US weekday/month names and
   * 12-hour clocks in every locale — the exact class of bug this loop just fixed, and it
   * fails INVISIBLY (no missing symbol, no console error). Fail loud instead. */
  const STRINGS_REL = 'src/demo/strings.iife.js';
  try {
    const stringsIife = readFileSync(join(root, STRINGS_REL), 'utf8');
    if (!/setDocLang/.test(stringsIife)) {
      die([
        `${STRINGS_REL} is STALE — it does not carry setDocLang (the document-locale side effect).`,
        '',
        'The shells inline it verbatim, so the built app would keep <html lang="en"> and render',
        'en-US dates/times in EVERY locale (timestamp.js docLocale reads documentElement.lang).',
        'This ships silently: the copy translates, the dates do not.',
        '',
        'Fix: node scripts/build-strings-iife.mjs   ← before this script. Nothing was written.',
      ]);
    }
    console.log('  · strings-iife preflight OK — the document-locale side effect is present');

    /* ★ #346 BOOT-GUARD PROBE PREFLIGHT. The guard proves a stylesheet applied by
       reading ONE custom property out of it. Rename that property and every shell
       paints a red "could not load" panel over a perfectly healthy app, with nothing
       to catch it. Assert the probes here, where a rename fails the build.
       ⚠ r2 MINOR-2/3: this runs BEFORE anything is written (it used to sit inside the
       EXTERNALS loop, which had already written three files by the time it fired — so
       "Nothing was written." was a lie and it left a NEW bundle beside 22 OLD shells,
       the version-skew state #258 §5.6 exists to prevent). It also strips comments
       first and allows whitespace before the colon: a commented-out declaration used
       to PASS, and legal `--spacing-16 : 16px` used to FAIL. */
    for (const [rel, token] of [['src/styles/tokens.css', '--spacing-16'],
      ['src/styles/base.css', '--spixi-base-css']]) {
      let css;
      try { css = readFileSync(join(root, rel), 'utf8'); } catch { continue; }
      const live = css.replace(/\/\*[\s\S]*?\*\//g, ' ');
      if (!new RegExp(token.replace(/-/g, '\\-') + '\\s*:').test(live)) {
        die([
          `${rel} no longer defines ${token}, which the #345 boot guard reads to prove`,
          'this stylesheet applied. Renaming it would make every shell show the red',
          '"could not load" panel over a healthy app.',
          '',
          `Fix: keep ${token}, or update the guard in scripts/build-shells.mjs to match.`,
          'Nothing was written.',
        ]);
      }
    }
    console.log('  · boot-guard probe preflight OK — both stylesheet load sentinels are present');
  } catch (e) {
    if (e && e.code === 'ENOENT') {
      die([`${STRINGS_REL} is MISSING. Fix: node scripts/build-strings-iife.mjs`, 'Nothing was written.']);
    }
    throw e;
  }

  // Soft signal (never fatal): component/bridge source newer than the bundle means
  // the shells would inline stale component CODE even when every symbol resolves.
  try {
    const bundleMs = statSync(join(root, BUNDLE_REL)).mtimeMs;
    const newest = (dir) => readdirSync(join(root, dir), { withFileTypes: true })
      .filter((f) => f.isFile() && f.name.endsWith('.js') && !f.name.endsWith('.iife.js'))
      .reduce((max, f) => Math.max(max, statSync(join(root, dir, f.name)).mtimeMs), 0);
    if (Math.max(newest('src/components'), newest('src/bridge')) > bundleMs) {
      console.warn(`  ! WARNING: a component/bridge source is NEWER than ${BUNDLE_REL} — the shells`);
      console.warn('    would inline STALE component code. Run `node scripts/build-demo-bundle.mjs` first.');
    }
  } catch { /* a stat/readdir hiccup must never block a build */ }
  console.log('');
}

mkdirSync(OUT_DIR, { recursive: true });

/* ————————————————————————————————————————————————————————————————————————————
 * #345 SHARED EXTERNALS — the measured fix for slow screen entry.
 *
 * THE MEASUREMENT (Damir's Galaxy A52 5G, PerfTrace, not a guess). Opening a chat
 * cost 498 ms; 453 ms of it happened BEFORE the shell announced itself:
 *   generatePage(chat.html) = 172 ms   read asset + localizeHtml + MAUI base64
 *   loadPage -> shell onLoad = 281 ms  data: URL handover, decode, parse, execute
 * and generatePage is LINEAR in file size — 222 KB = 16 ms, 1625 KB = 114 ms,
 * 2019 KB = 172 ms (~0.08 ms/KB).
 *
 * THE CAUSE. Every shell inlined the SAME ~1.3 MB of shared payload: the component
 * bundle, the strings dictionary, the icon sprite and the base/token CSS. Across 22
 * shells that is ~26 MB of identical bytes, and Android re-read, re-localized and
 * re-base64-encoded all of it on EVERY navigation.
 *
 * THE FIX. Emit those six once, beside the shells, and reference them. chat.html
 * falls from ~2019 KB to ~370 KB, so its generatePage leg should fall to ~30 ms.
 * Per-shell CSS and per-shell page script stay INLINE — they are not shared, so
 * externalising them would only add requests.
 *
 * WHY THIS IS SAFE ON EVERY PLATFORM. Android loads the document with a BaseUrl
 * (loadDataWithBaseURL), so relative refs resolve; `AllowFileAccess` and
 * `AllowFileAccessFromFileURLs` are already true. iOS, MacCatalyst and Windows load
 * from a directory that already receives the whole html tree (symlink on Apple,
 * copy on Windows). The `images/` folder beside the shells has worked this way
 * since #176 — this is the same mechanism, not a new one.
 *
 * WHAT IS DELIBERATELY NOT DONE. The Android WebView keeps `CacheMode.NoCache`.
 * Caching these files would be a further win, but a cached stale bundle after an
 * app update is exactly the #285/#287/#288 shipped-stale-artefact class. The 140 ms
 * above does not depend on caching. Chase the cache later, with a measurement and a
 * content-hashed filename.
 * ———————————————————————————————————————————————————————————————————————————— */
const EXTERNALS = [
  { src: 'src/demo/spixi.iife.js',        out: 'spixi.bundle.js',       ref: '../demo/spixi.iife.js' },
  { src: 'src/demo/strings.iife.js',      out: 'spixi.strings.js',      ref: '../demo/strings.iife.js' },
  { src: 'src/components/icons.iife.js',  out: 'spixi.icons.js',        ref: '../components/icons.iife.js' },
  { src: 'src/styles/tokens.css',         out: 'spixi.tokens.css',      ref: '../styles/tokens.css',      css: true },
  { src: 'src/styles/base.css',           out: 'spixi.base.css',        ref: '../styles/base.css',        css: true },
  { src: 'src/styles/chat-pattern.css',   out: 'spixi.chat-pattern.css', ref: '../styles/chat-pattern.css', css: true },
  { src: 'src/styles/agent.css',          out: 'spixi.agent.css',       ref: '../styles/agent.css',       css: true },   // the agent mode's own sheet: chat, home and chat info link it
];
const externalMap = new Map();
{
  let shared = 0;
  for (const e of EXTERNALS) {
    const abs = join(root, e.src);
    if (!existsSync(abs)) { console.warn(`  ! external missing, will stay inline: ${e.src}`); continue; }
    let body = readFileSync(abs, 'utf8');
    // CSS keeps its fonts inlined as data: URIs — the font is 44 KB and lives in
    // exactly one shared file now, so there is nothing to gain by a second request.
    if (e.css) body = inlineFonts(body, dirname(abs));
    writeFileSync(join(OUT_DIR, e.out), body);
    externalMap.set(e.ref, e.out);
    shared += body.length;
    console.log(`  · external  ${e.out.padEnd(24)} ${(body.length / 1024).toFixed(0).padStart(5)} KB   ← ${e.src}`);
  }
  console.log(`  · ${(shared / 1024).toFixed(0)} KB shared once instead of ${(shared * 22 / 1024 / 1024).toFixed(1)} MB duplicated across 22 shells\n`);
}

// Copy the demos' runtime illustrations (referenced from JS as images/… — not
// static <img>, so the inliner can't reach them). With them beside the shells,
// relative `images/…` refs resolve; missing ones already fail-soft in-component.
const IMAGES_SRC = join(root, 'src', 'demo', 'images');
if (existsSync(IMAGES_SRC)) {
  cpSync(IMAGES_SRC, join(OUT_DIR, 'images'), { recursive: true });
  console.log('  · copied src/demo/images → Resources/Raw/html/images\n');
}
/* ★ L15b (Session Z): the flags-only Twemoji face ships BESIDE the shells as a runtime asset
 * — never inlined — and AS A SCRIPT, not as a font file: the shells load from file:// on
 * every platform and a @font-face url() fetch is a CORS request Chromium refuses from a
 * file: document (WebView2 has no opt-in switch in this app; #46 loop auditor B-1). A classic
 * <script src> is not CORS-checked and a data: URL is CORS-exempt, so the woff2 travels as
 * `window.__spixiFlagFont = 'data:font/woff2;base64,…'` in fonts/TwemojiCountryFlags.js and
 * flags.js injects that script only on a device that cannot paint a flag (Windows). Sora
 * stays EMBEDDED in the CSS (the inliner's job); this is the ONE file fonts/ holds, and the
 * suite pins that. --check regenerates and compares it like every other artifact. */
const FLAG_FONT_SRC = join(root, 'src', 'assets', 'fonts', 'TwemojiCountryFlags.woff2');
if (!existsSync(FLAG_FONT_SRC)) throw new Error('build-shells: src/assets/fonts/TwemojiCountryFlags.woff2 is missing — the shells call installFlagFont() and would find no payload on Windows');
const FLAG_FONT_OUT = join(OUT_DIR, 'fonts', 'TwemojiCountryFlags.js');
{
  const b64 = readFileSync(FLAG_FONT_SRC).toString('base64');
  const payload = '/* L15b (Session Z): the flags-only Twemoji subset (CC-BY 4.0, docs/legal/third-party-notices.md) as a data: URL — loaded by flags.js installFlagFont() only on a device that cannot paint a flag emoji; a script because a file:// font fetch is CORS-refused. Generated by build-shells from src/assets/fonts/TwemojiCountryFlags.woff2 — do not edit. */\n'
    + "window.__spixiFlagFont = 'data:font/woff2;base64," + b64 + "';\n";
  if (!CHECK) mkdirSync(join(OUT_DIR, 'fonts'), { recursive: true });
  writeFileSync(FLAG_FONT_OUT, payload);   // the CHECK-aware writer: compares under --check, writes + NUL/short-write-gates otherwise
  console.log('  · ' + (CHECK ? 'checked' : 'generated') + ' fonts/TwemojiCountryFlags.js (' + (payload.length / 1024).toFixed(0) + ' KB, the runtime flag font as a data: URL, L15b)\n');
}

console.log('Building shells → Spixi/Resources/Raw/html  (Stage 4a: mock data, drop-in)\n');
let n = 0;
/* P-09: absolute shell output path → the absolute paths inlineHtml read to make it (the entry first), via its onSource hook */
const gateShellSources = new Map();
const gateSourcesOf = (out) => { if (!gateShellSources.has(out)) gateShellSources.set(out, []); return gateShellSources.get(out); };
for (const key of keys) {
  const s = SHELLS[key];
  if (!s) { console.warn(`  ? unknown shell "${key}" — known: ${Object.keys(SHELLS).join(', ')}`); continue; }
  let html = inlineHtml(join(root, s.in), { device: true, strict: true, external: externalMap, onSource: (src) => gateSourcesOf(join(OUT_DIR, s.out)).push(src) }); // strict: throws on unresolved refs; onSource: the P-09 accounting
  /* #345 BOOT GUARD. The bundle now arrives at RUNTIME, so a missing or blocked
     file turns `const { … } = window.Spixi` into a TypeError behind a blank screen —
     the exact failure the build-time preflight below was written to prevent, moved
     from build time to device time. This says so on screen instead. It costs one
     line and it is the difference between "the app is broken" and a fixable report. */
  // ⚠ Only shells that ACTUALLY reference the bundle get the guard. empty_detail.html
  // never carried it (it is icons + base + tokens only, 9 KB), so an unconditional
  // guard fired a false alarm in the desktop detail pane — Damir saw the red panel
  // beside a perfectly healthy chats list on the first Windows run.
  /* ★ #346 (review of #345) — the guard now NAMES the asset that actually failed, and
     covers more than one of the six.
     Two defects it fixes. (1) It only tested `window.Spixi`, so a missing
     spixi.strings.js left the app running in English in every locale and a missing
     tokens/base CSS left it completely unstyled — both silent, both exactly the
     invisible-failure class the strings preflight above exists to prevent. (2) The
     bundle's first line reads `window.SpixiIcons.icon`, so a missing spixi.icons.js
     makes the BUNDLE throw before it assigns `window.Spixi` — and the panel then blamed
     spixi.bundle.js, sending the first triage step at the wrong file.
     Each probe is gated on the shell actually referencing that asset, which is what
     kept empty_detail.html from a false alarm; the CSS probe reads a token that only
     tokens.css defines. Load order stays icons → strings → bundle. */
  const guards = [];
  if (html.includes('spixi.icons.js'))   guards.push('!window.SpixiIcons&&"spixi.icons.js"');
  if (html.includes('spixi.strings.js')) guards.push('!window.SpixiStrings&&"spixi.strings.js"');
  if (html.includes('spixi.bundle.js'))  guards.push('!window.Spixi&&"spixi.bundle.js"');
  if (html.includes('spixi.tokens.css')) guards.push(
    '!getComputedStyle(document.documentElement).getPropertyValue("--spacing-16").trim()&&"spixi.tokens.css"');
  if (html.includes('spixi.base.css')) guards.push(
    '!getComputedStyle(document.documentElement).getPropertyValue("--spixi-base-css").trim()&&"spixi.base.css"');
  /* ★ #346 review r2 MINOR-1: gate on `guards.length` ALONE, not on the bundle.
     empty_detail.html references icons, tokens and base but not the bundle, so gating
     on the bundle skipped the whole block and that shell could render completely
     unstyled with no message — the desktop resting pane, silently broken. The original
     #345 false alarm came from an UNCONDITIONAL `!window.Spixi` probe; per-asset gating
     is what prevents it, and it prevents it here too, because empty_detail simply gets
     no bundle probe. */
  /* ★ S15 (O-09, #1293): the panel is built with DOM APIs and textContent, never an HTML sink. It used to be
     `document.documentElement.innerHTML = '<pre …>'` — the only HTML sink in all 18 built shells that no source file
     carried, so a source-only sweep could not see it (the O-08 sweep reads the built shells too and allows zero here).
     Same result on screen: the document's children go, one body holding one <pre> with the same style and words. */
  if (guards.length) html = html.replace(/<\/body>/i,
    '<script>(function(){var m=[' + guards.join(',') + '].filter(Boolean);if(!m.length)return;'
    + 'console.error("SPIXI: shared asset did not load: "+m.join(", "));'
    + 'var r=document.documentElement,b=document.createElement("body"),p=document.createElement("pre");'
    + 'p.style.cssText="margin:0;padding:24px;font:13px/1.5 monospace;color:#f66;background:#13171b";'
    + 'p.textContent="Spixi could not load: "+m.join(", ")+"\\n\\nThe shell and its shared assets must sit in the '
    + 'SAME folder.\\nRe-run: node scripts/build-shells.mjs";'
    + 'while(r.firstChild)r.removeChild(r.firstChild);b.appendChild(p);r.appendChild(b);})();</script>\n</body>');
  const outPath = join(OUT_DIR, s.out);
  writeFileSync(outPath, html);
  n++;
  console.log(`  ✓ ${s.out.padEnd(20)} (${(html.length / 1024).toFixed(0)} KB)  ← ${s.in}   [${s.page}]`);
}

/* ★★ P-09 (perflean) — THE CARRIER GATE AND THE LINE INVARIANT, source against built (docs/contract-perflean.md
 * § 3.1 / § 3.2; the class of DECISIONS #248, research card R5-15). C# replaces every `*SL{key}` of a shell line by
 * line (SpixiLocalization.localizeHtml) AFTER this build. A transform inside this pipeline that folds
 * `'*SL{SpixiP1}' === '1'` to `false` would ship a shell that is wrong on the device only — and "committed ≡ fresh
 * build" cannot see it, because the fresh build folds too. So every artifact is compared with what it was made from.
 *
 * THE ACCOUNTING RULE — exact, no tolerance (the multiset is taken over the RAW text, CARRIER_RE):
 *  · a shell: carriers(built) = carriers(entry template) + Σ carriers(every file inlineHtml INLINED into it), each
 *    file as it is ON DISK (re-read here, never the pipeline's copy; a file inlined twice counts twice). Nothing else
 *    the build adds or drops holds a carrier today: DEVICE_CSS and the boot-guard script are carrier-free literals;
 *    the dropped font-preload <link> lines and the href of a declared external (rewritten to the sibling name) hold
 *    none; inlineFonts swaps only url(…font) and breakScriptEnd / breakStyleEnd only `</script` / `</style`; the build
 *    GENERATES no window.SL / SPIXI_ENV block (those carriers sit in the templates). A carrier put into one of those
 *    places later is NOT exempted: it would reach the device changed or not at all, and the gate names it.
 *  · an external (EXTERNALS: the three scripts and the three linked .css): carriers(built) = carriers(its src). The
 *    .css passes inlineFonts only.
 *  · fonts/TwemojiCountryFlags.js: generated from a binary woff2 → zero carriers.
 *  · any other artifact handed to the writer: no rule → a failure (a new artifact gets its rule here first).
 * The three EXTERNAL_JS files never pass localizeHtml, and device logs cite them by line (spixi.bundle.js:47): built
 * vs src = the same line count, JS_LINE_ANCHORS on the same lines, every built line a subsequence of its source line.
 * A gate that compares nothing passes nothing: zero shells, zero carriers in total, or an EXTERNAL_JS file not
 * compared is itself a failure.
 * WHERE: here, after the shell loop and BEFORE any artifact is written (the writer holds them) — a normal build stops
 * in die() with nothing written; --check exits 1 through the same die(), and its success line names the counts. */
{
  const gateProblems = [];
  const relOut = (abs) => abs.slice(OUT_DIR.length + 1).split('\\').join('/');
  const externalSrc = new Map(EXTERNALS.map((e) => [join(OUT_DIR, e.out), join(root, e.src)]));
  let shells = 0, files = 0, carriers = 0, jsLines = 0;
  const jsCompared = new Set();
  for (const [outAbs, body] of gateBodies) {
    const name = relOut(outAbs);
    const built = String(body);
    let srcText;
    if (gateShellSources.has(outAbs)) {
      // joined with '\n': a carrier cannot span a newline (CARRIER_RE), so this is the exact sum of the multisets
      srcText = gateShellSources.get(outAbs).map((abs) => readFileSync(abs, 'utf8')).join('\n');
      shells++;
    } else if (externalSrc.has(outAbs)) {
      srcText = readFileSync(externalSrc.get(outAbs), 'utf8');
      files++;
      if (EXTERNAL_JS.includes(name)) {
        for (const p of lineInvariant(srcText, built, { anchors: JS_LINE_ANCHORS[name] || [], subsequence: true })) gateProblems.push(name + ': ' + p);
        jsCompared.add(name);
        jsLines += lineCount(built);
      }
    } else if (outAbs === FLAG_FONT_OUT) {
      srcText = '';   // made from a binary font: no carrier may appear
      files++;
    } else {
      gateProblems.push(name + ': no carrier accounting rule for this artifact — add one to the P-09 gate in scripts/build-shells.mjs');
      continue;
    }
    const diff = carrierDiff(srcText, built);
    if (diff.length) gateProblems.push(...formatCarrierDiff(name, diff).split('\n'));
    for (const c of carrierCounts(built).values()) carriers += c;
  }
  for (const outAbs of gateShellSources.keys()) {
    if (!gateBodies.has(outAbs)) gateProblems.push(relOut(outAbs) + ': inlined but never handed to the writer — not compared');
  }
  for (const f of EXTERNAL_JS) if (!jsCompared.has(f)) gateProblems.push(f + ': line invariant compared nothing (the external was not built)');
  if (shells === 0 || shells !== n) gateProblems.push('carrier gate compared ' + shells + ' shell(s) of ' + n + ' built — a gate that compares nothing passes nothing');
  if (carriers === 0) gateProblems.push('carrier gate saw 0 carriers in total — a gate that compares nothing passes nothing');
  if (gateProblems.length) {
    gateState = false;
    die(['P-09 gate: the build changed a *SL{…} carrier or the lines of an external script between source and artifact',
      '(a carrier must reach C#\'s localizeHtml as written; device logs cite the external scripts by line):', '',
      ...gateProblems.map((x) => '    ' + x), '',
      CHECK ? 'build-shells --check: FAILED (exit 1).' : 'No generated artifact was written (images/ are plain copies, made before the gates).']);
  }
  gateState = '+ P-09 gates \u2713 (carriers: ' + shells + ' shells + ' + files + ' files, ' + carriers
    + ' carriers \u2261 their sources; line invariant: ' + jsCompared.size + ' external scripts, ' + jsLines + ' lines)';
  console.log('\n  · ' + gateState.slice(2));
  holdWrites = false;
  for (const [p, b] of heldWrites) writeFileSync(p, b);   // the held writes, through the same NUL / short-write gate
}
console.log(`\n${n} shell(s) written. These OVERWRITE the legacy files of the same name — restore with \`git checkout -- Spixi/Resources/Raw/html\`.`);
console.log('Next: build/run the net10.0-windows target and walk maui-integration-test-plan §7.');

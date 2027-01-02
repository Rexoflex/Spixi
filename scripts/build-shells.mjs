/* build-shells — builds the pages that the app loads, from src/ into Spixi/Resources/Raw/html.
 *
 *   node scripts/build-shells.mjs              every page
 *   node scripts/build-shells.mjs chat home    these pages, and the shared files
 *   node scripts/build-shells.mjs --check      writes nothing; exit 1 names each file that differs from a fresh build
 *
 * Run build-demo-bundle.mjs and build-strings-iife.mjs first: the pages take what those two wrote. A page that names an
 * export which the bundle does not have stops the build.
 *
 * What is built: one HTML file for each page, with its own styles and scripts inside, and the files that all pages share
 * (scripts, style sheets, the flag font). The comments of src/ stay in src/: lib/strip-comments.mjs takes them out of each
 * file, and the result is compared with the file before, token for token. Nothing is written before every file has passed. */
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inlineHtml, inlineFonts } from './lib/inline.mjs';
import { stripHtml, stripCss, stripComments, codeDiff } from './lib/strip-comments.mjs';

const CHECK = process.argv.includes('--check');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(root, 'Spixi', 'Resources', 'Raw', 'html');

/** Stops the build. Nothing was written yet, wherever it is called. */
function die(lines) {
  console.error('\n✗ build-shells FAILED\n  ' + lines.join('\n  ') + '\n');
  process.exit(1);
}
/** What `read` gives; text that a parser cannot read stops the build with the name of the file. */
function reading(name, read) {
  try { return read(); } catch (e) { return die([name + ' cannot be read: ' + e.message]); }
}

// key → the source, the file that the C# page loads, and that page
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
  launch:   { in: 'src/shells/launch.html', out: 'intro.html',       page: 'LaunchPage (welcome/create/restore/retry)' },
  wallet_sent: { in: 'src/shells/wallet_sent.html', out: 'wallet_sent.html', page: 'WalletSentPage' },
  scan:     { in: 'src/shells/scan.html',   out: 'scan.html',        page: 'ScanPage' },
  lock:     { in: 'src/shells/lock.html',   out: 'lock.html',        page: 'LockPage' },
  empty_detail: { in: 'src/shells/empty_detail.html', out: 'empty_detail.html', page: 'EmptyDetail' },
  call: { in: 'src/shells/call.html', out: 'call.html', page: 'CallPage' },
};

const keys = [...new Set(process.argv.slice(2).filter((x) => x !== '--check'))];
if (!keys.length || keys.includes('all')) keys.splice(0, keys.length, ...Object.keys(SHELLS));
{
  const unknown = keys.filter((key) => !SHELLS[key]);
  if (unknown.length) die(['unknown page: ' + unknown.join(', '), 'known: ' + Object.keys(SHELLS).join(', ')]);
}

/* ---- before the build: the files that other scripts make are there and new enough ---- */
const BUNDLE_REL = 'src/demo/spixi.iife.js';
const STRINGS_REL = 'src/demo/strings.iife.js';
function readGenerated(rel, script) {
  try { return readFileSync(join(root, rel), 'utf8'); } catch { return die([rel + ' is missing.', 'Fix: node scripts/' + script]); }
}

/** The names that the bundle exports: its generated line `window.Spixi = { a: a, … };`. */
function readBundleExports() {
  const maps = [...readGenerated(BUNDLE_REL, 'build-demo-bundle.mjs').matchAll(/window\.Spixi\s*=\s*\{([^{}]*)\}/g)];
  const names = maps.length ? maps[maps.length - 1][1].split(',').map((part) => part.split(':')[0].trim()).filter((n) => /^[A-Za-z_$][\w$]*$/.test(n)) : [];
  if (!names.length) die(['no export map in ' + BUNDLE_REL, 'Fix: node scripts/build-demo-bundle.mjs']);
  return new Set(names);
}

/** The names that a page takes from the bundle, or null when a `const { … } = window.Spixi` has a form that is not read here. */
function bundleNamesOf(name, html) {
  const names = new Set();
  const code = reading(name, () => stripHtml(html));
  for (const m of code.matchAll(/(?:const|let|var)\s*\{([^{}]*)\}\s*=\s*window\.Spixi\b/g)) {
    for (const entry of m[1].split(',').map((x) => x.trim())) {
      if (!entry || entry.startsWith('...')) continue;
      const name = entry.split(/[:=]/)[0].trim();
      if (!/^[A-Za-z_$][\w$]*$/.test(name)) return null;
      names.add(name);
    }
  }
  for (const m of code.matchAll(/window\.Spixi\.([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  return names;
}

{
  /* A name that the bundle does not export is `undefined` in the page, and the first call throws before the page shows
     anything: a blank screen. All pages are checked, also when only some are built, because they share one bundle. */
  const exposed = readBundleExports();
  const problems = [];
  for (const key of Object.keys(SHELLS)) {
    const src = readFileSync(join(root, SHELLS[key].in), 'utf8');
    if (!src.includes('spixi.iife.js')) continue;
    const used = bundleNamesOf(SHELLS[key].in, src);
    if (!used) { console.warn('  ! ' + SHELLS[key].in + ': its window.Spixi destructure cannot be read, so its names are not checked'); continue; }
    const missing = [...used].filter((name) => !exposed.has(name));
    if (missing.length) problems.push(SHELLS[key].in + '  →  ' + missing.join(', '));
  }
  if (problems.length) die(['these pages take names that ' + BUNDLE_REL + ' does not export:', ...problems, 'Fix: node scripts/build-demo-bundle.mjs, then this script again.']);

  /* The strings file also sets the language of the document, which every date and time is formatted by. An old file without
     it would show translated words with English dates, and nothing else would tell. */
  if (!/setDocLang/.test(readGenerated(STRINGS_REL, 'build-strings-iife.mjs'))) die([STRINGS_REL + ' does not set the language of the document.', 'Fix: node scripts/build-strings-iife.mjs']);

  /* The boot guard below reads one custom property of each of these sheets to see that the sheet was loaded. */
  for (const [rel, token] of [['src/styles/tokens.css', '--spacing-16'], ['src/styles/base.css', '--spixi-base-css']]) {
    const css = reading(rel, () => stripCss(readFileSync(join(root, rel), 'utf8')));
    if (!css.split(/[\s;{]/).some((word) => word === token + ':' || word === token)) {
      die([rel + ' does not define ' + token + ', which the boot guard reads.', 'Keep ' + token + ', or change the guard in scripts/build-shells.mjs.']);
    }
  }
  console.log('  · checked before the build: the bundle exports every name that a page takes, the strings file sets the language, the boot guard finds its two properties');

  const bundleMs = statSync(join(root, BUNDLE_REL)).mtimeMs;
  const newest = Math.max(...['src/components', 'src/bridge'].flatMap((dir) => readdirSync(join(root, dir))
    .filter((f) => f.endsWith('.js') && !f.endsWith('.iife.js')).map((f) => statSync(join(root, dir, f)).mtimeMs)));
  if (newest > bundleMs) console.warn('  ! a component or bridge source is newer than ' + BUNDLE_REL + ': run build-demo-bundle.mjs first');
}

/* ---- the build, in memory ---- */
const built = new Map();   // the name of each file below OUT_DIR → its text

/* The shared files. Each page links them instead of holding a copy: a page is read, translated and encoded again every time
   it opens, and the time for that grows with its size. Everything else of a page stays inside it. */
const EXTERNALS = [
  { src: 'src/demo/spixi.iife.js',        out: 'spixi.bundle.js',       ref: '../demo/spixi.iife.js' },
  { src: 'src/demo/strings.iife.js',      out: 'spixi.strings.js',      ref: '../demo/strings.iife.js' },
  { src: 'src/components/icons.iife.js',  out: 'spixi.icons.js',        ref: '../components/icons.iife.js' },
  { src: 'src/styles/tokens.css',         out: 'spixi.tokens.css',      ref: '../styles/tokens.css',      css: true },
  { src: 'src/styles/base.css',           out: 'spixi.base.css',        ref: '../styles/base.css',        css: true },
  { src: 'src/styles/chat-pattern.css',   out: 'spixi.chat-pattern.css', ref: '../styles/chat-pattern.css', css: true },
  { src: 'src/styles/agent.css',          out: 'spixi.agent.css',       ref: '../styles/agent.css',       css: true },
];
for (const e of EXTERNALS) {
  const abs = join(root, e.src), body = readFileSync(abs, 'utf8');
  built.set(e.out, e.css ? inlineFonts(body, dirname(abs)) : body);
}
const externalMap = new Map(EXTERNALS.map((e) => [e.ref, e.out]));

/** The script that says on the screen which shared file did not load. Without it a missing file is a blank or unstyled page.
 *  A page is asked only for the files that it links, in the order in which they load, so the first cause is named first.
 *  The message is set as text, never as HTML. */
function bootGuard(html) {
  const style = (token) => '!getComputedStyle(document.documentElement).getPropertyValue("' + token + '").trim()';
  const missing = [['spixi.icons.js', '!window.SpixiIcons'], ['spixi.strings.js', '!window.SpixiStrings'], ['spixi.bundle.js', '!window.Spixi'],
    ['spixi.tokens.css', style('--spacing-16')], ['spixi.base.css', style('--spixi-base-css')]]
    .filter(([file]) => html.includes('="' + file + '"')).map(([file, test]) => test + '&&"' + file + '"');
  if (!missing.length) return '';
  return '<script>(function(){var m=[' + missing.join(',') + '].filter(Boolean);if(!m.length)return;'
    + 'console.error("SPIXI: shared asset did not load: "+m.join(", "));'
    + 'var r=document.documentElement,b=document.createElement("body"),p=document.createElement("pre");'
    + 'p.style.cssText="margin:0;padding:24px;font:13px/1.5 monospace;color:#f66;background:#13171b";'
    + 'p.textContent="Spixi could not load: "+m.join(", ")+"\\n\\nThe shell and its shared assets must sit in the '
    + 'SAME folder.\\nRe-run: node scripts/build-shells.mjs";'
    + 'while(r.firstChild)r.removeChild(r.firstChild);b.appendChild(p);r.appendChild(b);})();</script>\n';
}

for (const key of keys) {
  const s = SHELLS[key];
  const html = inlineHtml(join(root, s.in), { device: true, strict: true, external: externalMap });
  built.set(s.out, html.replace(/<\/body>/i, () => bootGuard(html) + '</body>'));
}

/* ---- without the comments, and proved ---- */
for (const [name, source] of built) {
  const text = reading(name, () => stripComments(name, source)), diff = codeDiff(name, source, text);
  if (diff) die([name + ': taking out the comments changed the code.', 'before: ' + diff.base, 'after:  ' + diff.head]);
  built.set(name, text);
}

/* The flag font for Windows, which has no flags in its own fonts; flags.js loads it only there. It is a script with a data:
   address, because a page that is opened from a file may not fetch a font file. */
const FLAG_FONT = 'TwemojiCountryFlags';
built.set('fonts/' + FLAG_FONT + '.js', '/* Country flags of Twemoji, CC-BY 4.0: licenses/twemoji-country-flags.CC-BY-4.0.txt */\n'
  + "window.__spixiFlagFont = 'data:font/woff2;base64," + readFileSync(join(root, 'src', 'assets', 'fonts', FLAG_FONT + '.woff2')).toString('base64') + "';\n");

/* ---- compared with the disk, or written ---- */
/** The offset of a half of a surrogate pair that stands alone, or -1. */
const firstLoneSurrogate = (text) => text.search(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/);
for (const [name, text] of built) {
  if (text.includes('\0')) die([name + ': generated output contains a NUL byte at ' + text.indexOf('\0') + '. Look at the source first.']);
  if (firstLoneSurrogate(text) !== -1) die([name + ': generated output contains a lone surrogate at ' + firstLoneSurrogate(text) + '. Look at the source first.']);
}

if (CHECK) {
  const stale = [];
  for (const [name, text] of built) {
    const path = join(OUT_DIR, name);
    if (!existsSync(path)) stale.push(name + ' is missing');
    else if (readFileSync(path, 'utf8') !== text) stale.push(name + ' differs from a fresh build');
  }
  if (stale.length) die(['--check: the built files are old:', ...stale, 'Fix: node scripts/build-demo-bundle.mjs, then node scripts/build-shells.mjs']);
  console.log('build-shells --check: every generated artifact matches a fresh build ✓ (' + built.size + ' files, no comments but the notices of others)');
} else {
  mkdirSync(join(OUT_DIR, 'fonts'), { recursive: true });
  for (const [name, text] of built) {
    const path = join(OUT_DIR, name);
    writeFileSync(path, text);
    if (readFileSync(path, 'utf8') !== text) throw new Error(path + ': SHORT WRITE, the file on the disk is not what was written');
    console.log('  ✓ ' + name.padEnd(30) + (text.length / 1024).toFixed(0).padStart(5) + ' KB');
  }
  console.log('\n' + built.size + ' files written to Spixi/Resources/Raw/html');
}

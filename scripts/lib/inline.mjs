/* Shared HTML inliner (factored from build-test-shells.mjs, DECISIONS #176).
 * Produces a SELF-CONTAINED single-file HTML: <link rel=stylesheet> → <style>,
 * <script src> → <script>, @font-face url() → base64 data: URI, and a device
 * override that neutralizes the demos' phone-frame chrome so the shell fills the
 * WebView. Used by build-shells.mjs (production shells) and build-test-shells.mjs.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname, basename } from 'node:path';
import { linkPageStyles } from './page-styles.mjs';

const FONT_MIME = { woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf' };

/* ★ Gate row O-37 — a source spliced INTO a <script> or <style> block must not be able to
 * close it. The HTML tokenizer ends a script block at the first `</script` and a style
 * block at the first `</style`, wherever the sequence sits — inside a JS string, a CSS
 * url(), or a comment. A source that carried one would end the block early, and the rest
 * of that file would be parsed as MARKUP. The inliner reads generated files, so the day a
 * generator emits such a sequence the shell breaks in a way no gate here reads.
 *
 * The break is one backslash before the slash, and the VALUE does not change:
 *   · in a JS string or template literal, '\/' is '/';
 *   · in a JS regular expression, '\/' is the escaped '/' the syntax already asks for;
 *   · in a CSS string or url(), '\/' is '/';
 *   · in a comment nothing is read at all.
 * Only the tokenizer sees a difference, which is the whole point.
 * ⚠ The one JS shape this WOULD change is the operator sequence `a < /script/` (a
 * less-than beside a regular expression). No source in this tree holds it, and a shell
 * built from one would fail its own boot, not ship a silent hole.
 *
 * No file the inliner reads today carries either sequence, so the built shells are
 * byte-identical. This exists to keep that true. */
const breakScriptEnd = (js) => String(js).replace(/<\/(script)/gi, (m, tag) => '<\\/' + tag);
const breakStyleEnd = (css) => String(css).replace(/<\/(style)/gi, (m, tag) => '<\\/' + tag);

/** Inline @font-face url(...) refs in a CSS string as base64 data: URIs. */
export function inlineFonts(css, cssDir) {
  return css.replace(/url\(\s*(['"]?)([^'")]+\.(woff2|woff|ttf|otf))\1\s*\)/gi, (m, q, relPath, ext) => {
    try {
      const abs = resolve(cssDir, relPath);
      const b64 = readFileSync(abs).toString('base64');
      return `url(data:${FONT_MIME[ext.toLowerCase()]};base64,${b64})`;
    } catch {
      console.warn(`  ! font not found, left as-is: ${relPath}`);
      return m;
    }
  });
}

/* Device override: the demos wrap the shell in a fixed phone mockup for desktop
 * viewing. On a real device we want it to fill the screen, so hide the demo
 * chrome and expand the (first) phone frame to the full viewport. */
const DEVICE_CSS =
  '<style data-device>' +
  'html,body{margin:0!important;padding:0!important;height:100%!important;overflow:hidden!important}' +
  /* ★★ B4/B5 (office walk #1084 = #1083 F8/F9): the device ground was `html,body{background:…!important}` for
     EVERY shell — it beat call.html's own see-through desktop rule (#1080), so the desktop ring dimmed a SOLID
     light page instead of the app, and the minimised call card sat on a square. A shell that owns its ground
     opts out with <html data-device-bg="own"> (call.html only). Measured in Chromium on the built shell. */
  'html:not([data-device-bg="own"]),html:not([data-device-bg="own"]) body{background:var(--surface-screen)!important}' +
  '.demo-toolbar,.demo-caption,.statusbar{display:none!important}' +
  '.demo-frames{display:block!important;margin:0!important;gap:0!important;flex-wrap:nowrap!important}' +
  '.demo-phone{width:100vw!important;height:100vh!important;max-width:none!important;border:0!important;border-radius:0!important;box-shadow:none!important}' +
  '</style>';

/**
 * Inline one HTML file into a self-contained string.
 *
 * ★ #345 EXTERNALS. `opts.external` is a Map of source href → sibling filename.
 * A ref in that map is NOT inlined; it is rewritten to the sibling name and the
 * caller writes that file next to the shell. This exists because of a MEASURED
 * cost: on Android every screen open reads the whole shell, runs a localize pass
 * over it and base64-encodes it into a data: URL, and that cost is LINEAR in file
 * size (measured on a Galaxy A52: empty_detail 222 KB = 16 ms · index 1625 KB =
 * 114 ms · chat 2019 KB = 172 ms, i.e. ~0.08 ms/KB). The shared bundle, strings,
 * icons and base CSS are ~1.3 MB of that, duplicated into all 22 shells — 26 MB of
 * identical bytes re-read and re-encoded on every single navigation.
 * Relative refs resolve because Android loads the document with a BaseUrl
 * (loadDataWithBaseURL), and iOS/Windows load from a directory that already holds
 * sibling assets — the `images/` folder has shipped this way since #176.
 *
 * @param {string} inPath absolute path to the source HTML
 * @param {object} [opts] { device=true, strict=true, external=Map }
 * @param {function} [opts.onSource] P-09 (contract-perflean § 3.2): called as onSource(absPath, kind) for
 *   the entry template ('entry') and for every file this call INLINES ('css' / 'js'), in read order.
 *   Report only — it changes no output byte. build-shells --check re-reads each path for its carrier gate.
 * @returns {string} self-contained HTML
 */
export function inlineHtml(inPath, opts = {}) {
  const { device = true, strict = true, external = new Map() } = opts;
  const onSource = typeof opts.onSource === 'function' ? opts.onSource : null;   // P-09: the source accounting hook
  const externalNames = new Set(external.values());
  const htmlDir = dirname(inPath);
  let html = readFileSync(inPath, 'utf8');
  if (onSource) onSource(inPath, 'entry');
  if (basename(htmlDir) === 'shells') html = linkPageStyles(html, basename(inPath));

  // 1. drop <link rel="preload" ... as="font" ...> (fonts get inlined into CSS)
  html = html.replace(/^[ \t]*<link\s+rel=["']preload["'][^>]*as=["']font["'][^>]*>\s*$/gim, '');

  // 2. <link rel="stylesheet" href="X"> → <style>…</style> (fonts inlined)
  html = html.replace(/<link\s+rel=["']stylesheet["']\s+href=["']([^"']+)["']\s*\/?>/gi, (m, href) => {
    if (external.has(href)) return `<link rel="stylesheet" href="${external.get(href)}">`;
    const cssPath = resolve(htmlDir, href);
    let css = readFileSync(cssPath, 'utf8');
    if (onSource) onSource(cssPath, 'css');
    css = inlineFonts(css, dirname(cssPath));
    return `<style data-src="${href}">\n${breakStyleEnd(css)}\n</style>`;
  });

  // 3. <script src="Y"></script> → <script>…</script>
  html = html.replace(/<script\s+src=["']([^"']+)["']\s*>\s*<\/script>/gi, (m, src) => {
    // An external stays a REAL <script src>. It must keep its document order and
    // must NOT be defer/async: the shells destructure window.Spixi in a following
    // inline script, so the bundle has to have executed by then.
    if (external.has(src)) return `<script src="${external.get(src)}"></script>`;
    const jsPath = resolve(htmlDir, src);
    const js = readFileSync(jsPath, 'utf8');
    if (onSource) onSource(jsPath, 'js');
    return `<script data-src="${src}">\n${breakScriptEnd(js)}\n</script>`;
  });

  /* 3b. ★ #346 (review of #345) — CATCH THE SCRIPT TAGS STEP 3 CANNOT SEE.
     Step 3 matches only a bare `<script src="X"></script>`. A tag carrying any extra
     attribute — `<script defer src="…">`, `<script src="…" async>`, a type or a nonce —
     is not inlined, and step 5 then deletes every `<script …>…</script>` block BEFORE
     it scans for stray refs, so the miss is invisible. The build succeeds and ships a
     shell pointing at a path that does not exist beside it: a blank screen with no
     build error. Worse since #345, because the comment in step 3 tells the next author
     the bundle "must NOT be defer/async" — i.e. it names the one attribute that silently
     switches the gate off.
     Anything still carrying a src here is either a real miss or an external we just
     rewrote. Fail on the first, allow the second. */
  // Strip script BODIES but keep their opening tags, so a script tag built as a
  // STRING at runtime cannot false-positive. scan.html does exactly that: it injects
  // `<script src="js/html5-qrcode.min.js">` on demand, and that must stay a runtime
  // ref (the file is co-located, and a missing lib degrades to an honest 'denied' CTA).
  const tagsOnly = html.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>');
  /* `\ssrc=`, NOT `\bsrc=` — #346 review MAJOR-3. `-` is a non-word character, so `\b`
     matches inside `data-src=`, which is the attribute step 3 writes onto every script
     it successfully inlines. The gate therefore rejected the inliner's OWN output:
     `build-shells.mjs apps` and `build-shells.mjs payments` — both named in this
     script's usage block — died with a message blaming an attribute that was not
     there. Requiring whitespace before `src` matches the real attribute and not a
     suffix of another one. */
  const unhandled = [...tagsOnly.matchAll(/<script\b([^>]*\ssrc=["']([^"']+)["'][^>]*)>/gi)]
    .map((m) => m[2])
    .filter((u) => !/^(data:|https?:|\/\/)/.test(u))
    .filter((u) => !externalNames.has(u));
  if (unhandled.length) {
    const msg = `<script src> not inlined — the tag carries an extra attribute `
      + `(defer/async/type/nonce), which the inliner does not handle: `
      + `${JSON.stringify([...new Set(unhandled)])}`;
    if (strict) throw new Error(msg);
    console.warn('  ! ' + msg);
  }

  // 4. device override
  if (device) html = html.replace(/<\/head>/i, DEVICE_CSS + '\n</head>');

  // 5. hard gate: no stray external/relative refs may remain in the DOCUMENT
  // chrome. Scan with the inlined <script>/<style> blocks removed, so neither
  // the `data-src="…"` provenance attrs nor JS/CSS string literals can
  // false-positive — only genuine un-inlined tag refs (a missed <img>, <link>,
  // <a href="../…">) survive. data:/#/ixian:/http are fine.
  const chrome = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '');
  const leftover = [...chrome.matchAll(/[\s"'<](?:href|src)=["']([^"']+)["']/gi)]
    .map((x) => x[1])
    .filter((u) => !/^(data:|#|ixian:|https?:|\/\/|mailto:|tel:)/.test(u))
    // #345: a declared external is an INTENDED sibling ref, not a missed inline.
    // The gate still catches everything else, which is the point of keeping it.
    .filter((u) => !externalNames.has(u));
  if (leftover.length) {
    const msg = `unresolved relative refs remain: ${JSON.stringify([...new Set(leftover)])}`;
    if (strict) throw new Error(msg);
    console.warn('  ! ' + msg);
  }

  return html;
}

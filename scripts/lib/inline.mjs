/* inline — one HTML file that holds its styles, scripts and fonts: how build-shells.mjs puts a page of the app together. */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { readPage } from '../quality/lib-pages.mjs';

const FONT_MIME = { woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf' };

/* A page ends a script at the first `</script` and a style at the first `</style`, also inside a string or a comment. So a
 * backslash goes before the slash of each one in the text that is put in. In a string, a regular expression or a url() the value
 * stays the same. */
const breakScriptEnd = (js) => String(js).replace(/<\/(script)/gi, (m, tag) => '<\\/' + tag);
const breakStyleEnd = (css) => String(css).replace(/<\/(style)/gi, (m, tag) => '<\\/' + tag);

/** A style sheet with its fonts inside, as data: addresses. */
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

/* A page that is made for a demo draws a phone round itself. In the app it fills the window. */
const DEVICE_CSS =
  '<style data-device>' +
  'html,body{margin:0!important;padding:0!important;height:100%!important;overflow:hidden!important}' +
  // a page that draws its own ground says so with data-device-bg="own": the call window is see-through on a computer
  'html:not([data-device-bg="own"]),html:not([data-device-bg="own"]) body{background:var(--surface-screen)!important}' +
  '.demo-toolbar,.demo-caption,.statusbar{display:none!important}' +
  '.demo-frames{display:block!important;margin:0!important;gap:0!important;flex-wrap:nowrap!important}' +
  '.demo-phone{width:100vw!important;height:100vh!important;max-width:none!important;border:0!important;border-radius:0!important;box-shadow:none!important}' +
  '</style>';

/**
 * @param {string} inPath absolute path of the source page
 * @param {object} [opts]
 * @param {boolean} [opts.device=true] fill the window (DEVICE_CSS)
 * @param {boolean} [opts.strict=true] throw when a relative address is left in the page; false = a warning
 * @param {Map} [opts.external] the address in the source → the name of a file beside the built page: these stay links
 * @returns {string} the page
 */
export function inlineHtml(inPath, opts = {}) {
  const { device = true, strict = true, external = new Map() } = opts;
  const externalNames = new Set(external.values());
  const htmlDir = dirname(inPath);
  let html = readFileSync(inPath, 'utf8');

  // 1. no preload of a font: the fonts are in the styles
  html = html.replace(/^[ \t]*<link\s+rel=["']preload["'][^>]*as=["']font["'][^>]*>\s*$/gim, '');

  // 2. the styles
  html = html.replace(/<link\s+rel=["']stylesheet["']\s+href=["']([^"']+)["']\s*\/?>/gi, (m, href) => {
    if (external.has(href)) return `<link rel="stylesheet" href="${external.get(href)}">`;
    const cssPath = resolve(htmlDir, href);
    const css = inlineFonts(readFileSync(cssPath, 'utf8'), dirname(cssPath));
    return `<style data-src="${href}">\n${breakStyleEnd(css)}\n</style>`;
  });

  // 3. the scripts. A linked one gets no defer and no async: the script after it takes window.Spixi at once
  html = html.replace(/<script\s+src=["']([^"']+)["']\s*>\s*<\/script>/gi, (m, src) => {
    if (external.has(src)) return `<script src="${external.get(src)}"></script>`;
    return `<script data-src="${src}">\n${breakScriptEnd(readFileSync(resolve(htmlDir, src), 'utf8'))}\n</script>`;
  });

  // 4. the window
  if (device) html = html.replace(/<\/head>/i, () => DEVICE_CSS + '\n</head>');

  /* 5. nothing may be left that points at the source tree: a picture, a link, a script tag with one more attribute (step 3 reads
     only the plain form). Read in the tags alone, so that an address inside a script or a style does not count. */
  const tags = readPage(html).parts.filter((part) => part.kind === 'markup').map((part) => part.text).join('');
  const leftover = [...tags.matchAll(/[\s"'<](?:href|src)=["']([^"']+)["']/gi)]
    .map((x) => x[1])
    .filter((u) => !/^(data:|#|ixian:|https?:|\/\/|mailto:|tel:)/.test(u))
    .filter((u) => !externalNames.has(u));
  if (leftover.length) {
    const msg = `unresolved relative refs remain (a script tag with one more attribute is not inlined): ${JSON.stringify([...new Set(leftover)])}`;
    if (strict) throw new Error(msg);
    console.warn('  ! ' + msg);
  }

  return html;
}

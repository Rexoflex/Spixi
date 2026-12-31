/* The look of these sheets reaches no other sheet, and each page that opens one has its stylesheet. A SOURCE pin; LIMITS: it reads the selectors
 * of soft-sheet.css and the links of the pages; what a page looks like is in render.mjs (by hand). */
import { linkPageStyles } from '../lib/page-styles.mjs';
export default async function ({ ok, root, join, readFileSync, stripCssComments }) {
  const J = JSON.stringify, row = (id, text, r) => ok(Object.values(r).every((v) => v === true), 'lastpolish (' + id + '): ' + text + ' — ' + J(r));
  const read = (p) => readFileSync(join(root, p), 'utf8'), css = stripCssComments(read('src/styles/components/soft-sheet.css'));
  const sels = [...css.replace(/@(media|supports)[^{]*\{/g, '').matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(/,(?![^(]*\))/)).map((x) => x.trim()).filter(Boolean);
  const own = /\.c-(sheet--soft|soft-sheet__|addr\b|addr__|settings__ignored)/, tokens = [':root', '[data-theme="dark"]'];
  const stray = sels.filter((x) => !own.test(x) && !tokens.includes(x));
  const vars = [...css.matchAll(/(?:^|\n)(?::root|\[data-theme="dark"\]) \{([^}]*)\}/g)].flatMap((m) => [...m[1].matchAll(/(--[\w-]+):/g)].map((x) => x[1]));
  row('D1', 'each rule of soft-sheet.css names a class of these sheets, and its tokens have names of their own', { some: sels.length > 40, stray: stray.length === 0 || stray.join(' · '), vars: vars.length > 5 && vars.every((v) => v.startsWith('--soft-')) });
  const users = {}; for (const f of ['wallet-receive', 'wallet-shell', 'settings-shell', 'soft-sheet']) { const t = read('src/components/' + f + '.js'); users[f] = (t.match(/openSoftSheet\(\{/g) || []).length; }
  row('D2', 'three sheets have the look: the address, a payment, "Missing a payment?"', { receive: users['wallet-receive'] === 1, shell: users['wallet-shell'] === 2, settings: users['settings-shell'] === 0 });
  const built = { 'home.html': 'index.html' }, r = {}, NEED = { 'home.html': ['soft-sheet'], 'contact_details.html': ['soft-sheet'], 'settings.html': ['empty-state', 'soft-sheet'], 'wallet_sent.html': ['soft-sheet'] };
  for (const [page, names] of Object.entries(NEED)) {
    const html = read('Spixi/Resources/Raw/html/' + (built[page] || page)), order = [...html.matchAll(/<style data-src="\.\.\/styles\/components\/([\w-]+)\.css">/g)].map((m) => m[1]);
    r[page] = names.every((n) => order.filter((x) => x === n).length === 1) && order.indexOf('soft-sheet') > Math.max(...['overlay', 'wallet-shell', 'wallet-receive', 'settings-shell'].map((n) => order.indexOf(n)));
    const src = read('src/shells/' + page), line = '<link rel="stylesheet" href="../styles/components/soft-sheet.css">', linked = linkPageStyles(src, page);
    r[page + ' again'] = linkPageStyles(linked, page) === linked && linked.split(line).length === 2;
  }
  row('D3', 'the pages that open these sheets have the stylesheet one time, after the stylesheets that it builds on; a page that links it itself stays as it is', r);
}

/* Stylesheets that the build links into a page, beside those that the page links itself: page → names in src/styles/components,
 * in the order of the cascade. They stand after the last component stylesheet of the page. A stylesheet that the page links
 * itself is left alone, so a line of this table can move into the page at any time: the built page is the same. */
export const PAGE_STYLES = {
  'home.html': ['soft-sheet'],
  'contact_details.html': ['soft-sheet'],
  'settings.html': ['empty-state', 'soft-sheet'],
  'wallet_sent.html': ['soft-sheet'],
};

/** The source text of a page with the links of the table. `file` is its name in src/shells. */
export function linkPageStyles(html, file) {
  const href = (name) => '../styles/components/' + name + '.css';
  const names = (PAGE_STYLES[file] || []).filter((n) => !html.includes('href="' + href(n) + '"'));
  if (!names.length) return html;
  const links = [...html.matchAll(/^<link rel="stylesheet" href="\.\.\/styles\/[^"]+">.*$/gm)];
  if (!links.length) throw new Error('page-styles: ' + file + ' links no stylesheet, so there is no place for ' + names.join(', '));
  const last = links[links.length - 1], at = last.index + last[0].length;
  return html.slice(0, at) + names.map((n) => '\n<link rel="stylesheet" href="' + href(n) + '">').join('') + html.slice(at);
}

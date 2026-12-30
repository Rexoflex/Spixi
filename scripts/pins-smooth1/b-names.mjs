/* One weight for the names of all lists, normal digits: the SOURCE style sheets, and the built ones where they are shared.
 *  (1) every name of a row or a card asks --row-title-weight (or --row-name-weight in Chats), and that is 500
 *  (2) what stays strong: titles, day heads, amounts, buttons, an unread chat, a sender in a group
 *  (3) digits of one width: one rule in base.css for what runs or is typed, the percent on a picture and the text of an agent beside it;
 *      no other rule asks for them, and no component and no page gives a class for them
 * LIMITS: source text: a weight that a script writes, or a new list with a name of another class, is not seen. Breaks: breaks.mjs. */
export default async function ({ ok, root, readFileSync, readdirSync, stripCssComments, join }) {
  const all = (o) => Object.values(o).every((x) => x === true), rep = (o) => (all(o) ? '' : ' — ' + JSON.stringify(o));
  const dir = join(root, 'src/styles/components'), css = {};
  for (const f of readdirSync(dir)) if (f.endsWith('.css')) css[f] = stripCssComments(readFileSync(join(dir, f), 'utf8'));
  for (const f of ['base.css', 'agent.css', 'tokens.css']) css[f] = stripCssComments(readFileSync(join(root, 'src/styles', f), 'utf8'));
  /* the last weight of exactly this selector; the art blocks at the end of a sheet count */
  const weight = (f, sel) => { let v = ''; for (const m of css[f].matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (m[1].split(',').map((x) => x.trim()).includes(sel)) { const w = /font-weight:\s*([^;]+)/.exec(m[2]); if (w) v = w[1].trim(); } return v; };
  const T = 'var(--row-title-weight)', r1 = {};
  for (const [f, n, t = T] of [['apps-item', 'app-item__name'], ['apps-discover', 'apps-discover__cardname'], ['settings-app', 'settings-links__label'], ['settings-app', 'settings-contrib__name'], ['settings-app', 'settings-contrib__credit-what'],
    ['contacts-shell', 'contacts__name'], ['contact-row', 'contact-row__name'], ['contact-request', 'contact-request__name'], ['file-tile', 'file-name'], ['message-menu', 'remove-contact__rowname'], ['channel-sheet', 'channels__name'],
    ['title-panel', 'titlepanel__name', 'var(--row-name-weight)'], ['chat-info', 'chat-info__member-name'], ['chat-info', 'chat-info__row-label'], ['shared-items', 'shared__row-title'], ['settings-screens', 'settings-security__tier-name'], ['settings-backup', 'settings-backup__inside-title'], ['settings-shell', 'settings__row-label']]) r1[n] = weight(f + '.css', '.c-' + n) === t;
  const tok = (n) => (new RegExp('--' + n + ':\\s*([^;]+);').exec(css['tokens.css']) || [])[1];
  r1.payments = weight('txlist-item.css', '.c-txlist-item__name') === 'var(--tx-name-weight)' && tok('tx-name-weight') === T; r1.chats = weight('chatlist-item.css', '.c-chatlist-item__name') === 'var(--row-name-weight)';
  r1.is500 = tok('row-title-weight') === 'var(--font-weight-medium, 500)' && tok('row-name-weight') === 'var(--font-weight-medium, 500)' && tok('font-weight-medium') === '500' && css['tokens.css'].split('--row-title-weight:').length === 2;
  ok(all(r1), '★ smooth1 names: the name of a row or a card has the weight 500 in Wallet, Apps, Contacts, Downloads, About, How to use, Chat info and the windows, as in Chats and Account' + rep(r1));

  const B = 'var(--font-weight-semibold)', r2 = {};
  for (const [f, n] of [['topbar', 'topbar__title'], ['wallet-shell', 'wallet-day'], ['wallet-shell', 'txsheet__title'], ['txlist-item', 'txlist-item__amount'], ['button', 'button'], ['settings-app', 'settings-dl__day'], ['apps-discover', 'apps-discover__sectiontitle'], ['message-bubble', 'bubble__sender'], ['chat-info', 'chat-info__name']]) r2[n] = weight(f + '.css', '.c-' + n) === B;
  r2.unread = tok('row-name-weight-unread') === B && weight('chatlist-item.css', '.c-chatlist-item[data-unread] .c-excerpt__text') === B;
  ok(all(r2), '★ smooth1 names: titles, days, amounts, buttons, an unread chat and a sender stay strong' + rep(r2));

  const r3 = {}, ask = /tabular-nums|"tnum"|'tnum'/, has = Object.keys(css).filter((f) => ask.test(css[f])).sort();
  r3.where = has.join() === 'agent.css,base.css,media-bubble.css'; r3.once = css['base.css'].split('tabular-nums').length === 2 && !/tnum/.test(css['base.css']);
  const rule = (/([^{}]+)\{ font-variant-numeric: tabular-nums; \}/.exec(css['base.css']) || ['', ''])[1].split(',').map((x) => x.trim()).sort().join();
  r3.runs = rule === '.c-amount__row,.c-callbar__state,.c-callscreen__state,.c-composer__counter,.c-composer__rec-hint,.c-composer__rec-time,.c-fbubble[data-state="progress"] .c-fbubble__meta,.c-scanprog__pct,.c-scanring__label,.c-settings-appearance__val,.c-tipsheet__custom,.c-voice__time';
  const cj = readdirSync(join(root, 'src/components')).filter((f) => f.endsWith('.js')), js = Object.fromEntries(cj.map((f) => [f, readFileSync(join(root, 'src/components', f), 'utf8')])), text = Object.values(js).join('\n');
  r3.each = rule.split(',').every((c) => new RegExp("[' ]" + c.split('.').pop() + "[' ]").test(text));
  r3.noClass = !/u-tabular/.test(text) && !/u-tabular/.test(readdirSync(join(root, 'src/shells')).filter((f) => f.endsWith('.html')).map((f) => readFileSync(join(root, 'src/shells', f), 'utf8')).join('\n')) && !/u-tabular/.test(Object.values(css).join('\n'));
  r3.built = readFileSync(join(root, 'Spixi/Resources/Raw/html/spixi.base.css'), 'utf8').includes('.c-voice__time') && !readFileSync(join(root, 'Spixi/Resources/Raw/html/spixi.base.css'), 'utf8').includes('u-tabular');
  ok(all(r3), '★ smooth1 digits: digits of one width only where a number runs or is typed, by one rule' + rep(r3));
}

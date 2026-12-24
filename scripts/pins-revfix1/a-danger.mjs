/* ==== revfix1 a-danger — the texts of Delete account say what the wipe does, in all 14 languages (TEXT; the packaged dictionary is executed) ====
 * The app loads Spixi/Resources/Raw/html/spixi.strings.js; the module runs that file and reads the dictionaries it gives.
 *   d1 wallet  — deleteAccountSub and deleteAccountBody of every language hold that language's word for "wallet" (a stem that covers its case
 *                forms), and the stem stands in the language's own `wallet` (the tab). Named exception: es-co, whose tab says "Monedero" and whose
 *                two texts say "billetera" (both words are used all over that file).
 *   d2 kept    — in it, id, lt, cn, ja no text of the three keys holds a phrase that the old texts used for "is kept"; the title does not
 *                ask about the account's DATA.
 *   d3 chain   — for the three keys the packaged text = src/strings/<code>.json = <code>.js = the draft (the source, 13 languages) = the demo file.
 *   d4 English — the three English texts are the ones that the 13 translations were read against. RED BY DESIGN when the English changes: that is the
 *                fault of this batch (the English changed, five translations did not). Read all 13 again, then put the new English here.
 *   d5 older   — no dictionary text of a language is an OLDER English text of its key that says another thing than today's (the table OLDER, from git log).
 *   d6 back    — none of the 40 texts with a wrong meaning that this batch replaced stands again under its key (old-texts.json: the packaged
 *                dictionary and Spixi/Resources/Raw/lang/<code>.txt).
 * LIMITS: text only: a new wrong sentence that holds the word for wallet and no listed phrase is green; d2 knows
 *   "is kept" in five languages only; whether the C# wipe removes all that the text names is the review's check. d3 compares the three keys only, d5
 *   does not cover the native files, d6 looks at a native id in its own file and not at the dictionary keys that build-locales fills from it.
 * Deliberate breaks (#802): scripts/pins-revfix1/breaks-a.mjs. */
import { pathToFileURL } from 'node:url';

const KEYS = ['deleteAccountTitle', 'deleteAccountSub', 'deleteAccountBody'];
const WALLET = { 'en-us': 'wallet', 'it-it': 'portafogli', 'id-id': 'dompet', 'lt-lt': 'pinigin', 'cn-cn': '钱包', 'ja-jp': 'ウォレット', 'de-de': 'wallet', 'es-co': 'billetera',
  'fr-fr': 'portefeuille', 'sr-sp': 'novčanik', 'sl-si': 'denarnic', 'ru-ru': 'кошел', 'pt-br': 'carteira', 'sq-al': 'portofol' };
const TAB = { ...WALLET, 'es-co': 'monedero' };
const KEPT = { 'it-it': ['resta', 'conservat'], 'id-id': ['tetap'], 'lt-lt': ['lieka', 'išliks'], 'cn-cn': ['保留'], 'ja-jp': ['残ります'] };
const DATA = { 'it-it': 'dati', 'id-id': 'data', 'lt-lt': 'duomen', 'cn-cn': '数据', 'ja-jp': 'データ' };
const EN = {
  deleteAccountTitle: 'Delete this account?',
  deleteAccountSub: 'Removes everything from this device: wallet, contacts, chats, files and settings.',
  deleteAccountBody: 'Your wallet, contacts, chat history, files and settings are removed from this device. Without your backup file AND your password nobody can recover the account. Spixi asks you to confirm with your PIN, then shows the welcome screen.',
};
const OLDER = {
  deleteAccount: ['Delete account data'], deleteAccountTitle: ['Delete account data?'],
  deleteAccountSub: ['Removes contacts, history and your avatar. Your wallet stays.'],
  deleteAccountBody: ['Contacts, chat history and your avatar are removed. Your wallet is kept. Spixi will ask you to confirm with your PIN.'],
  changePassword: ['Change wallet password'], paymentAuthSub: ['PIN or biometrics before anything is sent'],
  hintWalletTitle: ['Money like a message'], hintWalletBody2: ['Send IXI to a contact in a chat.'], slide3Title: ['Send money like you send a message.'],
};

export default async function ({ ok, root, readFileSync, join }) {
  const rd = (f) => String(readFileSync(join(root, f), 'utf8')).replace(/^\uFEFF/, '');
  const row = (id, text, bad) => ok(bad.length === 0, '★ revfix1 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad));
  const run = (f) => { const w = {}; new Function('window', 'document', rd(f))(w, undefined); return w.SpixiStrings; };
  const app = run('Spixi/Resources/Raw/html/spixi.strings.js'), demo = run('src/demo/strings.iife.js');
  const codes = Object.keys(WALLET), others = codes.filter((c) => c !== 'en-us');
  const dict = Object.fromEntries(codes.map((c) => [c, (c === 'en-us' ? app.enUS : app.locales[c]) || {}]));
  const low = (c, k) => String(dict[c][k] || '').toLowerCase();

  row('d1', 'the Delete account card and its confirm text name the wallet, by the word of the language\'s own wallet tab, in all ' + codes.length + ' languages (' + Object.keys(app.locales).length + ' + English in the packaged file)',
    [...(Object.keys(app.locales).sort().join() === [...others].sort().join() ? [] : ['languages']),
      ...codes.flatMap((c) => [...['deleteAccountSub', 'deleteAccountBody'].filter((k) => !low(c, k).includes(WALLET[c])).map((k) => c + ' ' + k), ...(low(c, 'wallet').includes(TAB[c]) ? [] : [c + ' tab'])])]);
  row('d2', 'it, id, lt, cn, ja: no text of the three keys says that the wallet is kept, and the title asks about the account, not about its data',
    Object.keys(KEPT).flatMap((c) => [...KEYS.filter((k) => !low(c, k) || KEPT[c].some((p) => low(c, k).includes(p))).map((k) => c + ' ' + k), ...(low(c, 'deleteAccountTitle').includes(DATA[c]) ? [c + ' data'] : [])]));

  const chain = [];
  for (const c of codes) {
    const js = (await import(pathToFileURL(join(root, 'src/strings/' + c + '.js')).href)).default;
    const same = { json: JSON.parse(rd('src/strings/' + c + '.json')), js, demo: c === 'en-us' ? demo.enUS : demo.locales[c] };
    if (c !== 'en-us') same.draft = JSON.parse(rd('src/strings/draft/' + c + '.json'));
    for (const [n, d] of Object.entries(same)) if (KEYS.some((k) => !d || d[k] !== dict[c][k])) chain.push(c + ' ' + n);
  }
  row('d3', 'the three texts are the same in the draft, the two built dictionaries, the demo file and the packaged file', chain);
  row('d4', 'the English texts are the ones that the 13 translations were read against (a new English text: read all 13 again, then change this pin)', KEYS.filter((k) => dict['en-us'][k] !== EN[k]));
  row('d5', 'no language shows an older English text that says another thing than today\'s', others.flatMap((c) => Object.keys(OLDER).filter((k) => !dict['en-us'][k] || OLDER[k].includes(dict[c][k])).map((k) => c + ' ' + k)));

  const old = JSON.parse(rd('scripts/pins-revfix1/old-texts.json'));
  const txt = {};
  const native = (c) => (txt[c] = txt[c] || Object.fromEntries(rd('Spixi/Resources/Raw/lang/' + c + '.txt').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith(';') && l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()])));
  row('d6', 'none of the ' + old.length + ' replaced texts stands again under its key', old.length === 40 ? old.filter(([c, where, k, t]) => { const now = (where === 'native' ? native(c) : dict[c])[k]; return !now || now === t; }).map(([c, , k]) => c + ' ' + k) : ['count']);
}

/* ==== texts1 a-texts — the danger texts that five languages showed in English, the own word for "ban" in seven languages, the parameters of every
 * changed text (TEXT; the packaged dictionary is executed, the lang files are read) ====
 *   t1 danger   — none of the 31 keys that it, id, lt, cn, ja showed in English shows the English text there again, case and punctuation apart (the packaged
 *                 spixi.strings.js).
 *   t2 native   — the five native texts of a file error and of the send error stand in all 13 languages, once, and are not the English.
 *   t3 ban      — in es, fr, ja, sr, id, lt, sl every ban text (four dictionary keys, seven native keys) holds the language's own word for "ban" and no
 *                 ban text holds the word that the same file uses for block. BLOCK is checked against the language's own `unblock`, so a new word there
 *                 is seen. `banBody` ("They won't be able to rejoin this group.") names no ban in English: only its block word is looked at.
 *   t4 values   — every text of changed.json has the same {…} parameters and the same tags as the English, each as often; a native text has no ".
 *                 The list is the one of the batch: its count is held (each entry one time), so a shorter list is red.
 * LIMITS: text only. A wrong translation that is not the English, holds the right ban word and keeps its parameters is green: the check
 *   for that is the reading, one writer and one fresh reader per language (DECISIONS #2921). Other keys that are the same as the English are not looked at.
 * Deliberate breaks (#802): scripts/pins-texts1/breaks-a.mjs. */
const COUNT = 385;
const FIVE = ['it-it', 'id-id', 'lt-lt', 'cn-cn', 'ja-jp'];
const DANGER = ['cancelInviteBody', 'cancelRequestBody', 'cancelRequestConfirm', 'cancelRequestTitle', 'contactRemoved', 'feePending', 'feeUnavailable', 'keepContactRequest',
  'leaveAndDelete', 'leaveAndRemove', 'leaveAndRemoveConfirm', 'leaveGroupBody', 'leaveGroupFailed', 'leaveGroupNote', 'leaveGroupsConfirmBody', 'leaveGroupsConfirmTitle',
  'leftGroupToast', 'noSharedGroupsRemovable', 'payRequestGone', 'payRequestTitle', 'removeBlockedInline', 'removeBlockedToast', 'removeContactFailed', 'removeHistoryFailed',
  'removeSheetBody', 'removeSheetTitle', 'requestRevoked', 'revokeRequestFailed', 'sendNoAnswer', 'sharedGroupsBlock', 'sharedGroupsReady'];
const NATIVE = ['intro-restore-file-error-title', 'intro-restore-file-selecterror-text', 'intro-restore-file-readerror-text', 'intro-restore-file-writeerror-text', 'wallet-error-balance-fee-text'];
const BAN_D = ['ban', 'banTitle', 'banFromGroup', 'banBody'];
const BAN_N = ['chat-context-ban-user', 'chat-modal-ban-title', 'chat-modal-ban-body', 'chat-modal-ban-ban-button', 'chat-modal-banned-title', 'chat-modal-banned-body', 'chat-banned'];
/* language: [the stems of the ban word, the stem of the block word], lower case */
const WORD = { 'es-co': [['vet'], 'bloque'], 'fr-fr': [['bann'], 'bloqu'], 'ja-jp': [['追放'], 'ブロック'], 'sr-sp': [['banuj', 'banova'], 'blokir'], 'id-id': [['cekal'], 'blokir'],
  'lt-lt': [['uždraus', 'uždraud'], 'blok'], 'sl-si': [['izobč'], 'blokir'] };

export default async function ({ ok, root, readFileSync, join }) {
  const rd = (f) => String(readFileSync(join(root, f), 'utf8')).replace(/^\uFEFF/, '');
  const row = (id, text, bad) => ok(bad.length === 0, '★ texts1 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad));
  const w = {}; new Function('window', 'document', rd('Spixi/Resources/Raw/html/spixi.strings.js'))(w, undefined);
  const app = w.SpixiStrings, en = app.enUS, dict = app.locales, langs = Object.keys(dict);
  const lines = (c) => rd('Spixi/Resources/Raw/lang/' + c + '.txt').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith(';') && l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]);
  const raw = Object.fromEntries(['en-us', ...langs].map((c) => [c, lines(c)])), native = Object.fromEntries(Object.entries(raw).map(([c, l]) => [c, Object.fromEntries(l)]));
  const flat = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}{}]+/gu, ' ').trim(), same = (a, b) => !a || flat(a) === flat(b);

  row('t1', 'it, id, lt, cn, ja: none of the ' + DANGER.length + ' danger texts is missing or English', FIVE.flatMap((c) => DANGER.filter((k) => !en[k] || same(dict[c][k], en[k])).map((k) => c + ' ' + k)));
  row('t2', 'the ' + NATIVE.length + ' native error texts stand once in each of the ' + langs.length + ' languages and are not English', [...(langs.length === 13 ? [] : ['languages']),
    ...langs.flatMap((c) => NATIVE.filter((k) => !native['en-us'][k] || same(native[c][k], native['en-us'][k]) || raw[c].filter(([i]) => i === k).length !== 1).map((k) => c + ' ' + k))]);

  row('t3', 'every ban text of ' + Object.keys(WORD).length + ' languages holds the language\'s own word for ban and never its word for block', Object.entries(WORD).flatMap(([c, [ban, block]]) => {
    const texts = [...BAN_D.map((k) => [k, dict[c][k]]), ...BAN_N.map((k) => [k, native[c][k]])].map(([k, t]) => [k, String(t || '').toLowerCase()]);
    return [...(String(dict[c].unblock).toLowerCase().includes(block) ? [] : [c + ' unblock']),
      ...texts.filter(([k, t]) => !t || (k !== 'banBody' && !ban.some((s) => t.includes(s)))).map(([k]) => c + ' ' + k + ' no ban word'), ...texts.filter(([, t]) => t.includes(block)).map(([k]) => c + ' ' + k + ' block word')];
  }));

  const list = JSON.parse(rd('scripts/pins-texts1/changed.json')), marks = (t) => JSON.stringify([...(t.match(/\{[^}]*\}/g) || []), ...(t.match(/<[^>]*>/g) || [])].sort());
  row('t4', 'the ' + COUNT + ' changed texts have the parameters and the tags of the English', [...(new Set(list.map(String)).size === COUNT && list.length === COUNT ? [] : ['count ' + list.length + ' of ' + new Set(list.map(String)).size]), ...list.filter(([c, where, k]) => {
    const e = (where === 'native' ? native['en-us'] : en)[k], t = (where === 'native' ? native[c] : dict[c])[k];
    return !e || !t || marks(e) !== marks(t) || (where === 'native' && t.includes('"'));
  }).map(([c, , k]) => c + ' ' + k)]);
}

/* ==== pushoff b-avatar — the group avatar value: no value another user sends becomes a picture address ====
 * The read (the batch's avatar report): every avatar argument that SingleChatPage.xaml.cs sends to the chat page is "", a placeholder
 * name, a `data:image/…;base64` text that C# encodes itself (Utils.imageToDataUri), or C#'s own avatar path (getAvatarPath: the avatars
 * folder + the Base58 address + `_128.jpg`); a group row's picture goes through avatarForRow → setAvatarFor, which the shell checks with
 * AVATAR_URI_RE. This module holds both halves: the shell's check as BEHAVIOUR, the C# origin set as SOURCE TEXT.
 *
 * BEHAVIOUR (b1 – b4) on the BUILT Spixi/Resources/Raw/html/chat.html in jsdom, through the shell's own bridge entry
 * (executeUiCommand, every argument base64 — C#'s real path; C#'s order: onChatScreenReady, setChatMode, clearMessages,
 * setAvatarFor, the rows, messagesDone, onChatScreenLoaded). A GROUP chat (setChatMode type 1) with two senders A and B, four
 * received rows (A, B, A, B: each is the first of its run, so each draws its own gutter avatar). One fresh document per hostile
 * value. In it: setAvatarFor(A, <hostile>) and setAvatarFor(B, <a real 1x1 PNG>) BEFORE the rows, the rows carry "" as their
 * avatar argument; later setAvatarFor(B, <hostile>) over B's drawn picture. The ten hostile values: javascript:alert(1) ·
 * http://evil.example/a.png · https://evil.example/a.png · //evil.example/a.png · file:///data/data/x/a.png · data:text/html,<script>1</script> ·
 * data:image/svg+xml,<svg …/> · ../../x.png · x" onerror="1 · '><img src=x>; and 32 near misses of AVATAR_URI_RE, each one part away
 * from a valid value (see HOSTILE): the `^` (a remote head before a valid tail: caretBypass; a leading space / newline), the `$` (a bad
 * tail behind a valid head: dollarBypass), the media-type list (a base64 SVG, bmp, a parameter after the type), no `i` flag (the scheme,
 * the type, `;BASE64,` in capitals), `;base64,` missing or `;base64;`, the tail (empty; a quote, space, #, %, `-` and `_` apart; a newline inside
 * and at the end; `=` inside), the literal head (one character of `data:image/` … `;base64` replaced by another: slashAny,
 * colonAny, semiAny, letterAny (`daXa:`); deleted: colonDel, slashDel, semiDel, commaDel; an empty media type: typeEmpty) and a quote in the
 * tail (tailApos).
 *   b1 no leak     — per value: no img gets the value (or its distinctive part) as src — as an attribute, as the property, or as a
 *                    write the spy saw (img.src, setAttribute src / srcset) — no srcset anywhere, no inline style with a url() that
 *                    holds it, no attribute of any element holds it, and the only img src left in the document is the control PNG.
 *   b2 placeholder — per value: every row of sender A (whose value was refused) shows the fallback head: a `.c-avatar` with
 *                    `data-placeholder` and a numeric `data-hue`, content inside it (initials or the glyph), and no img.
 *   b3 control     — sender B's rows show the real PNG: an `img.c-avatar__img` in each row, its src attribute and its src property
 *                    equal to the PNG, no placeholder mark, and the spy saw the PNG written (so the pin cannot pass by drawing nothing).
 *                    Keys jpeg, webp, gif, tailChars (`+` and `/` in the tail), padding (`==`): in one more document, one sender each
 *                    with a VALID value of that part — what the expression must still ADMIT; a list or a class that lost it turns that key red.
 *   b4 repaint     — per value: setAvatarFor(B, <hostile>) over the drawn PNG drops it: B's rows are placeholders again and the
 *                    b1 sweep is clean after it (the in-place repaint writes nothing of the value).
 *
 * SOURCE TEXT (b5, b6) on the comment-stripped Spixi/Pages/Chat/SingleChatPage.xaml.cs:
 *   b5 avatarForRow — the body of `private string avatarForRow(string avatar, Address? sender)` (anchor: the signature stands once)
 *                    by SHA-256 of its comment-stripped, whitespace-collapsed text (`hash`); `Utils.sendUiCommand(this, "setAvatarFor",
 *                    address, avatar)` stands once, is the last statement before `return "";`, and is reached only after the guard
 *                    `if (string.IsNullOrEmpty(avatar) || !avatar.StartsWith("data:", StringComparison.Ordinal)) { return avatar; }`
 *                    that opens the body (`guardFirst`, `oneSend`, `sendShape`); `address` is `string address = sender.ToString();`,
 *                    assigned once (`addressIsSender`); `avatar` is the parameter, never assigned (`noAssign`).
 *   b6 row block   — the text from the line `prefix = "addThem";` to the line `avatar = avatarForRow(avatar, resolvedSender);`
 *                    inclusive (each anchor stands once: `anchors`) by SHA-256 of the same normal form (`hash`); every assignment to
 *                    `avatar` inside it is one of the six forms the report names (`assignAllowed`): getAvatarPath(resolvedSender.ToString()),
 *                    getAvatarPath(friend.walletAddress.ToString()), the literal "img/spixiavatar.png", rowOnce!.once.once("avatar|" +
 *                    avatarKey, () => PhotoOpenRules.oneToOneRowAvatar(getAvatarPath(avatarKey), Utils.imageToDataUri)),
 *                    Utils.imageToDataUri(avatar), avatarForRow(avatar, resolvedSender); each of the six stands at least once
 *                    (`coversAll`); no `out` / `ref` / `++` of `avatar` (`noOutRef`); `avatarKey` is made from resolvedSender or
 *                    friend.walletAddress only (`keyDef`); and no assignment to `avatar` stands between its declaration
 *                    `string avatar = "";` and the block (`beforeBlock`: the bare identifier `avatar` does not stand in that gap at all,
 *                    so an `out avatar`, a tuple deconstruction, a plain assignment or a verbatim `@avatar` there are all seen: the test is
 *                    `/(?<![\w.])avatar(?!\w)/` on the comment-stripped gap).
 *
 * LIMITS. b5 and b6 are a source-text pin: they read text, not behaviour; they cannot see what the compiler sees (a preprocessor
 *   branch, a partial class elsewhere, an alias, an overload); they hold ONLY the two named blocks (avatarForRow's body and the avatar
 *   block of the row builder) and the declaration-to-block gap of `avatar`: a NEW avatar source outside those blocks (another method
 *   that calls sendUiCommand with "setAvatarFor" / "setAvatar" / "addContact" / "setSelfAvatar", or a later assignment to `avatar`
 *   after the block; a row push AFTER the held block that puts another value than `avatar` in the avatar position — the block holds how
 *   `avatar` is made, not that each later push passes it) is NOT seen by this pin. A block is found by anchors in the comment-stripped text (stripCode): avatarForRow by its signature
 *   (it must stand once and a `{` must follow it after whitespace only: an expression body `=> …;` or a member put between the
 *   signature and the brace gives an EMPTY extract and every b5 key red, never a pass), the row block by its two anchor lines (each once).
 *   The near misses of AVATAR_URI_RE SAMPLE its parts one at a time (the `^`, the `$`, the type list, the flags, the tail, one character of
 *   the literal head, one deletion of it); a COMBINATION of loosenings of the literal head (several characters made optional or `.` at
 *   once, a `'` together with another loosening) is not held beyond those samples. Such a combination can admit a relative text, and
 *   it can admit ANOTHER SCHEME or a host in front of `/<type>;base64,` (e.g. a head made `^[a-z]+:[a-z.]+\/` admits
 *   `http:evil.example/png;base64,AAAA`, which a URL parser resolves to a remote address) with every row here green: the shell rows do
 *   NOT hold that. What keeps such a value out end to end is C#'s guard, held by b5 (setAvatarFor is sent only for a value that starts
 *   with `data:`). The effect of such a value on a real WebView is not tested here.
 *   The gap key of b6 reads the comment-stripped text with the harness helper `stripCode`: an identifier written with a Unicode escape
 *   (`\u0061vatar`) is not read as `avatar`, and text after a comment token inside a quoted interpolation hole (`$"{"/*"}"`) is
 *   not seen (the helper is older than this batch). A write to `avatar` in the gap that stands before `if (!message.localSender)`
 *   would reach the avatar argument of OWN rows too (they skip the block's four branches; only the conversion and avatarForRow at its
 *   end run for them, and a value that does not start with `data:` passes both unchanged); a write between that line and the block is
 *   overwritten on every received-row branch of the block (each of its four branches and the null test assign `avatar`). The hashes hold the text, not what getAvatarPath, imageToDataUri, oneToOneRowAvatar or
 *   Core's LocalStorage do: those bodies are other files and other pins (the base answer: Base58 address in, local path or data: URI
 *   out). A hash is a tripwire: a deliberate change of a held block is re-based by reading the diff, never by copying the new hash.
 *   The behaviour rows hold setAvatarFor only. The shell does NOT check the row's own avatar argument (resolveAvatar), setAvatar or
 *   addContact (inherited from the fork point, recorded in the avatar report, not fixed here): the rows push "" there, as C# does,
 *   so this pin proves what the shell does with a hostile setAvatarFor and what C# may send, not that those three entries are safe.
 *   jsdom lays nothing out and decodes no image: an img with a bad src stays in the document (no error event, no fallback swap),
 *   so a leaked value is seen at its src; a real WebView would drop it to the gradient after the decode error. The spy sees
 *   writes through the img `src` / `srcset` property and setAttribute only; a markup-parsed img (innerHTML) and setAttributeNS are seen only
 *   as an END STATE (the sweep reads img src, [srcset], every attribute value, inline style). A stylesheet rule (<style> text,
 *   insertRule, a CSS file) is NOT seen at all. Only the chat shell's AVATAR_URI_RE is held (home.html and contact_new.html carry
 *   their own copy; no row here). Not covered: fetch / XHR, a real network request, an element that held the value and was removed again before the check
 *   (the spy still has its write), the other shells (home, contact_details, call).
 * WAITS: each document is pushed to only once the shell is READY (polled every 20 ms, at most 30 s): the window `load` ran,
 *   `ixian:onload` was sent, executeUiCommand and every handler the pin pushes are page functions, #messages exists. Not ready in
 *   30 s → ONE red row (`★ pushoff boot`) and the behaviour part returns. After the pushes the pin polls (at most 5 s) until the four
 *   rows stand with a gutter avatar, then waits two page animation frames (bounded at 1 s each). A throw inside one document is that
 *   value red in b1 / b2 / b4 and every key of b3, with the error in the row; the module never throws.
 * Deliberate breaks (#802): scripts/pins-pushoff/breaks-b.mjs — one edit each in a full copy of the tree. */
import { createHash } from 'node:crypto';

const T = '★ pushoff';
const T0 = 1699963440;   // 2023-11-14 12:04:00 UTC: the rows span 3 minutes, one local day in every zone
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const GROUP = '1ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopq';
const SENDER_A = '4JsLSmAF4yp3j1T5gcrAkiFF2fYJSe4XM7rJBngtPmPUw';
const SENDER_B = '3Tb8NcWq1mWc7NhY5vLbE3dPjx9TsGuA6rKeHnB2wQ7Vy';
/* [label, the value, the distinctive parts that must stand nowhere] — the labels are the failing keys of b1, b2, b4 */
const HOSTILE = [
  ['javascript', 'javascript:alert(1)', ['javascript:']],
  ['http', 'http://evil.example/a.png', ['evil.example']],
  ['https', 'https://evil.example/a.png', ['evil.example']],
  ['protocolRelative', '//evil.example/a.png', ['evil.example']],
  ['file', 'file:///data/data/x/a.png', ['data/data/x']],
  ['dataHtml', 'data:text/html,<script>1</script>', ['text/html', '<script>1']],
  ['dataSvg', "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>", ['svg+xml', 'w3.org/2000/svg']],
  ['dotdot', '../../x.png', ['../../x', 'x.png']],
  ['quoteAttr', 'x" onerror="1', ['onerror']],
  ['angle', "'><img src=x>", ["'><img", 'src=x']],
  /* near misses: each is ONE part of AVATAR_URI_RE away from a valid value. Each carries its own token (zq<n>y) as the distinctive part:
     the control PNG holds `data:image/png;base64,` itself, so that text cannot be a part. */
  ['caretBypass', 'https://evil.example/a.png#data:image/png;base64,ZQ1Y', ['evil.example', 'zq1y']],   // the `^`: a valid tail behind a remote head
  ['dollarBypass', 'data:image/png;base64,ZQ2Y" onerror="1', ['zq2y']],                                  // the `$`: a valid head behind a bad tail
  ['svgB64', 'data:image/svg+xml;base64,ZQ3Y', ['zq3y']],                                                // the media-type list: a base64 SVG
  ['bmp', 'data:image/bmp;base64,ZQ4Y', ['zq4y']],                                                       // the list: a type outside it
  ['paramType', 'data:image/png;charset=x;base64,ZQ5Y', ['zq5y']],                                       // the list: a parameter after the type
  ['upperScheme', 'DATA:image/png;base64,ZQ6Y', ['zq6y']],                                               // no `i` flag: the scheme in capitals
  ['upperType', 'data:IMAGE/PNG;base64,ZQ7Y', ['zq7y']],                                                 // no `i` flag: the type in capitals
  ['upperBase64', 'data:image/png;BASE64,ZQ8Y', ['zq8y']],                                               // no `i` flag: `;BASE64,`
  ['leadSpace', ' data:image/png;base64,ZQ9Y', ['zq9y']],                                                // the `^`: a space before the head
  ['leadNewline', '\ndata:image/png;base64,ZQAY', ['zqay']],                                             // the `^`: a newline before the head
  ['noBase64', 'data:image/png,ZQBY', ['zqby']],                                                         // `;base64` missing
  ['semiBase64', 'data:image/png;base64;ZQCY', ['zqcy']],                                                // `;base64;` instead of `;base64,`
  ['emptyTail', 'data:image/png;base64,', []],                                                           // the `+` of the tail (no part: the sweep sees an img src that is not the control)
  ['tailQuote', 'data:image/png;base64,ZQDY"ZQEY', ['zqdy']],                                            // a character outside base64: a quote
  ['tailSpace', 'data:image/png;base64,ZQFY ZQGY', ['zqfy']],                                            // … a space
  ['tailHash', 'data:image/png;base64,ZQHY#ZQIY', ['zqhy']],                                             // … `#`
  ['tailPercent', 'data:image/png;base64,ZQJY%41ZQKY', ['zqjy']],                                        // … `%`
  ['tailDash', 'data:image/png;base64,ZQLY-ZQMY', ['zqly']],                                             // … `-` of the URL-safe alphabet
  ['tailUnderscore', 'data:image/png;base64,ZQSY_ZQTY', ['zqsy']],                                       // … `_` of the URL-safe alphabet
  ['slashAny', 'data:imageXpng;base64,ZQUY', ['zquy']],                                                  // the literal head: `/` after `image` is another character
  ['colonAny', 'dataXimage/png;base64,ZQVY', ['zqvy']],                                                  // … `:` after `data`
  ['semiAny', 'data:image/pngXbase64,ZQWY', ['zqwy']],                                                   // … `;` before `base64`
  ['typeEmpty', 'data:image/;base64,ZQXY', ['zqxy']],                                                    // … an empty media type
  ['letterAny', 'daXa:image/png;base64,QZ5Y', ['qz5y']],                                                 // … a letter of `data` is another character
  ['colonDel', 'dataimage/png;base64,QZ1Y', ['qz1y']],                                                   // … `:` after `data` deleted
  ['slashDel', 'data:imagepng;base64,QZ2Y', ['qz2y']],                                                   // … `/` after `image` deleted
  ['semiDel', 'data:image/pngbase64,QZ3Y', ['qz3y']],                                                    // … `;` before `base64` deleted
  ['commaDel', 'data:image/png;base64QZ4Y', ['qz4y']],                                                   // … `,` after `base64` deleted
  ['tailApos', "data:image/png;base64,QZ6Y'QZ7Y", ['qz6y']],                                             // the tail: an apostrophe
  ['tailNewlineMid', 'data:image/png;base64,ZQNY\nZQOY', ['zqny']],                                      // a newline inside the tail
  ['tailNewlineEnd', 'data:image/png;base64,ZQPY\n', ['zqpy']],                                          // a newline at the end (a JS `$` does not match before it)
  ['tailEqMid', 'data:image/png;base64,ZQQY=ZQRY', ['zqqy']],                                            // `=` inside the tail (`=*` only at the end)
];
/* the positive controls beside the PNG of every document: one valid value per part the expression must still ADMIT. [key of b3, sender, value] */
const VALID = [
  ['jpeg', '2gHq8ZkTxVfm4UuBnR7cYpDsW1eLaJ9oXtKiC3vMhNzE', 'data:image/jpeg;base64,AAAA'],
  ['webp', '6mPd5RwSyQbF8jAcGnT2uVxL7hKeZ4oYiD9sBtNrWq1H', 'data:image/webp;base64,UklGRgAA'],
  ['gif', '8cVt3NfLkXaE5yZpRhUq2JbMwD7sGoT4iCnB9xKmPe6A', 'data:image/gif;base64,R0lGODlhAQAB'],
  ['tailChars', '9aEr4TgMbPzWc6VnYkQd3HuLsF8jXoA5iBtNm2CwRy7D', 'data:image/png;base64,AA+/AA+/'],
  ['padding', '7fKs2WpNxHcQ5gTbVrZe9JdMuA4yLoE8iXnBt3CmRk6G', 'data:image/png;base64,AAAA=='],
];
const CS = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs';
/* the expected hashes: SHA-256 hex of the comment-stripped, whitespace-collapsed text of the two held blocks of the base tree 279e4c0b.
   Made by this module's own extraction (a red b5 / b6 row prints the hash it got after `got`). */
const HASH = {
  avatarForRow: '737803d8e23e65dacbf04064d1edeeb530346e108f827299aba11309cd8b33c9',
  rowBlock: '6bd19c31fe6eb372b4d490fd07dd86d0843713e91924d0b9ebbcdc1f5c362d1d',
};

/* the module never throws: each half is its own try */
export default async function (h) {
  try { sourceRows(h); }
  catch (e) { try { h.ok(false, T + ' b5 b6 the source rows threw — ' + String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ')); } catch (e2) { /* the report itself failed */ } }
  const doms = [];
  try { await behaviourRows(h, doms); }
  catch (e) {
    try { h.ok(false, e && e.pinRow ? e.message : T + ' b1 b2 b3 b4 the behaviour rows threw — ' + String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ')); } catch (e2) { /* the report itself failed */ }
  }
  finally { for (const dm of doms) { try { dm.window.close(); } catch (e) { /* closed */ } } }
}

const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);

/* ———————————————————————————————— b5 · b6: the C# side, source text ———————————————————————————————— */
function sourceRows(h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const row = (id, text, keys, extra = '') => ok(F(keys).length === 0, T + ' ' + id + ' ' + text + ' — failing: ' + JSON.stringify(F(keys)) + extra);
  const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
  /* the file is read through the helper that turns CRLF into LF; the collapse below takes every whitespace run (CR too) to one space */
  const cs = stripCode(readFileSync(join(root, CS), 'utf8'));
  const nz = (s) => s.replace(/\s+/g, ' ').trim();
  const count = (t, s) => t.split(s).length - 1;
  /* the brace-matched span [open, close+1) of the body that BEGINS right after `sig` (only whitespace between the signature and its `{`;
     string and char literals skipped); null when absent — an expression body (`=> …;`) or anything else after the signature is null */
  const span = (t, sig) => {
    const i = t.indexOf(sig); if (i < 0) return null;
    const lead = /^\s*\{/.exec(t.slice(i + sig.length)); if (!lead) return null;
    const o = i + sig.length + lead[0].length - 1;
    let d = 0;
    for (let k = o; k < t.length; k++) {
      const c = t[k];
      if (c === '"' || c === "'") { k++; while (k < t.length && t[k] !== c) { if (t[k] === '\\') k++; k++; } continue; }
      if (c === '{') d++; else if (c === '}' && --d === 0) return [o, k + 1];
    }
    return null;
  };
  /* every assignment to the local `avatar` (plain, compound or ??=): the statement text up to its `;` */
  const assigns = (t) => [...t.matchAll(/(?<![\w.])avatar\s*(?:\?\?|[-+*/%&|^]|<<|>>)?=(?!=)[^;]*;/g)].map((m) => m[0]);

  /* b5 — avatarForRow */
  {
    const SIG = 'private string avatarForRow(string avatar, Address? sender)';
    const sp = count(cs, SIG) === 1 ? span(cs, SIG) : null;
    const body = sp ? nz(cs.slice(sp[0], sp[1])) : '';
    const GUARD = '{ if (string.IsNullOrEmpty(avatar) || !avatar.StartsWith("data:", StringComparison.Ordinal)) { return avatar; }';
    const SEND = 'Utils.sendUiCommand(this, "setAvatarFor", address, avatar);';
    const got = body ? sha(body) : '';
    const r = {
      anchor: body.length > 0,
      hash: body.length > 0 && got === HASH.avatarForRow,
      guardFirst: body.startsWith(GUARD) && body.indexOf('sendUiCommand(') > GUARD.length,
      oneSend: body.length > 0 && count(body, 'sendUiCommand(') === 1 && count(body, 'setAvatarFor') === 1,
      sendShape: body.length > 0 && count(body, SEND) === 1 && body.endsWith(SEND + ' return ""; }'),
      addressIsSender: body.length > 0 && count(body, 'string address = sender.ToString();') === 1 && [...body.matchAll(/(?<![\w.])address\s*=(?!=)/g)].length === 1,
      noAssign: body.length > 0 && assigns(body).length === 0,
    };
    row('b5', 'the C# avatarForRow sends setAvatarFor only for a value that starts with "data:" (the guard returns every other value unchanged before the send), '
      + 'with address = sender.ToString() and the value it was given, once; the body is held by hash (source text — LIMITS in the head)', r,
    r.hash || !body ? '' : ' — got ' + got);
  }

  /* b6 — the avatar block of the row builder */
  {
    const S0 = 'prefix = "addThem";', S1 = 'avatar = avatarForRow(avatar, resolvedSender);', DECL = 'string avatar = "";';
    const i = cs.indexOf(S0), j = cs.indexOf(S1);
    const anchors = count(cs, S0) === 1 && count(cs, S1) === 1 && i < j && count(cs, DECL) === 1;
    const block = anchors ? nz(cs.slice(i, j + S1.length)) : '';
    const got = block ? sha(block) : '';
    const ALLOWED = [
      ['pathOfSender', /^avatar = IxianHandler\.localStorage\.getAvatarPath\(resolvedSender\.ToString\(\)\);$/],
      ['pathOfFriend', /^avatar = IxianHandler\.localStorage\.getAvatarPath\(friend\.walletAddress\.ToString\(\)\);$/],
      ['sentinel', /^avatar = "img\/spixiavatar\.png";$/],
      ['once', /^avatar = rowOnce!\.once\.once\("avatar\|" \+ avatarKey, \(\) => PhotoOpenRules\.oneToOneRowAvatar\(IxianHandler\.localStorage\.getAvatarPath\(avatarKey\), Utils\.imageToDataUri\)\);$/],
      ['dataUri', /^avatar = Utils\.imageToDataUri\(avatar\);$/],
      ['forRow', /^avatar = avatarForRow\(avatar, resolvedSender\);$/],
    ];
    const found = block ? assigns(block) : [];
    const gap = anchors ? cs.slice(cs.indexOf(DECL) + DECL.length, i) : '';
    const KEYDEF = 'string avatarKey = resolvedSender != null ? resolvedSender.ToString() : friend.walletAddress.ToString();';
    const r = {
      anchors,
      hash: block.length > 0 && got === HASH.rowBlock,
      assignAllowed: found.length > 0 && found.every((a) => ALLOWED.some(([, re]) => re.test(a))),
      coversAll: found.length > 0 && ALLOWED.every(([, re]) => found.some((a) => re.test(a))),
      noOutRef: block.length > 0 && !/\b(?:out|ref)\s+(?:var\s+|string\??\s+)?avatar\b/.test(block) && !/(?<![\w.])avatar\s*(?:\+\+|--)/.test(block),
      keyDef: block.length > 0 && count(block, KEYDEF) === 1 && count(block, 'avatarKey =') === 1,
      beforeBlock: anchors && gap.length > 0 && !/(?<![\w.])avatar(?!\w)/.test(gap) && assigns(gap).length === 0,
    };
    row('b6', 'the avatar block of the row builder (from `prefix = "addThem";` to `avatar = avatarForRow(avatar, resolvedSender);`) makes the group row avatar only from '
      + 'getAvatarPath(<the sender / the friend address>), the placeholder name, the once-per-load oneToOneRowAvatar, Utils.imageToDataUri(avatar) and avatarForRow; '
      + 'the block is held by hash (source text — LIMITS in the head)', r,
    r.hash || !block ? '' : ' — got ' + got);
  }
}

/* ———————————————————————————————— b1 – b4: the shell, behaviour ———————————————————————————————— */
class NotReady extends Error { constructor(m) { super(m); this.pinRow = true; } }

async function behaviourRows(h, doms) {
  const { ok, root, join, readFileSync, JSDOM, VirtualConsole, sleep } = h;
  const html = join(root, 'Spixi/Resources/Raw/html/chat.html');
  const b64 = (x) => Buffer.from(String(x), 'utf8').toString('base64');
  const STEP = 20, BOOT_LIMIT = 30000, RENDER_LIMIT = 5000, FRAME_LIMIT = 1000;
  const until = async (cond, limit) => {
    const t0 = Date.now();
    for (;;) {
      let v = false;
      try { v = !!cond(); } catch (e) { v = false; }
      if (v) return true;
      if (Date.now() - t0 >= limit) return false;
      await sleep(STEP);
    }
  };
  /* one page animation frame (a render queued by the push before it has run); a page without frames falls through at the limit */
  const frame = (s) => new Promise((res) => {
    let done = false;
    const go = () => { if (!done) { done = true; res(); } };
    try { s.W.requestAnimationFrame(go); } catch (e) { go(); }
    setTimeout(go, FRAME_LIMIT);
  });
  const PUSHED = ['onChatScreenReady', 'setChatMode', 'clearMessages', 'setAvatarFor', 'addThem', 'messagesDone', 'onChatScreenLoaded'];

  const boot = async () => {
    const errs = [];
    const writes = [];   // every write of an img src / srcset (property or setAttribute) and of src / srcset by setAttribute on any element
    const sent = [];     // the bridge verbs the page wrote to location.href (the shell's ready signal is `ixian:onload`)
    let hooked = false;
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) => { const m = String(e.message); if (!/navigation|Not implemented|Could not parse CSS/i.test(m)) errs.push(m); });
    const store = new Map();
    const dom = new JSDOM(readFileSync(html, 'utf8'), {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + html + '?mobile=1', virtualConsole: vc,
      beforeParse(w) {
        w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
        try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) { /* none */ }
        w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
        w.Element.prototype.scrollIntoView = function () {};
        const sym = Object.getOwnPropertySymbols(w.location).find((x) => x.description === 'impl');
        const impl = sym ? w.location[sym] : null;
        hooked = !!impl;
        if (impl) Object.defineProperty(impl, 'href', { configurable: true, get() { return 'file://' + html; }, set(v) { sent.push(String(v)); } });
        Object.defineProperty(w, 'localStorage', { configurable: true, value: {
          getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null), setItem: (k, v) => { store.set(String(k), String(v)); },
          removeItem: (k) => { store.delete(String(k)); }, clear: () => store.clear(), key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; } } });
        /* the write spy */
        const P = w.HTMLImageElement.prototype;
        for (const name of ['src', 'srcset']) {
          const dsc = Object.getOwnPropertyDescriptor(P, name);
          if (dsc && dsc.set) Object.defineProperty(P, name, { configurable: true, get() { return dsc.get.call(this); }, set(v) { writes.push({ n: 'img.' + name, v: String(v) }); dsc.set.call(this, v); } });
        }
        const setAttr = w.Element.prototype.setAttribute;
        w.Element.prototype.setAttribute = function (n, v) {
          const nm = String(n).toLowerCase();
          if (nm === 'src' || nm === 'srcset') writes.push({ n: this.localName + '@' + nm, v: String(v) });
          return setAttr.call(this, n, v);
        };
      },
    });
    doms.push(dom);
    const W = dom.window, d = W.document;
    const missing = () => [
      d.readyState !== 'complete' && 'document.readyState complete',
      hooked && !sent.includes('ixian:onload') && 'ixian:onload',
      typeof W.executeUiCommand !== 'function' && 'executeUiCommand',
      ...PUSHED.filter((n) => typeof W[n] !== 'function'),
      !d.getElementById('messages') && '#messages',
    ].filter(Boolean);
    if (!(await until(() => missing().length === 0, BOOT_LIMIT))) {
      const m = missing();
      W.close();
      throw new NotReady(T + ' boot: the chat shell was not ready after ' + BOOT_LIMIT / 1000 + ' s (missing: ' + m.join(', ') + ') — b1 b2 b3 b4 did not run');
    }
    const push = (fn, ...a) => W.executeUiCommand(W[fn], ...a.map((x) => (x == null ? null : b64(x))));
    return { dom, W, d, push, errs, writes };
  };

  const rowOf = (s, id) => s.d.querySelector('#messages [data-msgid="' + id + '"]');
  const avatarsOf = (s, id) => { const r = rowOf(s, id); return r ? [...r.querySelectorAll('.c-avatar')] : []; };
  /* the fallback head: a `.c-avatar` marked data-placeholder, with a numeric hue and content, and no picture inside */
  const isPlaceholder = (s, id) => { const a = avatarsOf(s, id); return a.length > 0 && a.every((e) => e.hasAttribute('data-placeholder') && /^\d+$/.test(e.getAttribute('data-hue') || '') && e.childNodes.length > 0 && !e.querySelector('img')); };
  const showsPng = (s, id) => {
    const a = avatarsOf(s, id);
    return a.length > 0 && a.every((e) => { const i = e.querySelector('img.c-avatar__img'); return !!i && !e.hasAttribute('data-placeholder') && i.getAttribute('src') === PNG && i.src === PNG; });
  };
  /* every way the value (or its distinctive part) could stand as a picture address; → the list of places it was seen */
  const leaksOf = (s, parts) => {
    const hit = (v) => { const x = String(v).toLowerCase(); return parts.some((p) => x.includes(p.toLowerCase())); };
    const out = [];
    for (const w of s.writes) if (hit(w.v)) out.push('write ' + w.n);
    for (const i of s.d.querySelectorAll('img')) {
      const a = i.getAttribute('src');
      if (a !== null && hit(a)) out.push('img src attribute');
      if (hit(i.src)) out.push('img src property');
      if (a !== null && a !== PNG) out.push('img src is not the control PNG');
    }
    if (s.d.querySelectorAll('[srcset]').length) out.push('srcset');
    for (const e of s.d.querySelectorAll('[style]')) { const st = e.getAttribute('style') || ''; if (/url\(/i.test(st) && hit(st)) out.push('style url()'); }
    for (const e of s.d.querySelectorAll('*')) for (const at of e.attributes) if (hit(at.value)) { out.push('attribute ' + e.localName + '@' + at.name); break; }
    return [...new Set(out)];
  };

  const r1 = {}, r2 = {}, r4 = {};
  const r3 = { img: true, srcAttr: true, srcProp: true, writeSeen: true, ...Object.fromEntries(VALID.map(([k]) => [k, true])) };
  const notes = [];
  for (const [label, H, parts] of HOSTILE) {
    const k = doms.length;
    try {
      const s = await boot();
      const { push } = s;
      push('onChatScreenReady', GROUP);
      push('setChatMode', '1', '0', '', 'False');
      push('clearMessages', 'false');
      push('setAvatarFor', SENDER_A, H);       // C# sends the picture BEFORE the rows that use it
      push('setAvatarFor', SENDER_B, PNG);
      const rows = [['pa1', SENDER_A, 'Ana'], ['pb1', SENDER_B, 'Ben'], ['pa2', SENDER_A, 'Ana'], ['pb2', SENDER_B, 'Ben']];
      rows.forEach(([id, addr, nick], n) => push('addThem', id, addr, nick, '', 'hello ' + id, String(T0 + 60 * n), 'True', 'True', 'True', 'False', 'False'));
      push('messagesDone');
      push('onChatScreenLoaded');
      await until(() => rows.every(([id]) => avatarsOf(s, id).length > 0), RENDER_LIMIT);
      await frame(s); await frame(s);
      const seen = leaksOf(s, parts);
      r1[label] = seen.length === 0;
      r2[label] = isPlaceholder(s, 'pa1') && isPlaceholder(s, 'pa2');
      r3.img = r3.img && ['pb1', 'pb2'].every((id) => avatarsOf(s, id).length > 0 && avatarsOf(s, id).every((e) => !!e.querySelector('img.c-avatar__img')));
      r3.srcAttr = r3.srcAttr && ['pb1', 'pb2'].every((id) => avatarsOf(s, id).length > 0 && avatarsOf(s, id).every((e) => { const i = e.querySelector('img'); return !!i && i.getAttribute('src') === PNG; }));
      r3.srcProp = r3.srcProp && showsPng(s, 'pb1') && showsPng(s, 'pb2');
      r3.writeSeen = r3.writeSeen && s.writes.some((w) => w.n === 'img.src' && w.v === PNG);
      if (seen.length) notes.push(label + ': ' + seen.join(', '));
      /* a hostile value over the drawn picture of B: the in-place repaint */
      push('setAvatarFor', SENDER_B, H);
      await frame(s); await frame(s);
      const after = leaksOf(s, parts);
      r4[label] = after.length === 0 && isPlaceholder(s, 'pb1') && isPlaceholder(s, 'pb2');
      if (after.length) notes.push(label + ' after: ' + after.join(', '));
    } catch (e) {
      if (e instanceof NotReady) throw e;
      r1[label] = r2[label] = r4[label] = false;
      for (const x of Object.keys(r3)) r3[x] = false;
      notes.push(label + ' threw: ' + String((e && e.stack) || e).split('\n').slice(0, 2).join(' | '));
    } finally { for (const dm of doms.slice(k)) { try { dm.window.close(); } catch (e) { /* closed */ } } }
  }
  /* the positive controls of the other media types and of the tail: ONE document, one received row per sender, each must show its own value */
  {
    const k = doms.length;
    try {
      const s = await boot();
      const { push } = s;
      push('onChatScreenReady', GROUP);
      push('setChatMode', '1', '0', '', 'False');
      push('clearMessages', 'false');
      for (const [, addr, val] of VALID) push('setAvatarFor', addr, val);
      VALID.forEach(([key, addr], n) => push('addThem', 'v' + key, addr, 'Cy' + n, '', 'hello ' + key, String(T0 + 60 * n), 'True', 'True', 'True', 'False', 'False'));
      push('messagesDone');
      push('onChatScreenLoaded');
      await until(() => VALID.every(([key]) => avatarsOf(s, 'v' + key).length > 0), RENDER_LIMIT);
      await frame(s); await frame(s);
      for (const [key, , val] of VALID) {
        const a = avatarsOf(s, 'v' + key);
        r3[key] = a.length > 0 && a.every((e) => { const i = e.querySelector('img.c-avatar__img'); return !!i && !e.hasAttribute('data-placeholder') && i.getAttribute('src') === val && i.src === val; });
      }
    } catch (e) {
      if (e instanceof NotReady) throw e;
      for (const [key] of VALID) r3[key] = false;
      notes.push('controls threw: ' + String((e && e.stack) || e).split('\n').slice(0, 2).join(' | '));
    } finally { for (const dm of doms.slice(k)) { try { dm.window.close(); } catch (e) { /* closed */ } } }
  }
  const extra = notes.length ? ' — seen: ' + notes.slice(0, 4).join(' ; ') : '';
  const row = (id, text, keys) => ok(F(keys).length === 0, T + ' ' + id + ' ' + text + ' — failing: ' + JSON.stringify(F(keys)) + (F(keys).length ? extra : ''));
  row('b1', 'no hostile avatar value (javascript:, http(s):, //host, file:, data:text/html, data:image/svg+xml, ../ path, a quote, angle brackets) pushed with setAvatarFor to a group sender becomes '
    + 'an img src (attribute, property or write), a srcset, an inline style url() or any attribute value of the BUILT chat shell; the only img src left is the control PNG', r1);
  row('b2', 'the sender whose setAvatarFor value was refused shows the fallback head on each of its rows (data-placeholder, hue, content, no img)', r2);
  row('b3', 'CONTROL: a real 1x1 PNG data: URI given through setAvatarFor to the second sender DOES become the src (attribute and property) of an img in each of its rows — the pin cannot pass by drawing nothing', r3);
  row('b4', 'a hostile setAvatarFor over a drawn picture drops it to the fallback head in place and writes nothing of the value', r4);
}

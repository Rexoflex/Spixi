/* ==== Item 2 — the "Already in your contacts" card shows the contact's photo (switch Fixb6Flags.KnownContactPhoto) ====
 * The standalone add-contact page (ContactNewPage → contact_new.html: the desktop pane fork and a contact QR scanned from Home) holds
 * no roster, so its card drew initials. C# now gives the contact row's photo (getAvatarPath of the stored friend → Utils.imageToDataUri,
 * the row's source and its bounded cache) as an optional 5th argument of onKnownAddress, only to that page and only with the switch ON;
 * the shell takes it through the card's existing avatarFor hook, for that one answer and that address, and only as a base64 image data
 * URI (the setAvatarFor grammar). The in-shell host (home.html) keeps its roster lookup and still gets four arguments.
 *   b1 photo      — BEHAVIOUR (jsdom, the BUILT contact_new.html): a known contact pushed with a photo → the card's 32 px avatar is an
 *                   <img> whose src is exactly the pushed data URI;
 *   b2 initials   — the same push with "", right after the photo push of b1 → initials, no <img>;
 *   b3 off        — the four-argument push (what C# sends with the switch OFF, and an older exe), pushed right after a photo push
 *                   (b1 → b3), → initials, no <img>;
 *   b4 stale      — the field holds another address: an answer for the old address with a photo is not applied (the #435(b) checked
 *                   key); the next applied answer without a photo draws initials (each answer replaces the photo);
 *   b5 grammar    — a 5th argument that is not a base64 image data URI (a file path, a javascript: URL) → initials, no <img>;
 *   b6 C# source  — SOURCE PIN (#1735), LIMITS: ContactNewPage.xaml.cs is MAUI- and Core-bound and UNCOMPILED here, so this holds the
 *                   comment-stripped TEXT of answerCheckAddress, not bindings (a shadow type, an alias, a `#define` or an overload of
 *                   imageToDataUri is not seen; the Windows compile and the diff review hold those): the 5-argument push sits in ONE
 *                   `if (Fixb6Flags.KnownContactPhoto && page is ContactNewPage) { … return; }` block before the unchanged 4-argument push;
 *                   its photo is `Utils.imageToDataUri(IxianHandler.localStorage.getAvatarPath(known.walletAddress.ToString()) …)` —
 *                   the functions the contact row uses (HomePage loadContacts) — and only a `data:image/` value goes out;
 *   b7 no cache   — SOURCE PIN, same limits: neither ContactNewPage.xaml.cs nor src/shells/contact_new.html declares a cache (a
 *                   Dictionary / ConcurrentDictionary / Map / WeakMap / a cache-named field); the switch is read nowhere else in
 *                   Spixi/** but its own file and this site.
 * DELIBERATE BREAKS (#802; one each in a full copy, then build-shells there for a src/shells edit):
 *   b1  contact_new.html `knownPhoto.address === addr` → `knownPhoto.address !== addr` → b1 red;
 *   b2/b5 contact_new.html `AVATAR_URI_RE.test(photo) ? photo : null` → `photo ? photo : null` → b5 red (b2 stays green: "" is falsy);
 *   b2/b3 contact_new.html `src && kind === 'contact' ? { address: String(address || ''), src } : null;` → `… : knownPhoto;`
 *       (a shell that keeps the last photo on an answer with none) → b2, b3 AND b5 red (each follows a photo push);
 *   b3  ContactNewPage `Fixb6Flags.KnownContactPhoto && page` → `true && page` → b6 red;
 *   b4  contacts-shell.js applyKnown `if (forAddr) { if (input.value` → `if (!forAddr) { if (input.value` → b4 red;
 *   b7  ContactNewPage: a `static readonly Dictionary<string, string> photoCache = new();` field → b7 red. */
import { aKit } from '../pins-s11/a-kit.mjs';
export default async function (h) {
  const { ok, sleep, root, readFileSync, readdirSync, join, stripCode } = h;
  const K = aKit(h);
  const ANN = '4JsLSmAF4yp3j1T5gcrAkiFF2fYJSe4XM7rJBngtPmPUw';
  const NEW = '3Tb8NcWq1mWc7NhY5vLbE3dPjx9TsGuA6rKeHnB2wQ7Vy';
  const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

  const r = {};
  let s = null;
  try {
    s = await K.boot('contact_new.html', { wait: 1200 });
    const { d, W } = s;
    const input = d.querySelector('.c-contacts-add__input');
    const known = d.querySelector('.c-contacts-add__known');
    const type = async (v) => { input.value = v; input.dispatchEvent(new W.Event('input', { bubbles: true })); await sleep(320); };
    const avatar = () => {
      const av = known && known.querySelector(':scope > .c-avatar');
      const img = av && av.querySelector('img');
      return { shown: !!known && !known.hidden, av: !!av, size: av ? av.dataset.size : '', src: img ? img.getAttribute('src') : null,
        initials: av ? ((av.querySelector('.c-avatar__initials') || {}).textContent || '') : '' };
    };

    await type(ANN);
    s.push('onKnownAddress', 'contact', ANN, 'Ann', ANN, PHOTO);
    await sleep(40);
    r.b1 = avatar();
    s.push('onKnownAddress', 'contact', ANN, 'Ann', ANN, '');
    await sleep(40);
    r.b2 = avatar();
    s.push('onKnownAddress', 'contact', ANN, 'Ann', ANN, PHOTO);   // a photo is on the card right before the four-argument push
    await sleep(40);
    r.b3pre = avatar();
    s.push('onKnownAddress', 'contact', ANN, 'Ann', ANN);
    await sleep(40);
    r.b3 = avatar();

    s.push('onKnownAddress', 'contact', ANN, 'Ann', ANN, 'C:/Users/x/avatar_128.jpg');
    await sleep(40);
    const pathArg = avatar();
    s.push('onKnownAddress', 'contact', ANN, 'Ann', ANN, 'javascript:alert(1)');
    await sleep(40);
    r.b5 = { pathArg, jsArg: avatar() };

    await type(NEW);
    s.push('onKnownAddress', 'contact', ANN, 'Ann', ANN, PHOTO);
    await sleep(40);
    const staleApplied = avatar();
    s.push('onKnownAddress', 'contact', NEW, 'Bob', NEW, '');
    await sleep(40);
    r.b4 = { staleApplied, next: avatar() };
    r.noErr = K.noErr(s.errs) || JSON.stringify(s.errs);
  } catch (e) { r.threw = e.message; }
  finally { if (s && s.close) s.close(); }

  const show = (k) => ' — ' + JSON.stringify({ [k]: r[k], threw: r.threw });
  const ini = (a, letter) => !!a && a.shown && a.av && a.size === '32' && a.src === null && a.initials === letter;
  ok(!!r.b1 && r.b1.shown && r.b1.av && r.b1.size === '32' && r.b1.src === PHOTO,
    'FIXB6 2 b1: a known contact pushed with a photo (onKnownAddress 5th argument) → the card\'s 32 px avatar is an <img> with exactly that data URI' + show('b1'));
  ok(ini(r.b2, 'A'), 'FIXB6 2 b2: a known contact without a photo ("" as the 5th argument) → the initials, no <img>' + show('b2'));
  ok(!!r.b3pre && r.b3pre.src === PHOTO && ini(r.b3, 'A'), 'FIXB6 2 b3: the four-argument push (switch OFF in C#, or an older exe) → the initials, no <img> (the old card), also straight after an answer that showed a photo' + show('b3'));
  ok(!!r.b4 && !!r.b4.staleApplied && !r.b4.staleApplied.shown && ini(r.b4.next, 'B'),
    'FIXB6 2 b4: an answer with a photo for an address the field no longer holds is not applied (#435(b) checked key), and the next applied answer without a photo draws initials (each answer replaces the photo)' + show('b4'));
  ok(!!r.b5 && ini(r.b5.pathArg, 'A') && ini(r.b5.jsArg, 'A'),
    'FIXB6 2 b5: a 5th argument that is not a base64 image data URI (a file path, a javascript: URL) → the initials, no <img>' + show('b5'));
  ok(r.noErr === true, 'FIXB6 2 b1-b5: contact_new.html raised no page error' + show('noErr'));

  /* b6 / b7 — source text (limits in the head comment) */
  const cnp = stripCode(readFileSync(join(root, 'Spixi/Pages/Contacts/ContactNewPage.xaml.cs'), 'utf8'));
  const start = cnp.indexOf('public static void answerCheckAddress(SpixiContentPage page, string address)');
  let body = '';
  if (start >= 0) { let dep = 0; for (let k = cnp.indexOf('{', start); k < cnp.length; k++) { if (cnp[k] === '{') dep++; else if (cnp[k] === '}' && --dep === 0) { body = cnp.slice(start, k + 1); break; } } }
  const flat = body.replace(/\s+/g, ' ');
  const guard = flat.match(/if \(Fixb6Flags\.KnownContactPhoto && page is ContactNewPage\) \{ (.*?) return; \} (?:if \(offer\.Length > 0\) \{ Utils\.sendUiCommand\(page, "onKnownAddress", "contact", routing\.ToString\(\), known\.nickname == null \? "" : known\.nickname, address, "", offer\); return; \} )?Utils\.sendUiCommand\(page, "onKnownAddress", "contact", routing\.ToString\(\), known\.nickname == null \? "" : known\.nickname, address\); return;/);
  const inner = guard ? guard[1] : '';
  const fivePushes = (flat.match(/"onKnownAddress", "contact"/g) || []).length;
  r.b6 = {
    guard: !!guard, fivePushes,
    source: /string photo = Utils\.imageToDataUri\(IxianHandler\.localStorage\.getAvatarPath\(known\.walletAddress\.ToString\(\)\) \?\? ""\);/.test(inner),
    /* renewkeys re-base: the photo is now held in `photoArg` (same test: a data:image/ value or ""), the 5-argument push sends it, and a 6-argument twin appends the offer word of "Add again" (`if (offer.Length > 0) { … address, photoArg, offer); return; }`) before it; so the block holds 4 "onKnownAddress" pushes in all (2 here + the plain-path pair outside). The rule is unchanged: only a data:image/ value goes out as the photo. */
    push: /string photoArg = photo != null && photo\.StartsWith\("data:image\/", StringComparison\.Ordinal\) \? photo : "";/.test(inner)
      && /Utils\.sendUiCommand\(page, "onKnownAddress", "contact", routing\.ToString\(\), known\.nickname == null \? "" : known\.nickname, address, photoArg\);$/.test(inner)
      && /if \(offer\.Length > 0\) \{ Utils\.sendUiCommand\(page, "onKnownAddress", "contact", routing\.ToString\(\), known\.nickname == null \? "" : known\.nickname, address, photoArg, offer\); return; \}/.test(inner),
    flagOnce: (flat.match(/Fixb6Flags\./g) || []).length === 1,
  };
  ok(r.b6.guard && r.b6.fivePushes === 4 && r.b6.source && r.b6.push && r.b6.flagOnce,
    'FIXB6 2 b6: answerCheckAddress sends the photo only inside `if (Fixb6Flags.KnownContactPhoto && page is ContactNewPage) { … return; }`, before the unchanged 4-argument push; the photo is the contact row\'s source (imageToDataUri(getAvatarPath(known.walletAddress))) and only a data:image/ value goes out' + show('b6'));

  const shell = stripCode(readFileSync(join(root, 'src/shells/contact_new.html'), 'utf8'));
  const cacheRe = /\b(Dictionary|ConcurrentDictionary|MemoryCache)\s*</;
  const jsCacheRe = /new (Map|WeakMap)\b|\b\w*[cC]ache\w*\s*=/;
  const walk = (dir, out) => { for (const e of readdirSync(join(root, dir), { withFileTypes: true })) { const p = dir + '/' + e.name; if (e.isDirectory()) { if (!/^(bin|obj|Resources)$/.test(e.name)) walk(p, out); } else if (p.endsWith('.cs')) out.push(p); } return out; };
  const readers = walk('Spixi', []).filter((f) => /Fixb6Flags\.KnownContactPhoto\b/.test(stripCode(readFileSync(join(root, f), 'utf8'))));
  r.b7 = { csCache: cacheRe.test(cnp) || /\b\w*[cC]ache\w*\s*=/.test(cnp), jsCache: jsCacheRe.test(shell), readers };
  ok(!r.b7.csCache && !r.b7.jsCache && readers.length === 1 && readers[0] === 'Spixi/Pages/Contacts/ContactNewPage.xaml.cs',
    'FIXB6 2 b7: no new cache (ContactNewPage.xaml.cs and contact_new.html declare none — the photo comes through imageToDataUri\'s bounded cache), and the switch is read at this one site' + show('b7'));
}

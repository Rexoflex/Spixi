/* ==== mediagate2 a-chat — an OPEN conversation takes C#'s word when it is sent again (the copy changed in Settings) ====
 * What it proves, on the BUILT Spixi/Resources/Raw/html/chat.html in jsdom, through the shell's own pushes (executeUiCommand,
 * base64 arguments, C#'s order: onChatScreenReady, setChatMode, setCaps, clearMessages, the rows, messagesDone,
 * onChatScreenLoaded). The re-send is the text C# sends: a setCaps list of the one word with its leading comma
 * (",mediaAutoOff" / ",mediaAutoOn"). The page store is an in-memory localStorage; "empty store" = no key. No change of
 * the chat shell was needed: these rows are green on the shell as it was.
 *   c1 On → Off      — word On, two GIFs not loaded yet and an app invite with a remote icon: a re-sent `mediaAutoOff` makes
 *                      both GIFs tap-to-load tiles and removes the icon, with 0 new requests and ONE re-render (each row
 *                      built once more); the next render (a live row) still loads nothing.
 *   c2 Off → On      — word Off, empty store: a re-sent `mediaAutoOn` loads both GIFs and the icon (one request each) with
 *                      ONE re-render.
 *   c3 no change     — a re-sent word equal to the document's word (On on On, Off on Off): 0 rebuilds, 0 new requests.
 *   c4 stricter      — word On + the page key 'off' (closed by the key): a re-sent Off and then a re-sent On change nothing —
 *                      0 rebuilds, 0 requests, still tap tiles (the key still closes what C# says is On).
 *   c5 before its list — a document whose history painted before its own setCaps: a re-sent Off keeps it closed (0 requests)
 *                      and its own list with the same word after it too; a re-sent On opens it, and its own list with
 *                      the same word keeps it open. The re-send carries C#'s copy, as the document's own list does.
 * LIMITS: jsdom lays nothing out and loads no image. A "request" = a write of a remote http(s) URL to an <img> src through
 *   the `src` property or setAttribute('src'); the closed checks also sweep the END STATE of the document for an <img> with a
 *   remote or protocol-relative src, an <img> / <source> srcset and a style attribute with a remote url(). NOT covered: a CSS
 *   rule, a <link>, fetch / XHR, a real network request. "Not loaded yet" = the image's `load` event never fired (jsdom): a
 *   URL whose `load` fired in this conversation stays open after an Off (the shell's remembered set, as before this pin).
 *   That a list of one word removes no other cap is the shell's source (setCaps only adds), not a row here. Which word C#
 *   sends, to which page, and when is csh MediaWordTests and pin a-cs; the real WebView is the walk's.
 * Deliberate breaks (#802): scripts/pins-mediagate2/breaks-a.mjs — one edit each in the BUILT chat.html. */
import { aKit, KEY } from './a-kit.mjs';

const TENOR = 'https://media.tenor.com/abcDEF123/tenor.gif';
const GIPHY = 'https://media1.giphy.com/media/xyz/giphy.gif';
const ICON = 'https://apps.spixi.io/icons/chess.png';
const T0 = 1699963440;   // 2023-11-14 12:04:00 UTC: the rows span 3 minutes, one local day in every zone
const LIST = 'tipResult,composeSend,composeRequest,payRequest,reply,edit,media,savePhoto';   // a part of C#'s chat list

export default async function (h) {
  const { boot, need, settle, row, F, pre } = aKit(h);
  const T = '★ mediagate2';
  const IDS = ['g1', 'g2', 'ap1'];
  const gif = (id, url, dt) => ['addThem', id, 'addrPeer', 'Ana', '', url, String(T0 + dt), 'True', 'True', 'True', 'False', 'False'];
  const app = (id, dt) => ['addAppRequest', id, 'app.' + id, 'Chess', ICON, 'addrPeer', 'Ana', '', String(T0 + dt), 'False', 'True', 'False', '', ''];
  const ROWS = [gif('g1', TENOR, 0), gif('g2', GIPHY, 60), app('ap1', 120)];
  const rowOf = (s, id) => s.d.querySelector('#messages [data-msgid="' + id + '"]');

  /* caps === undefined → NO setCaps push at all (a document before its own list) */
  const open = async (keep, { caps, store } = {}) => {
    const s = keep(await boot('chat.html', { store, query: 'mobile=1', imgSpy: true }));
    /* how often each row was built: every node with a data-msgid that enters #messages */
    s.built = {};
    new s.W.MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; for (const el of [n, ...n.querySelectorAll('[data-msgid]')]) { const id = el.getAttribute && el.getAttribute('data-msgid'); if (id) s.built[id] = (s.built[id] || 0) + 1; } } })
      .observe(s.d.getElementById('messages'), { childList: true, subtree: true });
    s.push('onChatScreenReady', 'addrPeer');
    s.push('setChatMode', '0', '0', '', 'False');
    if (caps !== undefined) s.push('setCaps', caps);
    s.push('clearMessages', 'false');
    for (const r of ROWS) s.push(r[0], ...r.slice(1));
    s.push('messagesDone');
    s.push('onChatScreenLoaded');
    await need('the history painted', () => IDS.every((id) => rowOf(s, id)) && !s.d.querySelector('#messages .chat-boot'));
    await settle(s);
    return s;
  };
  const tile = (s, id) => { const r = rowOf(s, id); return r && r.querySelector('.c-mbubble[data-kind="gif"]'); };
  const img = (s, id) => { const t = tile(s, id); return t && t.querySelector('.c-mbubble__img'); };
  const isTap = (s, id) => { const t = tile(s, id), i = img(s, id); return !!t && !!i && t.dataset.state === 'idle' && !i.hasAttribute('src'); };
  const isLoading = (s, id, url) => { const t = tile(s, id), i = img(s, id); return !!t && !!i && t.dataset.state !== 'idle' && i.getAttribute('src') === url; };
  const icon = (s, id) => { const r = rowOf(s, id); return r && r.querySelector('.c-tcard__app-icon'); };
  const noIcon = (s, id) => { const ic = icon(s, id); return !!ic && !ic.querySelector('img') && !!ic.querySelector('.c-tcard__app-initial'); };
  const hasIcon = (s, id) => { const ic = icon(s, id), im = ic && ic.querySelector('img'); return !!im && im.getAttribute('src') === ICON; };
  const count = (s, url) => s.reqs.filter((u) => u === url).length;
  const REMOTE = /^\s*(?:https?:)?\/\//i, REMOTE_CSS = /url\(\s*['"]?\s*(?:https?:)?\/\//i;
  const sweepOf = (s) => [
    ...[...s.d.querySelectorAll('img')].filter((e) => REMOTE.test(e.getAttribute('src') || '')).map(() => 'img src'),
    ...[...s.d.querySelectorAll('img[srcset], source[srcset]')].map((e) => e.localName + ' srcset'),
    ...[...s.d.querySelectorAll('[style]')].filter((e) => REMOTE_CSS.test(e.getAttribute('style') || '')).map(() => 'style url()'),
  ];
  /* the two faces of the three rows */
  const closed = (s) => ({ tenorTap: isTap(s, 'g1'), giphyTap: isTap(s, 'g2'), noIcon: noIcon(s, 'ap1'), noRemote: sweepOf(s).length === 0 });
  const opened = (s) => ({ tenorLoads: isLoading(s, 'g1', TENOR), giphyLoads: isLoading(s, 'g2', GIPHY), iconSet: hasIcon(s, 'ap1') });
  const all = (o) => F(o).length === 0;
  /* the word sent again, as C# sends it; → how often each of the three rows was built by it and how many requests it made */
  const resend = async (s, word) => {
    const b0 = { ...s.built }, n0 = s.reqs.length;
    s.push('setCaps', ',' + word);
    await settle(s);
    return { builds: IDS.map((id) => (s.built[id] || 0) - (b0[id] || 0)), requests: s.reqs.length - n0 };
  };
  const eachBuilt = (x, n) => x.builds.every((b) => b === n);
  const live = async (s, id) => {
    s.push('addThem', id, 'addrPeer', 'Ana', '', 'words ' + id, String(T0 + 170), 'True', 'True', 'True', 'False', 'False');
    await need('the live row ' + id, () => rowOf(s, id));
    await settle(s);
  };

  await row(T + ' c1 On → Off: an open conversation with `mediaAutoOn`, two GIFs not loaded yet and an app invite with a remote icon → a re-sent `mediaAutoOff` makes both GIFs tap-to-load tiles and removes the icon with 0 new requests and ONE re-render (each row built once more); the next render still loads nothing', async (r, keep) => {
    const s = await open(keep, { caps: LIST + ',mediaAutoOn' });
    r.openFirst = all(opened(s)) && s.reqs.length === 3;
    const x = await resend(s, 'mediaAutoOff');
    Object.assign(r, closed(s));
    r.noNewRequest = x.requests === 0;
    r.oneRender = eachBuilt(x, 1);
    const n1 = s.reqs.length;
    await live(s, 'lv1');
    r.staysClosed = all(closed(s)) && s.reqs.length === n1;
    r.noErr = s.errs.length === 0;
  });

  await row(T + ' c2 Off → On: an open conversation with `mediaAutoOff` and an EMPTY page store → a re-sent `mediaAutoOn` loads both GIFs and the app icon (one request each) with ONE re-render (each row built once more)', async (r, keep) => {
    const s = await open(keep, { caps: LIST + ',mediaAutoOff' });
    r.closedFirst = all(closed(s)) && s.reqs.length === 0;
    const x = await resend(s, 'mediaAutoOn');
    Object.assign(r, opened(s));
    r.oneRequestEach = count(s, TENOR) === 1 && count(s, GIPHY) === 1 && count(s, ICON) === 1 && s.reqs.length === 3;
    r.oneRender = eachBuilt(x, 1);
    r.storeEmpty = s.store.size === 0;
    r.noErr = s.errs.length === 0;
  });

  await row(T + ' c3 no change: a re-sent word equal to the document\'s word does not rebuild a row and asks for nothing — `mediaAutoOn` on an On document (still loading), `mediaAutoOff` on an Off document (still tap tiles)', async (r, keep) => {
    const on = await open(keep, { caps: LIST + ',mediaAutoOn' });
    const x = await resend(on, 'mediaAutoOn');
    r['on.noRebuild'] = eachBuilt(x, 0);
    r['on.noNewRequest'] = x.requests === 0 && on.reqs.length === 3;
    r['on.stillOpen'] = all(opened(on));
    const off = await open(keep, { caps: LIST + ',mediaAutoOff' });
    const y = await resend(off, 'mediaAutoOff');
    r['off.noRebuild'] = eachBuilt(y, 0);
    r['off.noRequest'] = off.reqs.length === 0;
    r['off.stillClosed'] = all(closed(off));
    r.noErr = on.errs.length === 0 && off.errs.length === 0;
  });

  await row(T + ' c4 stricter source: `mediaAutoOn` + the page key \'off\' (closed by the key) → a re-sent `mediaAutoOff` and then a re-sent `mediaAutoOn` rebuild nothing and ask for nothing: still tap tiles, no icon — the key still closes what C# says is On', async (r, keep) => {
    const s = await open(keep, { caps: LIST + ',mediaAutoOn', store: new Map([[KEY, 'off']]) });
    r.closedFirst = all(closed(s)) && s.reqs.length === 0;
    const x = await resend(s, 'mediaAutoOff');
    r['off.noRebuild'] = eachBuilt(x, 0);
    const y = await resend(s, 'mediaAutoOn');
    r['on.noRebuild'] = eachBuilt(y, 0);
    Object.assign(r, pre(closed(s), 'end.'));
    r.noRequest = s.reqs.length === 0;
    r.keyKept = s.store.get(KEY) === 'off';
    r.noErr = s.errs.length === 0;
  });

  await row(T + ' c5 before its list: a document whose history painted BEFORE its own setCaps → a re-sent `mediaAutoOff` keeps it closed (0 requests) and its own list with the same word after it too; a re-sent `mediaAutoOn` opens it and its own list with the same word keeps it open', async (r, keep) => {
    const a = await open(keep, {});
    Object.assign(r, pre(closed(a), 'before.'));
    r['before.noRequest'] = a.reqs.length === 0;
    await resend(a, 'mediaAutoOff');
    r['off.early'] = all(closed(a)) && a.reqs.length === 0;
    a.push('setCaps', LIST + ',mediaAutoOff');
    await settle(a);
    r['off.ownList'] = all(closed(a)) && a.reqs.length === 0;
    const b = await open(keep, {});
    r['on.closedBefore'] = all(closed(b)) && b.reqs.length === 0;
    await resend(b, 'mediaAutoOn');
    r['on.early'] = all(opened(b));
    b.push('setCaps', LIST + ',mediaAutoOn');
    await settle(b);
    r['on.ownList'] = all(opened(b));
    r.noErr = a.errs.length === 0 && b.errs.length === 0;
  });
}

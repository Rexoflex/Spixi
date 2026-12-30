/**
 * photo-view: a photo of a chat in full screen (media-viewer.js): who sent it and when, its caption, and what can be done with it. The page of the
 * chat owns the messages; it gives this module its own functions, so Reply, React and Delete are the ones of the message menu, with their guards.
 *
 * createPhotoView(chat) → { open(rec, all), openRemote(rec, media), gone(id), keep(still), changed(id), done(what, ok, bad) }
 *   chat = { host, strings(), cap(name), send(verb), toast(text, tone), recOf(id), thumbOf(rec), whoOf(rec) → { name, address, src }, captionOf(rec),
 *            canReply(rec), reply(rec), canReact(rec), mine(rec), react(rec, emoji), canDelete(rec), askDelete(id, host), focus(id), onUrlFailed }
 *   open       — a photo that is on this device; `all` = the photos of its album that can be shown, in their order (one or none = this photo alone)
 *   openRemote — a picture from the net that the user loaded (a GIF): no file is here, so no Save, no Share and no Details
 *   gone       — a message was deleted, here or by the other side: its photo leaves the view
 *   keep       — the log was made anew: a photo whose message is not in it leaves the view (`still(id)` → is it there)
 *   changed    — a reaction came: the sign of React follows
 *   done       — C#'s one answer for a request ("save" | "share", how many worked, how many did not)
 * Each action names ONE message: the photo on the screen at the tap. "Save all" and "Share all" name the photos that are in the view at the tap.
 */
import { openMediaViewer, eachOpenViewer } from './media-viewer.js';
import { createReactRow } from './message-menu.js';
import { createAvatar } from './avatar.js';
import { createSheet, openSheet } from './sheet.js';
import { dayBucketLabel, docLocale, timeOpts, formatFileSize } from './timestamp.js';

const AGAIN_MS = 1000;   // the same request inside this time is a double tap
const ALL_MAX = 10;      // C# takes no more ids in one request; no album of ours is larger

export function createPhotoView(chat) {
  const sl = () => chat.strings() || {};
  const recOf = (it) => chat.recOf(it.id);
  const here = (it) => !!it.token;   // a file of this device; a picture from the net has no token
  const timeOf = (ts) => new Date(ts).toLocaleTimeString(docLocale(), timeOpts());
  let sentAt = 0, sent = '';
  const sendOnce = (verb) => {
    if (verb === sent && Date.now() - sentAt < AGAIN_MS) return;
    sentAt = Date.now();
    sent = verb;
    chat.send(verb);
  };
  const all = (view) => view.items().filter(here).slice(0, ALL_MAX);

  const facts = (rec, view) => {
    const strings = sl(), list = document.createElement('dl');
    list.className = 'c-photo-facts';
    const day = new Date(rec.ts).toLocaleDateString(docLocale(), { day: 'numeric', month: 'long', year: 'numeric' });
    for (const [word, value] of [[strings.fileName || 'File name', rec.name], [strings.size || 'Size', formatFileSize(Number(rec.size) || 0, strings)], [strings.date || 'Date', day + ', ' + timeOf(rec.ts)]]) {
      if (!value) continue;   // C# does not know every size
      const dt = document.createElement('dt'), dd = document.createElement('dd'), own = document.createElement('bdi');
      dt.textContent = word;
      own.textContent = value;
      dd.append(own);
      list.append(dt, dd);
    }
    openSheet(createSheet({ title: strings.details || 'Details', content: list, host: view, strings, blurDismiss: true }));
  };

  const actions = [
    { id: 'reply', glyph: 'arrow-back-up', word: (strings) => strings.reply || 'Reply', shown: (it) => chat.canReply(recOf(it)), run: (it, view) => { const rec = recOf(it); view.close(); chat.reply(rec); } },
    { id: 'react', glyph: 'heart-plus', word: (strings) => strings.react || 'React', shown: (it) => chat.canReact(recOf(it)), mark: (it) => chat.mine(recOf(it)),
      run: (it, view, button) => view.pop(button, createReactRow({ mine: chat.mine(recOf(it)), strings: sl(), onPick: (emoji) => { view.pop(null); chat.react(recOf(it), emoji); view.refresh(); } })) },
    { id: 'share', glyph: 'share-3', word: (strings) => strings.share || 'Share', shown: (it) => here(it) && chat.cap('sharePhotos'), run: (it) => sendOnce('ixian:sharePhotos:' + it.token) },
    { id: 'save', glyph: 'download', word: (strings) => strings.save || 'Save', shown: (it) => here(it) && chat.cap('savePhoto'), run: (it) => sendOnce('ixian:savePhoto:' + it.token) },
    { id: 'delete', glyph: 'trash', word: (strings) => strings.delete || 'Delete', shown: (it) => chat.canDelete(recOf(it)), run: (it, view) => chat.askDelete(it.id, view) },
  ];
  const albumMenu = (n) => {
    const saves = chat.cap('savePhotos'), of = (text) => text.split('{n}').join(String(n()));
    return [
      { id: 'all', glyph: saves ? 'download' : 'share-3', word: (strings) => of(saves ? strings.photosSaveAll || 'Save all photos ({n})' : strings.photosShareAll || 'Share all photos ({n})'),
        shown: (it) => here(it) && n() > 1 && (saves || chat.cap('sharePhotos')), run: (it, view) => sendOnce((saves ? 'ixian:savePhotos:' : 'ixian:sharePhotos:') + all(view).map((it) => it.token).join(',')) },
      { id: 'details', glyph: 'info-circle', word: (strings) => strings.details || 'Details', shown: (it) => here(it) && !!recOf(it), run: (it, view) => facts(recOf(it), view) },
    ];
  };

  const show = (options) => {
    const strings = sl();
    let view = null;
    const asks = (it) => { if (here(it)) chat.send('ixian:viewImage:' + it.token); };
    view = openMediaViewer({
      host: chat.host, strings, actions, menu: albumMenu(() => (view ? all(view).length : (options.items || [0]).length)), onPage: asks, onUrlFailed: chat.onUrlFailed,
      onClose: (it) => setTimeout(() => chat.focus(it.id), 0),
      headOf: (it) => {
        const rec = recOf(it), who = rec && chat.whoOf(rec);
        if (!who) return null;
        const day = dayBucketLabel(rec.ts, strings, Date.now(), strings.today || 'Today');
        return { name: who.name, line: [day, timeOf(rec.ts)].filter(Boolean).join(', '), face: createAvatar({ src: who.src || null, name: who.name, address: who.address || '', size: 32 }) };
      },
      captionOf: (it) => { const rec = recOf(it); return rec ? chat.captionOf(rec) : ''; },
      ...options,
    });
    asks(options.items ? options.items[options.index] : { token: options.token || '' });
    return view;
  };

  return {
    open(rec, all = []) {
      const items = (all.length > 1 ? all : [rec]).map((r) => ({ id: String(r.id), token: String(r.id), src: chat.thumbOf(r) || '', alt: r.name || '' }));
      return items.length > 1 ? show({ items, index: Math.max(0, items.findIndex((it) => it.id === String(rec.id))) }) : show(items[0]);
    },
    openRemote: (rec, media) => show({ id: String(rec.id), src: media.url, kind: media.kind, alt: '' }),
    gone: (id) => eachOpenViewer((v) => v.removeItem(id)),
    keep: (still) => eachOpenViewer((v) => { for (const it of v.items()) if (!still(it.id)) v.removeItem(it.id); }),
    changed: (id) => eachOpenViewer((v) => { if (v.items().some((it) => String(it.id) === String(id))) v.refresh(); }),
    done(what, okCount, badCount) {
      const strings = sl(), ok = Number(okCount) || 0, bad = Number(badCount) || 0, fill = (t) => t.split('{n}').join(String(ok)).split('{m}').join(String(bad));
      if (what === 'share') { if (!ok) chat.toast(strings.photoNotShared || 'Sharing did not work.'); return; }
      if (!bad) chat.toast(ok === 1 ? strings.photoSaved || 'Photo saved' : fill(strings.photosSaved || 'Photos saved ({n})'), 'success');
      else chat.toast(ok + bad > 1 ? fill(strings.photosSavedSome || 'Saved: {n}. Not saved: {m}.') : strings.photoNotSaved || 'The photo could not be saved.');
    },
  };
}

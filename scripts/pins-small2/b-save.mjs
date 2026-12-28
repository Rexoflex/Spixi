/* ==== small2 b-save — the photo viewer's Save says when it failed, on the BUILT chat.html
 *   b1 page — C#'s push `savePhotoFailed` shows the sentence in the language of the page over the open viewer, which stays open; without the push nothing is said; 14 languages have it.
 * The C# side: scripts/pins-s12/d-save.mjs (every end once, the push), scripts/pins-s11/g-cs.mjs (Android's end), scripts/csh/Small2SaveTests.cs (which end is told).
 * LIMITS: jsdom, no layout; that the toast lies over the viewer is the z-index of toast.css (the look: docs/review-brief-small2.md). Deliberate breaks: breaks.mjs. */
import { b1Kit } from '../pins-s9/b1-kit.mjs';
export default async function (h) {
  const { ok, root, readFileSync, readdirSync, join } = h;
  const K = b1Kit(h), { sleep, JPG, T0 } = K, r = {};
  const s = await K.open({ caps: 'reply,media,savePhoto', rows: false });
  try {
    const { d, push, W } = s, toasts = () => [...d.querySelectorAll('.c-toast__text')].map((t) => t.textContent);
    push('addFile', 'ab01', 'addrPeer', 'Ana', '', 'x1', 'lone.jpg', String(T0 + 10), 'False', 'True', 'True', '100', 'True', 'False', 'True', '', '1', '', '', '', '');
    push('messagesDone'); push('onChatScreenLoaded'); push('setFileThumb', 'ab01', JPG);
    await sleep(250);
    for (const im of d.querySelectorAll('.c-mbubble__img')) if (im.getAttribute('src')) im.dispatchEvent(new W.Event('load'));
    await sleep(80);
    K.rowOf(d, 'ab01').querySelector('.c-mbubble').click();
    await sleep(120);
    push('viewerImage', 'ab01', JPG);
    const viewer = d.querySelector('.c-mviewer'), save = [...viewer.querySelectorAll('button')].find((b) => /save/i.test(b.getAttribute('aria-label') || b.textContent));
    save.click(); await sleep(50);
    r.sent = s.sent.at(-1) === 'ixian:savePhoto:ab01';
    r.quiet = toasts().length === 0;
    W.SL.photoNotSaved = 'Fotografije ni bilo mogoče shraniti.';
    push('savePhotoFailed'); await sleep(50);
    r.said = toasts().join() === 'Fotografije ni bilo mogoče shraniti.' && d.querySelector('.c-toast').getAttribute('role') === 'status';
    r.open = d.querySelector('.c-mviewer') === viewer;
  } finally { s.close?.(); }
  const all = readdirSync(join(root, 'src/strings')).filter((f) => /^..-..\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(root, 'src/strings', f), 'utf8')).photoNotSaved);
  r.languages = all.length === 14 && new Set(all).size === 14 && all.every((t) => t);
  const bad = Object.entries(r).filter(([, v]) => v !== true).map(([k]) => k);
  ok(bad.length === 0, '★ small2 b1 a Save that failed is told over the viewer — failing: ' + JSON.stringify(bad));
}

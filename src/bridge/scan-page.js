/** The scan page: the scan view (scan-shell.js) with the camera and C#. The code is read HERE, by html5-qrcode
 * (Resources/Raw/html/js). A result goes out as ixian:qrresult:<text>, and C# closes the page; Cancel sends
 * ixian:back.
 * mountScanPage({ host, bridge, strings, camera }) → { el, bridge }. camera = { start(feedEl, onText, ctrl), stop(),
 * setTorch? }; without one, or without the library, the page says that the camera is not there. */
import { createScanView, deliverScanResult, setScanTorch, startScanRequest } from '../components/scan-shell.js';
import { createNativeBridge } from './native.js';

/* Remembers that the camera was allowed once, so that the card with the question does not come back at each visit.
 * Only a yes, nothing else; the system decides in the end. It goes at each failed start, so a user who took the
 * permission away sees the card again. */
const SCAN_GRANT_KEY = 'spixi.scan.granted';

/* The box of the camera picture must have the form of the stream. html5-qrcode takes the size of the box at the
 * first 'playing' and scales width and height apart: in a box of another form the squares of a code become
 * rectangles and nothing is read. Its own `qrbox` has the same fault.
 * So the box is fitted into the dark bed with the form of the stream: a default before start(), the real one at
 * 'loadedmetadata', which always comes before 'playing'. Without this the picture fills the page (inset:0 in the
 * stylesheet), is seen, and reads badly. */
function fitFeedBox(feedEl, aspect) {
  try {
    const bed = feedEl.parentElement;
    if (!bed) return;
    const bw = bed.clientWidth, bh = bed.clientHeight;
    if (!(bw > 0) || !(bh > 0) || !(aspect > 0)) return;   // no layout yet: the stylesheet decides
    let w = bw, h = bw / aspect;
    if (h > bh) { h = bh; w = bh * aspect; }
    const s = feedEl.style;
    s.left = Math.round((bw - w) / 2) + 'px';
    s.top = Math.round((bh - h) / 2) + 'px';
    s.width = Math.round(w) + 'px';
    s.height = Math.round(h) + 'px';
  } catch (e) { /* the stylesheet decides; the layout must never stop the scan */ }
}

function attachFeedSizer(feedEl, desktop, onGrow) {
  // Until the stream tells its own form: a phone gives 3:4, the camera of a computer 4:3.
  let aspect = desktop ? 4 / 3 : 3 / 4;
  /* The box at the moment of 'playing', from which the library took its size (its listener was added first). When
   * the box gets much larger later, the library reads only the upper left part of the picture: that is told one time
   * through onGrow, and the camera starts again. */
  let playedBox = null;
  let growTimer = null;
  let growFired = false;
  const maybeGrow = () => {
    if (!playedBox || !onGrow || growFired || growTimer) return;
    try {
      const r = feedEl.getBoundingClientRect();
      if (!(r.width * r.height > playedBox.w * playedBox.h * 1.25)) return;
      growTimer = setTimeout(() => {
        growTimer = null;
        try {
          const r2 = feedEl.getBoundingClientRect();
          if (!growFired && playedBox && r2.width * r2.height > playedBox.w * playedBox.h * 1.25) {
            growFired = true;
            onGrow();
          }
        } catch (e) { /* never break the scan */ }
      }, 150);
    } catch (e) { /* never break the scan */ }
  };
  const apply = () => { fitFeedBox(feedEl, aspect); maybeGrow(); };
  apply();                                       // before the library measures
  let video = null;                              // the video of now; read again at each resize
  const fromVideo = (v) => {
    try {
      video = v;
      if (!(v.videoWidth > 0) || !(v.videoHeight > 0)) return;
      aspect = v.videoWidth / v.videoHeight;
      // Always fit again here: the bed can be wrong while the form is right, because C# loads the page in a smaller
      // layout before it shows it.
      apply();
    } catch (e) { /* never break the scan */ }
  };
  const hook = () => {
    const v = feedEl.querySelector('video');
    if (!v) return false;
    video = v;
    if (v.readyState >= 1) fromVideo(v);         // it has its size already
    else v.addEventListener('loadedmetadata', () => fromVideo(v), { once: true });
    // The box at 'playing'; when that has been, the box of now.
    const recordPlayed = () => {
      try { const r = feedEl.getBoundingClientRect(); if (r.width > 0) playedBox = { w: r.width, h: r.height }; } catch (e) { /* never break the scan */ }
    };
    if (v.readyState >= 3 && !v.paused) recordPlayed();
    else v.addEventListener('playing', recordPlayed, { once: true });
    return true;
  };
  let mo = null;
  if (!hook()) {                                 // the video comes later, after the permission
    try {
      mo = new MutationObserver(() => { if (hook() && mo) { mo.disconnect(); mo = null; } });
      mo.observe(feedEl, { childList: true });
    } catch (e) { /* no MutationObserver: the default form stays */ }
  }
  // A turn of the phone swaps width and height of the stream, so its form is read again before the box is fitted. The
  // library keeps the size that it took at 'playing': after a turn in the middle of a scan it can read only a part,
  // until the page is opened again.
  const onResize = () => {
    try { if (video && video.videoWidth > 0 && video.videoHeight > 0) aspect = video.videoWidth / video.videoHeight; } catch (e) { /* keep the last one */ }
    apply();
  };
  window.addEventListener('resize', onResize);
  // C# loads this page in a smaller layout and shows it later WITHOUT a resize event, and with a remembered permission
  // the camera starts at once. So the bed itself is watched. The box inside it cannot change the bed, so there is no
  // loop. When the camera played already, the library must take its size again: onGrow above.
  let ro = null;
  try {
    const bed = feedEl.parentElement;
    if (bed && typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(() => apply());
      ro.observe(bed);
    }
  } catch (e) { ro = null; /* the resize event still covers the usual cases */ }
  return {
    off() {
      try { if (mo) mo.disconnect(); } catch (e) { /* gone already */ }
      mo = null;
      try { if (ro) ro.disconnect(); } catch (e) { /* gone already */ }
      ro = null;
      if (growTimer) { try { clearTimeout(growTimer); } catch (e) { /* gone */ } growTimer = null; }
      growFired = true;                          // after this nothing may start the camera again
      video = null;
      window.removeEventListener('resize', onResize);
    },
  };
}

/** The camera of html5-qrcode. */
export function html5QrcodeCamera(win) {
  const w = win || window;
  if (!w.Html5Qrcode) return null;
  let instance = null;
  let feedSizer = null;                          // keeps the form of the box while this start runs

  /* Zoom and light. applyConstraints REPLACES all that was set before, so the two are always written together:
   * alone, a change of the light would lose the zoom. */
  const track = { zoom: null, torch: false };

  function applyTrackState(inst) {
    const adv = {};
    if (track.zoom != null) adv.zoom = track.zoom;
    // The light is always written, also as false: a key that is left out changes nothing, and the light would stay on
    // while the button says off. A camera without a light ignores it.
    adv.torch = !!track.torch;
    // This throws at once, and not as a promise, when the camera does not run: so the try.
    try { return inst.applyVideoConstraints({ advanced: [adv] }); }
    catch (e) { return Promise.reject(e); }
  }

  /* Two times the smallest zoom, not the number 2: each device has a scale of its own (1 to 10, or 100 to 400), and
   * a number under its minimum does nothing. */
  function applyPreferredZoom(inst, retry) {
    try {
      if (instance !== inst) return;                  // stopped or started again since
      // Not on a desktop: its camera is narrow already, and the code would have to be held further away.
      if ((w.document || document).documentElement.hasAttribute('data-desktop')) return;
      const caps = inst.getRunningTrackCameraCapabilities();
      const zoom = caps && caps.zoomFeature && caps.zoomFeature();
      if (!zoom || !zoom.isSupported()) {
        // some Android devices know their abilities a moment later: once more
        if (retry) setTimeout(() => applyPreferredZoom(inst, false), 700);
        return;
      }
      const min = zoom.min(), max = zoom.max(), step = zoom.step();
      // a minimum of 0 would end in the widest picture, the opposite of what is wanted
      if (!(min > 0) || !(max > min) || (max / min) < 1.5) return;
      let z = Math.min(min * 2, max);
      if (step > 0) z = Math.min(min + Math.round((z - min) / step) * step, max);
      track.zoom = z;
      applyTrackState(inst).catch(() => { track.zoom = null; });   // never break the scan
    } catch (_) { /* never break the scan */ }
  }

  /* Whether this camera has a light: a light that is not there is ignored without an error, so only its abilities
   * tell. Some Android devices know them later, so a "no" is asked again. */
  function tellTorch(inst, again = [700, 1000, 2000, 4000]) {
    if (instance !== inst) return;
    let has = false;
    try { const c = inst.getRunningTrackCameraCapabilities(), f = c && c.torchFeature && c.torchFeature(); has = !!f && f.isSupported(); } catch (_) { /* no answer = no light */ }
    if (provider.onTorchKnown) provider.onTorchKnown(has);
    if (!has && again.length) setTimeout(() => tellTorch(inst, again.slice(1)), again[0]);
  }

  const provider = {
    onTorchKnown: null,            // (has): the page shows the button for the light or not
    start(feedEl, onText, ctrl) {
      if (!feedEl.id) feedEl.id = 'spixi-scan-feed'; // the library finds its element by the id
      const desktop = (w.document || document).documentElement.hasAttribute('data-desktop');
      /* One start of the camera. It runs a second time when the box has grown: then the page must not hear of it,
       * because it scans already. */
      const launch = (onUp, onFail) => {
        instance = new w.Html5Qrcode(feedEl.id, { formatsToSupport: [0] }); // 0 = QR code
        /* The library writes `position: relative` on its element at each start, which would make the box 0 × 0 and
         * the picture black. The stylesheet has !important against it; this removes it as well. */
        feedEl.style.removeProperty('position');
        const inst = instance;
        const go = (source) => inst.start(source, { fps: 10 }, (decodedText) => onText(decodedText));
        // On a computer { facingMode: 'environment' } can give a virtual or infrared camera first, with a black
        // picture. So the cameras are listed (that asks for the permission too) and the first real one is taken by its
        // id; else the one that faces the user. Each failure logs the real error.
        const up = () => onUp(inst);
        if (desktop) {
          w.Html5Qrcode.getCameras()
            .then((cams) => {
              const real = (cams || []).filter((c) => !/ir camera|infrared|depth|virtual/i.test(c.label || ''));
              const pick = real[0] || (cams || [])[0];
              return go(pick ? { deviceId: { exact: pick.id } } : { facingMode: 'user' });
            })
            .then(up)
            .catch((e1) => {
              // the list did not help: any camera that faces the user
              go({ facingMode: 'user' }).then(up).catch(onFail('desktop user-facing fallback; first error: ' + e1));
            });
        } else if (/Android/i.test(((w.navigator || navigator).userAgent) || '')) {
          /* A phone with more than one camera can give the widest one first, which bends the picture. So of the
           * cameras at the back the main one is taken: no wide, tele, macro or depth in its name, and the lowest
           * number. Each failure falls back to the plain question. Not on iOS, where the plain question gives the
           * right one. */
          w.Html5Qrcode.getCameras()
            .then((cams) => {
              const backs = (cams || []).filter((c) => /back|rear|environment/i.test(c.label || ''));
              const mains = backs.filter((c) => !/ultra|tele|macro|depth|infrared|fisheye|virtual/i.test(c.label || ''));
              // the LAST number in the name: "camera2 0, facing back" starts with the 2 of the interface
              const rank = (c) => { const m = (c.label || '').match(/\d+/g); return m ? parseInt(m[m.length - 1], 10) : 99; };
              const pick = (mains.length ? mains : backs).sort((a, b) => rank(a) - rank(b))[0];
              return go(pick ? { deviceId: { exact: pick.id } } : { facingMode: 'environment' });
            })
            .then(up)
            .catch((e1) => {
              go({ facingMode: 'environment' })
                .then(up)
                .catch((e2) => {
                  go({ facingMode: 'user' }).then(up).catch(onFail('android fallback chain; errors: ' + e1 + ' | ' + e2));
                });
            });
        } else {
          go({ facingMode: 'environment' })
            .then(up)
            .catch((e1) => {
              go({ facingMode: 'user' }).then(up).catch(onFail('mobile user-facing fallback; first error: ' + e1));
            });
        }
      };
      /* The camera can play while C# still holds the page in the small layout. After the page is shown, the library
       * reads only the upper left part of the picture: a code that fills the frame would never be read, though all
       * looks well. So at a large change after 'playing' the camera stops and starts once more, without a word to
       * the page. Zoom and light are set again. */
      let restarted = false;                       // once for each start
      const requestRestart = () => {
        if (restarted) return;
        const inst = instance;
        if (!inst) return;                         // the page has stopped it
        restarted = true;
        // the old box goes now
        if (feedSizer) { try { feedSizer.off(); } catch (e) { /* old */ } }
        const relaunch = () => {
          if (instance !== inst) return;           // stop() came in between: stay off
          // The new box only after stop() has ended: then the old <video> is gone and the observer finds the new one.
          // Earlier it would hold on to the old one, and another camera could show a bent picture. No onGrow here: one
          // new start is enough.
          feedSizer = attachFeedSizer(feedEl, desktop, null);
          launch(
            (ni) => { applyPreferredZoom(ni, true); tellTorch(ni); },
            (label) => (err) => { try { console.error('scan re-latch failed (' + label + ')', err); } catch (e2) { /* no console */ } },
          );
        };
        try { inst.stop().then(relaunch, relaunch); } catch (e) { relaunch(); }
      };
      /* The box gets its form before the library measures anything, anew at each start. */
      if (feedSizer) { try { feedSizer.off(); } catch (e) { /* old */ } }
      feedSizer = attachFeedSizer(feedEl, desktop, () => requestRestart());
      const fail = (label) => (err) => {
        try { console.error('scan camera start failed (' + label + ')', err); } catch (e2) { /* no console */ }
        ctrl.fail();
      };
      /* Every successful start comes through here. */
      launch((inst) => { ctrl.done(); applyPreferredZoom(inst, true); tellTorch(inst); }, fail);
    },
    stop() {
      const inst = instance;
      instance = null;
      track.zoom = null;                         // the next start looks anew
      track.torch = false;
      if (feedSizer) { try { feedSizer.off(); } catch (e) { /* old */ } feedSizer = null; }
      if (inst) { try { inst.stop().catch(() => {}); } catch { /* stopped already */ } }
    },
    setTorch(on, ctrl) {
      const inst = instance;
      if (!inst) { ctrl.fail(); return; }
      // With the zoom, in one: what is set replaces all.
      const prev = track.torch;
      track.torch = !!on;
      applyTrackState(inst)
        .then(() => ctrl.done())
        .catch(() => { track.torch = prev; ctrl.fail(); });   // no light: the button goes back
    },
  };
  return provider;
}

/* Looks at the picture after a start, because a camera can run (the light works) while nothing is seen or read.
 * After 1.2 s it logs the state of the video; when that stands still, play() is called once more, which wakes some
 * WebKit versions. After another 1.6 s, and still nothing, one line on the page says so.
 * On a healthy device it logs one line and shows nothing. It only reads, apart from play(), and never breaks the
 * scan. */
function probeScanFeed(feedEl) {
  try {
    const v = feedEl && feedEl.querySelector('video');
    const s = v && v.srcObject;
    const t = s && s.getVideoTracks ? s.getVideoTracks()[0] : null;
    let frame = 'n/a';                           // is the picture black? only with a size
    if (v && v.videoWidth > 0) {
      try {
        const c = document.createElement('canvas');
        c.width = c.height = 8;
        const g = c.getContext('2d');
        g.drawImage(v, 0, 0, 8, 8);
        const d = g.getImageData(0, 0, 8, 8).data;
        let max = 0;
        for (let i = 0; i < d.length; i += 4) max = Math.max(max, d[i], d[i + 1], d[i + 2]);
        frame = max < 16 ? 'black' : 'live';
      } catch (e) { frame = 'readback-' + (e && e.name); }  // what stopped the reading is an answer too
    }
    // The box on the page belongs to the answer: 0 × 0 looks healthy from the video alone.
    const fr = feedEl && feedEl.getBoundingClientRect ? feedEl.getBoundingClientRect() : null;
    const box = fr ? { w: Math.round(fr.width), h: Math.round(fr.height) } : null;
    return {
      video: v ? { w: v.videoWidth, h: v.videoHeight, ready: v.readyState, paused: v.paused, inline: v.playsInline !== false } : null,
      track: t ? { state: t.readyState, muted: t.muted, enabled: t.enabled } : null,
      frame,
      box,
      dead: !v || v.videoWidth === 0 || v.paused || (t ? t.muted : false)   // a dark picture is no fault: a covered lens or a dark room
        || String(frame).indexOf('readback-') === 0        // what blocks this reading blocks the reader of codes too
        || !box || box.w === 0 || box.h === 0,             // a picture that nobody can see
    };
  } catch (e) { return { video: null, track: null, frame: 'probe-' + (e && e.name), dead: true }; }
}

function scanProbeLine(p) {
  const v = p.video ? p.video.w + 'x' + p.video.h + ' ready=' + p.video.ready + (p.video.paused ? ' PAUSED' : '') + (p.video.inline ? '' : ' NOINLINE') : 'NO VIDEO';
  const t = p.track ? p.track.state + (p.track.muted ? ' MUTED' : '') + (p.track.enabled ? '' : ' DISABLED') : 'no track';
  const b = p.box ? p.box.w + 'x' + p.box.h : '?';
  return 'scan probe — video ' + v + ' · box ' + b + ' · track ' + t + ' · frame ' + p.frame;
}

function scheduleScanProbe(el, feedEl, isDone) {
  const say = (msg, p) => { try { console.error('[scan-probe] ' + msg, JSON.stringify(p)); } catch (e) { /* no console */ } };
  // isDone(): a code was read or the page was left. The camera is off then, and a late look would call that a fault and
  // write over "Code scanned".
  setTimeout(() => {
    if (isDone && isDone()) return;              // over
    const p1 = probeScanFeed(feedEl);
    say('t+1.2s', p1);
    if (!p1.dead) return;                        // healthy: one line in the console
    try {                                        // some WebKit versions show the picture
      const v = feedEl && feedEl.querySelector('video');   // only at a second play()
      if (v && (v.paused || v.videoWidth === 0)) { const r = v.play(); if (r && r.catch) r.catch(() => {}); }
    } catch (e) { /* never break the scan */ }
    setTimeout(() => {
      if (isDone && isDone()) return;            // a code was read in between
      const p2 = probeScanFeed(feedEl);
      say('t+2.8s (after re-kick)', p2);
      if (!p2.dead) return;                      // it runs now: nothing on the page
      try {
        const hint = el.querySelector('.c-scan__hint');
        if (hint && !hint.hidden) hint.textContent = scanProbeLine(p2);
      } catch (e) { /* never break the scan */ }
    }, 1600);
  }, 1200);
}

export function mountScanPage({ host, bridge, strings, camera } = {}) {
  const br = bridge || createNativeBridge();
  const sl = strings || (typeof window !== 'undefined' && window.SL) || {};
  const cam = camera !== undefined ? camera : html5QrcodeCamera();
  let el = null;
  let finished = false;                          // a code or Cancel ends the page

  const stopCamera = () => { if (cam) { try { cam.stop(); } catch { /* never break the page */ } } };

  // With a remembered permission the camera starts without the card. It takes the same way as a tap: a failure shows
  // the card "no permission" and forgets the permission. At the first visit the card is always there first.
  let wasGranted = false;
  try { wasGranted = !!cam && !!localStorage.getItem(SCAN_GRANT_KEY); } catch (e) { /* no storage: the card */ }

  el = createScanView({
    state: wasGranted ? 'starting' : 'prompt',
    strings: sl,
    onRequestPermission(ctrl) {
      if (!cam) { ctrl.fail(); return; }         // no library: the page says so
      const feed = el.querySelector('.c-scan__feed');
      // A start that worked plans the look at the picture.
      const probed = {
        done: (payload) => {
          ctrl.done(payload);
          try { localStorage.setItem(SCAN_GRANT_KEY, '1'); } catch (e) { /* no storage */ }
          scheduleScanProbe(el, feed, () => finished);
        },
        fail: (msg) => {
          try { localStorage.removeItem(SCAN_GRANT_KEY); } catch (e) { /* no storage */ }
          ctrl.fail(msg);
        },
      };
      cam.start(feed, (text) => deliverScanResult(el, text), probed);
    },
    onDecode(text) {                             // the view calls this one time
      if (finished) return;
      finished = true;
      stopCamera();
      // C# takes all after the prefix as the text, as it is.
      br.send('ixian:qrresult:' + text);
    },
    onCancel() {
      if (finished) return;
      finished = true;
      stopCamera();
      br.send('ixian:back');                     // C# closes the page
    },
    // the button for the light only when the camera can do it
    onTorch: cam && cam.setTorch ? (on, ctrl) => cam.setTorch(on, ctrl) : undefined,
    hasTorch: false,                             // until the camera that runs says that it has one
  });
  if (cam) cam.onTorchKnown = (has) => setScanTorch(el, has);

  (host || document.body).append(el);
  br.ready();                                    // ixian:onload: C# sends what it has for this page
  /* Removes a counter that an older version left in the storage. */
  try { localStorage.removeItem('spixi.probe.scan'); } catch (e) { /* no storage */ }
  if (wasGranted) startScanRequest(el);
  return { el, bridge: br };
}

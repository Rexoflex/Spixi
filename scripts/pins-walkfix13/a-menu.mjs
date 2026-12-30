/* The menu of a message on the computer: attachContextMenuAnchors of the BUILT bundle in jsdom, with a layout that the pin gives. Breaks: breaks.mjs.
 *   W1 a message taller than the window, the three dots: the menu is at the height of the button and beside it, also when the end of the message is in view, and at the lower edge of a window with no more room; in a narrow
 *      pane it is above or below the button · W2 the same message, a right click: 8 px beside the point, at its height, on the side with room; never on the point, never outside the window · W3 a message with room above or below: the
 *      menu is there, its corner at the pointer, as wide as before · W4 a low window with no room above and below a message: beside the pointer · W5 a row of the chats list: above, below, or at the lower edge, always
 *      with its corner at the pointer.
 * LIMITS: jsdom has no layout: the real places, sizes and the closing click are measured in Chromium (looks.mjs). */
export default async function (h) {
  const { ok, root, readFileSync, join, JSDOM, sleep } = h, J = JSON.stringify, MW = 300;
  const dom = new JSDOM('<!DOCTYPE html><html data-desktop><body></body></html>', { runScripts: 'dangerously', pretendToBeVisual: true }), { window: W } = dom, d = W.document;
  for (const f of ['spixi.icons.js', 'spixi.bundle.js']) W.eval(readFileSync(join(root, 'Spixi/Resources/Raw/html', f), 'utf8'));
  const R = (l, t, w, hh) => ({ left: l, top: t, right: l + w, bottom: t + hh, width: w, height: hh, x: l, y: t });
  /* one menu: the window [w, h], the row [top, height], where the pointer is, the height of the menu, the three dots or null → [left, top, the height that is left to it] */
  const menu = async ({ win, row, at, mh = 269, dots = null, cls = 'c-bubble-row' }) => {
    const host = d.createElement('div'), el = d.createElement('div'); el.className = cls; host.append(el); d.body.append(host);
    host.getBoundingClientRect = () => R(0, 0, win[0], win[1]); el.getBoundingClientRect = () => R(80, row[0], win[0] - 160, row[1]);
    if (dots) { const b = d.createElement('button'); b.className = 'c-bubble-row__more'; b.getBoundingClientRect = () => R(dots[0], dots[1], 36, 36); el.append(b); }
    const off = W.Spixi.attachContextMenuAnchors({ host, rows: '.' + cls });
    el.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, clientX: at[0], clientY: at[1] }));
    const sheet = d.createElement('div'); sheet.className = 'c-sheet'; sheet.innerHTML = '<div class="c-msgmenu"></div>';
    Object.defineProperties(sheet, { offsetHeight: { value: mh }, offsetWidth: { value: MW } });
    host.append(sheet); await sleep(5); const s = sheet.style, box = [parseFloat(s.left), parseFloat(s.top), Math.min(mh, parseFloat(s.maxHeight) || mh)];
    off(); host.remove();
    box.inside = box[0] >= 0 && box[1] >= 0 && box[0] + MW <= win[0] && box[1] + box[2] <= win[1];
    box.on = (r) => box[0] <= r.right && box[0] + MW >= r.left && box[1] <= r.bottom && box[1] + box[2] >= r.top;
    return box;
  };
  const TALL = [-400, 1500], WIN = [900, 640];
  const row = (id, words, got, want) => ok(J(got) === J(want), 'walkfix13 (' + id + '): ' + words + ' — ' + J(got));
  {
    const got = {}, dots = async (win, r, b) => { const m = await menu({ win, row: r, at: [b[0] + 18, b[1] + 18], dots: b }); return [...m, m.inside, m.on(R(b[0], b[1], 36, 36))].join(); };
    got.theirs = await dots(WIN, TALL, [449, 200]); got.mine = await dots(WIN, TALL, [399, 92]); got.end = await dots(WIN, TALL, [449, 520]); got.right = await dots(WIN, TALL, [700, 200]);
    got.endInView = await dots([900, 1000], [-1100, 1200], [449, 40]); got.startInView = await dots([900, 1000], [700, 1200], [449, 900]); got.narrow = await dots([360, 640], TALL, [283, 302]);
    row('W1', 'a message taller than the window has its menu beside the three dots', got, { theirs: '493,200,269,true,false', mine: '443,92,269,true,false', end: '493,363,269,true,false', right: '392,200,269,true,false', endInView: '493,40,269,true,false', startInView: '493,723,269,true,false', narrow: '52,25,269,true,false' });
  }
  {
    const got = {}, right = async (win, r, at) => { const m = await menu({ win, row: r, at }); return [...m, m.inside, m.on(R(at[0], at[1], 0, 0))].join(); };
    got.middle = await right(WIN, TALL, [136, 200]); got.end = await right(WIN, TALL, [136, 600]); got.atRight = await right(WIN, TALL, [764, 200]); got.corner = await right(WIN, TALL, [880, 630]); got.narrow = await right([360, 640], TALL, [180, 320]); got.narrowEnd = await right([360, 640], TALL, [180, 600]);
    row('W2', 'a right click in it: the menu is beside the point', got, { middle: '144,200,269,true,false', end: '144,363,269,true,false', atRight: '456,200,269,true,false', corner: '572,363,269,true,false', narrow: '52,43,269,true,false', narrowEnd: '52,323,269,true,false' });
  }
  {
    const got = {}, at = async (r, p, o) => (await menu({ win: WIN, row: r, at: p, ...o })).join();
    got.above = await at([484, 34], [200, 500]); got.both = await at([300, 34], [200, 310]); got.below = await at([100, 34], [200, 110]); got.high = await at([50, 300], [200, 300]); got.edge = await at([484, 34], [880, 500]); got.dots = await at([484, 34], [505, 501], { dots: [487, 483] });
    row('W3', 'a message with room above or below has its menu there', got, { above: '200,211,269', both: '200,27,269', below: '200,138,269', high: '200,354,269', edge: '592,211,269', dots: '505,211,269' });
  }
  { const m = await menu({ win: [900, 420], row: [60, 200], at: [200, 80] }); row('W4', 'a low window: beside the pointer', [...m, m.inside], [208, 80, 269, true]); }
  {
    const got = {}, at = async (hh, r, p) => (await menu({ win: [400, hh], row: r, at: p, mh: 218, cls: 'c-chatlist-item' })).join();
    got.above = await at(640, [400, 66], [60, 433]); got.below = await at(640, [100, 66], [60, 133]); got.low = await at(360, [150, 66], [60, 183]); got.edge = await at(360, [150, 66], [390, 183]);
    row('W5', 'the menu of the chats list is where it was', got, { above: '60,178,218', below: '60,170,218', low: '60,134,218', edge: '92,134,218' });
  }
  W.close();
}

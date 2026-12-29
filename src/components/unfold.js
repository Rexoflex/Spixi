/**
 * A part that opens in its place: what stands under it moves with it, nothing jumps.
 *
 * unfold(part, open, { shut, done, swap })
 *   shut(on) — how the closed part looks; by default it is `hidden`. A part that keeps some lines (a cut text) gives its own.
 *   done()   — after the last frame; at once when there is no motion
 *   swap     — this part closes while another one opens: both take the same time, so what stands under them goes one way only
 * keepInPlace(row, change) — runs `change`, and while parts move `row` stays where it is on the screen: the scroller around
 *   it takes up what opens or closes above the row, as far as there is something to scroll.
 *
 * A call in the middle of a motion goes on from the height on the screen. A closing part takes no tap and no focus. The end
 * is the part's own height (auto). Reduced motion, or an engine without element.animate: at once.
 */
const UNFOLD_MS = { open: 220, shut: 180 };
const UNFOLD_EASE = 'cubic-bezier(0.2, 0, 0, 1)';
const UNFOLD_STYLES = ['overflow', 'boxSizing', 'height', 'opacity', 'marginTop', 'paddingTop', 'paddingBottom'];
const unfolding = new Map();   // part → its running animation

const unfoldPx = (v) => parseFloat(v) || 0;
const unfoldMoves = (part) => typeof part.animate === 'function'
  && !(typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

function unfoldScroller(node) {
  let n = node.parentElement;
  while (n && !/auto|scroll/.test(getComputedStyle(n).overflowY)) n = n.parentElement;
  return n;
}

/* the part as it is on the screen now, a running motion included */
function unfoldFrame(part) {
  const cs = getComputedStyle(part), opacity = parseFloat(cs.opacity);
  return {
    height: part.getBoundingClientRect().height + 'px', opacity: Number.isFinite(opacity) ? opacity : 1,
    marginTop: cs.marginTop || '0px', paddingTop: cs.paddingTop || '0px', paddingBottom: cs.paddingBottom || '0px',
  };
}

/* the closed end of a part that is open now. One that goes away takes the gap of its flex parent with it: a last frame with
   the gap would jump. */
function unfoldShutFrame(part, shut) {
  const none = { height: '0px', opacity: 0, marginTop: '-' + unfoldPx(getComputedStyle(part.parentElement || part).rowGap) + 'px', paddingTop: '0px', paddingBottom: '0px' };
  if (!shut) return none;
  const box = unfoldScroller(part), top = box && box.scrollTop;
  shut(true);
  const cut = unfoldFrame(part);
  shut(false);
  if (box) box.scrollTop = top;   // the shorter page can have moved it
  return unfoldPx(cut.height) ? cut : { ...none, marginTop: cut.marginTop };
}

export function unfold(part, open, { shut, done, swap } = {}) {
  const look = shut || ((on) => { part.hidden = on; });
  const run = unfolding.get(part);
  const now = run ? unfoldFrame(part) : null;
  if (run) { unfolding.delete(part); run.cancel(); }
  const settle = () => { for (const s of UNFOLD_STYLES) part.style[s] = ''; part.inert = false; };
  settle();
  if (!unfoldMoves(part)) { look(!open); if (done) done(); return; }

  look(false);
  const full = unfoldFrame(part), low = unfoldShutFrame(part, shut);
  const end = open ? full : low, start = now || (open ? low : full);
  const way = unfoldPx(full.height) - unfoldPx(low.height);
  const left = now && way > 0 ? Math.min(1, Math.abs(unfoldPx(end.height) - unfoldPx(start.height)) / way) : 1;

  part.style.overflow = 'hidden';
  part.style.boxSizing = 'border-box';
  part.inert = !open;
  if (!open) Object.assign(part.style, low);   // the frame after the last one still shows the closed part
  const a = part.animate([start, end], { duration: Math.max(60, Math.round((open || swap ? UNFOLD_MS.open : UNFOLD_MS.shut) * left)), easing: UNFOLD_EASE, fill: 'backwards' });
  unfolding.set(part, a);
  a.onfinish = () => {
    if (unfolding.get(part) !== a) return;   // a later call owns the part
    unfolding.delete(part);
    settle();
    look(!open);
    if (done) done();
  };
}

let unfoldKept = null;   // the last tap; it alone holds the scroller
export function keepInPlace(row, change) {
  const top = row.getBoundingClientRect().top, box = unfoldScroller(row);
  change();
  const tap = unfoldKept = {};
  const hold = () => {
    if (unfoldKept !== tap || !row.isConnected) return;
    const off = row.getBoundingClientRect().top - top;
    if (box && off) box.scrollTop += off;
    if (unfolding.size) requestAnimationFrame(hold);
  };
  hold();
}

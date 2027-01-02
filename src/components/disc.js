/* The colour of a round icon, from its name: 1 to DISC_GRADS, --disc-grad-<n> in base.css. The same icon always has
 * the same one. */
const DISC_GRADS = 11;   // red is not among them: it is for what destroys
export function discGrad(glyph) {
  let h = 2166136261;
  const s = String(glyph || '');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % DISC_GRADS) + 1;
}

/* The colours of a whole page, by their place: this order has neighbours that are far apart, so two icons beside
 * each other never look alike. The same rows always get the same colours. A red icon (error) stays red and takes no
 * turn; one without data-grad stays as it is. */
export const DISC_SEQUENCE = [7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];
export function spreadDiscs(root) {
  if (!root || !root.querySelectorAll) return;
  let i = 0;
  const walked = [];
  for (const d of root.querySelectorAll('.c-disc')) {
    if (d.dataset.hue === 'error' || !d.dataset.grad) continue;
    /* One with a colour of its own (data-grad-pin) keeps it, and still takes its turn, so the others do not change. */
    if (!d.dataset.gradPin) d.dataset.grad = String(DISC_SEQUENCE[i % DISC_SEQUENCE.length]);
    walked.push(d);
    i++;
  }
  /* Beside such a one the same colour can come: then the next one in the order that fits both neighbours. */
  walked.forEach((d, k) => {
    if (d.dataset.gradPin) return;
    const prev = walked[k - 1], next = walked[k + 1];
    const clash = (g) => (prev && prev.dataset.grad === g) || (next && next.dataset.grad === g);
    if (!clash(d.dataset.grad)) return;
    let at = DISC_SEQUENCE.indexOf(Number(d.dataset.grad));
    for (let n = 0; n < DISC_SEQUENCE.length && clash(d.dataset.grad); n++) {
      at = (at + 1) % DISC_SEQUENCE.length;
      d.dataset.grad = String(DISC_SEQUENCE[at]);
    }
  });
}

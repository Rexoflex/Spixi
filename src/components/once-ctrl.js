/** The object that a callback gets to answer: the first done(payload) or fail(msg) counts, every later call does
 * nothing. */
export function onceCtrl(onDone, onFail) {
  let used = false;
  const once = (fn) => (arg) => { if (used) return; used = true; fn(arg); };
  return { done: once(onDone), fail: once(onFail) };
}

/** once-ctrl: the control that an async callback gets with its value, `onSave(value, ctrl)`. The first of done(payload) and fail(msg)
 *  counts, every later call does nothing: one attempt has one answer. */
export function onceCtrl(onDone, onFail) {
  let used = false;
  const once = (fn) => (arg) => { if (used) return; used = true; fn(arg); };
  return { done: once(onDone), fail: once(onFail) };
}

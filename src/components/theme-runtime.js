/** The one way to change the theme of an open page. C# calls setTheme(name) on every page, by its bare name: a page
 * without that function throws before executeUiCommand can catch it. So every page must define it, the lock and the
 * first start too.
 * The name comes from C# and is final. Never ask matchMedia here: the WebView can think otherwise than the app. */

/** Sets the theme on the root, 'dark' or else 'light'. All transitions are off during the change, so that the page
 * changes in one picture. onApplied runs two frames later, for what a page works out from the theme in a script.
 * Returns true when the theme changed. */
export function applyPushedTheme(name, { onApplied, doc } = {}) {
  const d = doc || (typeof document === 'object' ? document : null);
  if (!d) return false;
  const t = name === 'dark' ? 'dark' : 'light';
  const r = d.documentElement;
  if (!r || r.dataset.theme === t) return false;
  try { r.classList.add('theme-switching'); } catch (e) { /* before the first picture */ }
  r.dataset.theme = t;
  const settle = () => {
    try { r.classList.remove('theme-switching'); } catch (e) { /* gone */ }
    if (typeof onApplied === 'function') {
      try { onApplied(t); } catch (e) { /* a throw of the page must not stop the change */ }
    }
  };
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => requestAnimationFrame(settle));
  } else {
    settle();
  }
  return true;
}


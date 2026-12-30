/* ==== small2 c-theme — Account opens in the theme of the app, whatever theme its document was made in
 *   t1 page — on the BUILT settings.html: with "System" a push of the choice does not change a document of another theme, the push of the theme after it does, at once and without a fade, and the page
 *      then knows it as the theme of the system; in a document that is right already, and with Light or Dark picked, the push changes nothing.
 *   t2 C# (SOURCE TEXT, comment-stripped) — the theme goes to the page right after the choice, when the page loads.
 * LIMITS (#1735): jsdom, no picture (looked at in Chromium: docs/review-brief-small2.md); the C# is text, not compiled code. Deliberate breaks: breaks.mjs. */
import { pageKit } from '../pins-pages1/kit.mjs';
export default async function (h) {
  const { ok, root, stripCode, readFileSync, join, sleep } = h, { boot } = pageKit(h);
  const row = (id, what, o) => { const bad = Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, '★ small2 ' + id + ' ' + what + ' — failing: ' + JSON.stringify(bad)); };
  const r = {}, s = await boot('settings.html', { mobile: true });
  try {
    const el = s.d.documentElement, theme = () => el.dataset.theme || 'light';
    let changes = 0; new s.W.MutationObserver((l) => { changes += l.length; }).observe(el, { attributes: true, attributeFilter: ['data-theme'] });
    const made = theme(), other = made === 'dark' ? 'light' : 'dark', pick = { light: '1', dark: '2' };
    s.push('setAppearance', '0'); await sleep(60);
    r.stays = theme() === made;                       // the page alone cannot know that its document is old
    s.push('setTheme', other); r.atOnce = theme() === other && el.classList.contains('theme-switching'); await sleep(120);
    r.settled = !el.classList.contains('theme-switching') && changes > 0;
    s.push('setAppearance', '0'); await sleep(60); r.kept = theme() === other;
    changes = 0; s.push('setTheme', other); await sleep(60); r.same = changes === 0;
    s.push('setAppearance', pick[made]); await sleep(60); const own = theme(); changes = 0; s.push('setTheme', made); await sleep(60); r.picked = own === made && changes === 0;
    r.noErr = s.errs.length === 0;
  } finally { s.W.close(); }
  row('t1', 'the Account page takes the theme that is pushed after the choice', r);
  const ST = stripCode(readFileSync(join(root, 'Spixi/Pages/Settings/SettingsPage.xaml.cs'), 'utf8')).replace(/\s+/g, ' ');
  row('t2', 'Account gets the theme when it loads', {
    push: ST.split('Utils.sendUiCommand(this, "setAppearance", ((int)selectedAppearance).ToString()); Utils.sendUiCommand(this, "setTheme", ThemeManager.getResolvedAppearanceName());').length === 2,
    load: ST.indexOf('private void onLoad()') > 0 && ST.indexOf('"setTheme", ThemeManager') > ST.indexOf('private void onLoad()'),
  });
}

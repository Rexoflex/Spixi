/* The name that a user gives a contact, and the way back to the contact's own name: the BUILT contact page in jsdom.
 *   N1  the field opens with the name that is shown, and the line under it says what an empty field does
 *   N2  a name saved as it opened sends nothing (also one with a line break, which a field of one line does not hold), a new one goes out one time;
 *       after Enter the pencil has the focus
 *   N3  an empty field sends the verb with nothing after it, and the page then shows the name that C# pushes; a push that was on its way with
 *       the old name does not close the editor
 *   N4  an equal name (there was nothing to reset) closes at the second push; without a push the editor closes by itself
 *   N5  a contact without a name opens an empty field; saved, it sends nothing
 *   N6  the line stands in all 14 languages
 * LIMIT: what the app does with the verb is read in the C# and in Core, not run here. Breaks: breaks.mjs in this folder. */
import { uiKit } from '../pins-s8/ui-kit.mjs';
export default async function (h) {
  const { ok, root, sleep, readFileSync, readdirSync, join } = h, { boot } = uiKit(h), ADDR = '4AbCdEfGhJkLmNpQrStUvWxYz23456789aBcDeFgHjKmAbCdEfGhJkLm1';
  const row = (id, what, r) => ok(Object.values(r).every((v) => v === true), 'lean1 (' + id + '): ' + what + ' — ' + JSON.stringify(r));
  const open = async (name) => {
    const s = await boot('contact_details.html', { wait: 1200 }), q = (x) => s.d.querySelector('.c-chat-info__' + x);
    for (const a of [['setContext', 'chat'], ['setRelation', 'contact'], ['setAddress', ADDR], ['setNickname', name], ['setAvatar', ''], ['setSharedGroups', ADDR], ['clearRecentActivity']]) s.push(...a);
    await sleep(300); s.sent.length = 0;
    const field = () => q('nick-input'), shown = () => (q('name').hidden ? null : q('name').textContent);
    return { ...s, field, shown, hint: () => (q('nick-hint').hidden ? '' : q('nick-hint').textContent), edit: () => q('nick-edit').click(),
      save: async (v) => { if (v !== undefined) field().value = v; field().dispatchEvent(new s.W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await sleep(60); }, verbs: () => s.sent.filter((v) => v.startsWith('ixian:userdefinednick')).join('|') };
  };
  const s = await open('Boss'); s.edit();
  row('N1', 'the field opens with the name that is shown, and one line says what an empty field does', { name: s.field().value === 'Boss', line: s.hint() === 'Leave it empty to use the contact’s own name.',
    under: s.d.querySelector('.c-chat-info__name-row').nextElementSibling === s.d.querySelector('.c-chat-info__nick-hint'), said: s.field().getAttribute('aria-describedby') === s.d.querySelector('.c-chat-info__nick-hint').id });
  await s.save(); const same = { quiet: s.verbs() === '', shut: !s.field() && s.shown() === 'Boss' && s.hint() === '' };
  s.edit(); await s.save('  Boss '); same.spaces = s.verbs() === '' && !s.field(); same.focus = s.d.activeElement === s.d.querySelector('.c-chat-info__nick-edit');
  const b = await open('Ana\nKova'); b.edit(); await b.save(); same.lineBreak = b.verbs() === '' && !b.field(); b.dom.window.close();
  s.edit(); await s.save('Chief'); row('N2', 'a name that did not change sends nothing, a new name goes out one time', { ...same, sent: s.verbs() === 'ixian:userdefinednick:Chief', shown: s.shown() === 'Chief' });
  s.push('setNickname', 'Chief'); await sleep(250); s.sent.length = 0;
  s.edit(); await s.save(''); const r = { sent: s.verbs() === 'ixian:userdefinednick:', waits: !!s.field() && s.field().disabled && s.shown() === null };
  s.push('setNickname', 'Chief'); await sleep(200); r.old = !!s.field() && s.shown() === null;
  s.push('setNickname', 'Ana'); r.atOnce = !s.field() && s.shown() === 'Ana'; r.focus = s.d.activeElement === s.d.querySelector('.c-chat-info__nick-edit'); await sleep(200); r.stays = s.shown() === 'Ana' && s.verbs() === 'ixian:userdefinednick:';
  row('N3', 'an empty field sends the reset, and the page shows the name that C# pushes after it, never the old one', r);
  s.edit(); await s.save(''); s.push('setNickname', 'Ana'); const e = { first: !!s.field() }; s.push('setNickname', 'Ana'); e.second = !s.field() && s.shown() === 'Ana';
  s.edit(); await s.save(''); await sleep(2700); e.alone = !s.field() && s.shown() === 'Ana';
  s.edit(); await s.save(''); const other = [...s.d.querySelectorAll('button')].find((x) => !x.closest('.c-chat-info') || /back/i.test(x.getAttribute('aria-label') || '')); other.focus(); await sleep(2700); e.elsewhere = !s.field() && s.d.activeElement !== s.d.querySelector('.c-chat-info__nick-edit');
  s.push('setNickname', 'Ana'); s.edit(); await s.save(''); s.d.querySelector('.c-chat-info__addr-row').focus(); s.push('setNickname', 'Bea'); await sleep(60); e.inside = s.shown() === 'Bea' && s.d.activeElement !== s.d.body;
  s.edit(); const g = s.field(), back2 = s.d.querySelector('.c-chat-info__addr-row'); g.value = 'Dora'; back2.focus(); await sleep(60); e.tab = !s.field() && s.d.activeElement !== s.d.querySelector('.c-chat-info__nick-edit') && s.shown() === 'Dora';
  row('N4', 'the editor always closes: at the second equal name, or by itself; the focus stays where the user went', e);
  const n = await open(''); n.edit(); const z = { empty: n.field().value === '' }; await n.save(); z.quiet = n.verbs() === '' && !n.field();
  row('N5', 'a contact without a name: the field is empty, and saving it so sends nothing', z);
  const dir = join(root, 'src/strings'), langs = readdirSync(dir).filter((f) => /^[a-z]{2}-[a-z]{2}\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')).nicknameResetHint);
  row('N6', 'the line stands in all languages, each in its own words', { all: langs.length === 14 && langs.every(Boolean), own: new Set(langs).size === 14, page: s.errs.concat(n.errs).length === 0 });
  s.dom.window.close(); n.dom.window.close();
}

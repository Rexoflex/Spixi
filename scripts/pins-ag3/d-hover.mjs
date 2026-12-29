/* The buttons of an agent chat under the mouse, pressed and with the keyboard. Breaks: breaks-b.mjs.
 *   H1 Copy on a code block and the line after the question: a hover only for a mouse, a stronger look when pressed; both are washes that let
 *      the ground through, so they show on any head; the press
 *      stands after the hover and nothing after them paints over · H2 the same for the tools of the field and the button of its size · H3 nothing in agent.css
 *      and nothing of Copy (format-bar.css) takes the focus ring of a button away
 * LIMITS: source text of the style sheets and the values of the tokens; another spelling of the same rule is a red row. The tones on the grounds
 * (light, dark, Calm, other canvases) were measured on painted pixels in Chromium, by hand. */
export default async function (h) {
  const { ok, root, stripCssComments, readFileSync, join } = h;
  const css = (f) => stripCssComments(readFileSync(join(root, 'src/styles', f), 'utf8')), agent = css('agent.css'), copy = css('components/format-bar.css');
  const rules = (t, mouse = false, from = 0) => [...t.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap((m) => m[1].split(',').map((x) => ({ sel: x.trim(), text: m[2], mouse, at: from + m.index + m[1].length })));
  const MOUSE = /@media \(hover: hover\) and \(pointer: fine\) \{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g;
  /* every rule of a sheet in its order; the ones for a mouse only are marked */
  const read = (t) => [...[...t.matchAll(MOUSE)].flatMap((m) => rules(m[1], true, m.index + m[0].indexOf(m[1]))), ...rules(t.replace(MOUSE, (m) => ' '.repeat(m.length)))].sort((a, b) => a.at - b.at);
  const sheets = [read(agent), read(copy)];
  /* the share of ink in a wash, light and dark: the hover is weaker than the press in both */
  const share = (n) => [...css('tokens.css').matchAll(new RegExp('--' + n + ':\\s*rgba\\([^)]*,\\s*([\\d.]+)\\)', 'g'))].map((m) => +m[1]);
  const soft = share('surface-press-row'), firm = share('surface-press-row-hover');
  const stronger = soft.length === 2 && firm.length === 2 && soft.every((x, i) => x > 0 && x < firm[i] && firm[i] < 1);
  /* what paints: the last rule of a state wins, so the hover comes after the rest and the press after the hover, one rule for each */
  const paints = (r) => /(?:^|[;\s])background(?:-color|-image)?:/.test(r.text), ground = (r, token) => new RegExp('(?:^|[;\\s])background(?:-color|-image)?:[^;]*var\\(--' + token + '\\)').test(r.text);
  const both = (sel, a = 'surface-press-row', p = 'surface-press-row-hover') => {
    const list = sheets.find((l) => l.some((r) => r.sel.startsWith(sel))) || [], of = (x) => list.filter((r) => r.sel === sel + x && paints(r)), hover = of(':hover'), press = of(':active'), rest = of('');
    return [hover.length === 1 && hover[0].mouse && ground(hover[0], a), press.length === 1 && !press[0].mouse && ground(press[0], p), hover.length === 1 && press.length === 1 && hover[0].at < press[0].at && rest.every((r) => r.at < hover[0].at)].map(Number).join('');
  };
  const stuck = [...sheets[0].filter((r) => /:hover/.test(r.sel)), ...sheets[1].filter((r) => /c-code-copy[^{]*:hover/.test(r.sel))].filter((r) => !r.mouse).map((r) => r.sel);
  const one = ['.c-code-copy', '.c-agent-asked__pill'].map((x) => both(x));
  ok(one.join() === '111,111' && stronger && !stuck.length, 'ag3 D (H1): Copy and the line after the question have a hover for a mouse only and a stronger press — ' + JSON.stringify([one, soft, firm, stuck]));
  const F = '.c-composer[data-agent-field] ', tools = [both('.c-agent-size'), both(F + '.c-composer__attach'), both(F + '.c-fmtbar-toggle[aria-pressed="false"]'), both(F + '.c-fmtbar-toggle[aria-pressed="true"]', 'surface-action-hover', 'surface-action-pressed')];
  ok(tools.join() === '111,111,111,111', 'ag3 D (H2): attach, Aa (off and on) and the button of the size have a hover and a press of their own — ' + tools.join());
  const ring = rules(css('base.css')).some((r) => r.sel === ':focus-visible' && /outline:\s*var\(--outline-width/.test(r.text)), gone = [...sheets[0], ...sheets[1].filter((r) => /c-code-copy/.test(r.sel))].filter((r) => /(?:^|[;\s])outline(?:-style|-width)?:\s*(?:none|0)/.test(r.text)).map((r) => r.sel);
  ok(ring && !gone.length, 'ag3 D (H3): every button keeps the focus ring of the app — ' + JSON.stringify([ring, gone]));
}

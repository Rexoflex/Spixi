/* The buttons of an agent chat under the mouse, pressed and with the keyboard. Breaks: breaks-b.mjs.
 *   H1 Copy on a code block and the line after the question: a hover only for a mouse, a stronger look when pressed; both are washes that let
 *      the ground through, so they show on any head · H2 the same for the tools of the field and the button of its size · H3 nothing in agent.css
 *      takes the focus ring of a button away
 * LIMITS: source text of the style sheets and the values of the tokens; another spelling of the same rule is a red row. The tones on the grounds
 * (light, dark, Calm, other canvases) were measured on painted pixels in Chromium, by hand. */
export default async function (h) {
  const { ok, root, stripCssComments, readFileSync, join } = h;
  const css = (f) => stripCssComments(readFileSync(join(root, 'src/styles', f), 'utf8')), agent = css('agent.css');
  const rules = (t) => [...t.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap((m) => m[1].split(',').map((x) => [x.trim(), m[2]]));
  const MOUSE = /@media \(hover: hover\) and \(pointer: fine\) \{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g;
  const mouse = rules([...agent.matchAll(MOUSE)].map((m) => m[1]).join('\n')), every = rules(agent.replace(MOUSE, ''));
  /* the share of ink in a wash, light and dark: the hover is weaker than the press in both */
  const share = (n) => [...css('tokens.css').matchAll(new RegExp('--' + n + ':\\s*rgba\\([^)]*,\\s*([\\d.]+)\\)', 'g'))].map((m) => +m[1]);
  const soft = share('surface-press-row'), firm = share('surface-press-row-hover');
  const stronger = soft.length === 2 && firm.length === 2 && soft.every((x, i) => x > 0 && x < firm[i] && firm[i] < 1);
  const has = (list, sel, token) => list.filter(([x, d]) => x === sel && new RegExp('(?:^|[;\\s])background(?:-color|-image)?:[^;]*var\\(--' + token + '\\)').test(d)).length;
  const both = (sel, a = 'surface-press-row', p = 'surface-press-row-hover') => has(mouse, sel + ':hover', a) + '' + has(every, sel + ':active', p);
  const stuck = every.filter(([x]) => /:hover/.test(x) && /c-agent-|data-agent-field/.test(x)).map(([x]) => x);
  const one = ['.c-agent-md__copy', '.c-agent-asked__pill'].map((x) => both(x));
  ok(one.join() === '11,11' && stronger && !stuck.length, 'ag3 D (H1): Copy and the line after the question have a hover for a mouse only and a stronger press — ' + JSON.stringify([one, soft, firm, stuck]));
  const F = '.c-composer[data-agent-field] ', tools = [both('.c-agent-size'), both(F + '.c-composer__attach'), both(F + '.c-fmtbar-toggle[aria-pressed="false"]'), both(F + '.c-fmtbar-toggle[aria-pressed="true"]', 'surface-action-hover', 'surface-action-pressed')];
  ok(tools.join() === '11,11,11,11', 'ag3 D (H2): attach, Aa (off and on) and the button of the size have a hover and a press of their own — ' + tools.join());
  const ring = rules(css('base.css')).some(([x, d]) => x === ':focus-visible' && /outline:\s*var\(--outline-width/.test(d)), gone = rules(agent).filter(([, d]) => /(?:^|[;\s])outline(?:-style|-width)?:\s*(?:none|0)/.test(d)).map(([x]) => x);
  ok(ring && !gone.length, 'ag3 D (H3): every button keeps the focus ring of the app — ' + JSON.stringify([ring, gone]));
}

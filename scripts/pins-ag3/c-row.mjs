/* The row of an agent's text: 8 px of space on each side, as the message field; in select mode the check circle at the inset of every other row. Breaks: breaks-b.mjs.
 *   R1 one rule gives the row its outer space (8, less the space of the scroll bar) and its inset (12); in select mode the two together are the inset of every
 *      row (16); no other rule of agent.css changes a side of the row · R2 the row and the dot of the check circle read that one inset, so they follow it
 * LIMITS: source text of the style sheets and the values of the tokens; another spelling of the same rule is a red row. The places of the text, of the
 * circles and of the ground are measured in Chromium: layout.mjs, part "row". */
export default async function (h) {
  const { ok, root, stripCssComments, readFileSync, join } = h;
  const css = (f) => stripCssComments(readFileSync(join(root, 'src/styles', f), 'utf8'));
  const rules = (t) => [...t.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/@media[^{]*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g, '$1').matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap((m) => m[1].split(',').map((x) => [x.trim(), m[2]]));
  const token = (n) => parseFloat((new RegExp('--' + n + ':\\s*([\\d.]+)px').exec(css('tokens.css')) || [])[1]);
  const val = (d, p) => { const m = new RegExp('(?:^|;)\\s*' + p + ':\\s*var\\(--([\\w-]+)\\)\\s*(?:;|$)').exec(d || ''); return m ? token(m[1]) : NaN; };
  const agent = rules(css('agent.css')), ROW = ':root[data-agent-chat] .c-bubble-row[data-agent-text]', own = agent.filter(([x]) => x === ROW).map(([, d]) => d);
  const base = rules(css('components/message-bubble.css')).find(([x, d]) => x === '.c-bubble-row' && /--bubble-row-inset/.test(d)) || ['', ''];
  /* another rule on the row itself (its states too, not its parts) that moves a side */
  const more = agent.filter(([x, d]) => /\[data-agent-text\](?:\[[^\]]*\]|:[\w-]+)*$/.test(x) && x !== ROW && /(?:^|;)\s*(?:margin(?:-inline[\w-]*|-left|-right)?|padding(?:-inline[\w-]*|-left|-right)?|--bubble-row-inset|width)\s*:/.test(d)).map(([x]) => x);
  const edge = (d) => { const m = /--agent-edge: (?:max\(0px, )?calc\(var\(--([\w-]+)\) - var\(--log-gutter, 0px\)\)/.exec(d || ''); return m ? token(m[1]) : NaN; };
  const out = /margin-inline: var\(--agent-edge\)/.test(own[0] || '') ? edge(own[0]) : NaN, inset = val(own[0], '--bubble-row-inset'), every = val(base[1], '--bubble-row-inset');
  const SEL = ':root[data-agent-chat] [data-selecting] .c-bubble-row[data-agent-text]', sel = agent.filter(([x]) => x === SEL).map(([, d]) => d.trim()), at = more.indexOf(SEL); if (at >= 0) more.splice(at, 1);
  ok(own.length === 2 && out === 8 && edge(own[1]) === 8 && inset === 12 && sel.join() === '--bubble-row-inset: calc(var(--spacing-16) - var(--agent-edge));' && every === token('spacing-16') && !more.length, 'ag3 C (R1): an agent\'s text has 8 px of space on each side; in select mode its circle stands at the inset of every row — ' + JSON.stringify([own.length, out, inset, every, sel, more]));
  const tick = rules(css('components/chat-select.css')).find(([x]) => x === '[data-selecting] .c-bubble-row[data-selected]::after') || ['', ''];
  ok(/padding-inline: var\(--bubble-row-inset\)/.test(base[1]) && /inset-inline-start: calc\(var\(--bubble-row-inset/.test(tick[1]) && !agent.some(([x, d]) => /::(?:before|after)$/.test(x) && /data-agent-text/.test(x) && /inset-inline|margin-inline|(?:^|;)\s*(?:left|right)\s*:/.test(d)), 'ag3 C (R2): the check circle and its dot stand on the inset of the row, with no place of their own in an agent chat');
}

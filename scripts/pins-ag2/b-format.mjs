/* The text of an agent's answer as nodes (src/components/agent-format.js), run from the built bundle in jsdom. Breaks: breaks-b.mjs.
 *   F1 the subset, by the vectors of vectors.json · F2 hostile texts: only the tags, attributes and values of the module, no link and
 *   no address · F3 a link by label is text · F4 the limits and the time · F5 each prefix of a long answer renders, loses
 *   no letter, and the node that grew is equal to a new one · F6 what does not change keeps its node ·
 *   F7 the links of an answer are the links of a normal chat: the same addresses at the same places.
 * LIMITS: no name of F7 holds a line break or a "|" (there a normal chat takes the name over the edge of a line or a cell). jsdom has no layout; the look, the contrast and the fade of a side were measured in Chrome. F4 measures a ratio, not a speed. */
import { pathToFileURL } from 'node:url';
import { formatKit, plainHtml, ANSWER } from './b-kit.mjs';
export default async function (h) {
  const { ok, root, readFileSync, join } = h;
  const K = formatKit(h), s = await K.boot({ state: null }), { parseAgentText, renderAgentText, growAgentText, AGENT_TEXT_MAX } = s.W.Spixi;
  const same = (n) => n.innerHTML.replace(/agent-md-\d+/g, 'agent-md-N').replace(/ class=""/g, '');
  {
    const V = JSON.parse(readFileSync(join(root, 'scripts/pins-ag2/vectors.json'), 'utf8'));
    const bad = V.filter(([t, want]) => plainHtml(renderAgentText(t)) !== want).map(([t]) => t);
    ok(V.length >= 45 && bad.length === 0, 'ag2 B (F1): each of the ' + V.length + ' vectors gives its nodes — ' + JSON.stringify(bad.slice(0, 4)));
  }
  /* every node, attribute and value must come from the module */
  const TAGS = /^(?:div|p|h3|h4|hr|blockquote|ul|ol|li|span|strong|em|s|code|pre|button|table|thead|tbody|tr|th|td|svg|path)$/;
  const VALUE = { class: /^(?:c-agent-md__[a-z0-9]+(?: c-agent-md__(?:end|mid|list3|list4))?|c-code-copy(?:__said)?|c-icon[\w -]*)$/, dir: /^(?:auto|ltr|rtl)$/, role: /^(?:list|region|status)$/, tabindex: /^0$/, scope: /^col$/, colspan: /^\d{1,2}$/, type: /^button$/, id: /^agent-md-\d+$/,
    'aria-labelledby': /^agent-md-\d+$/, 'aria-label': /^Code$/, 'aria-hidden': /^true$/, 'aria-live': /^off$/ };
  const foreign = (n, spy = []) => {
    const out = [];
    for (const e of n.querySelectorAll('*')) {
      if (!TAGS.test(e.localName)) out.push('<' + e.localName + '>');
      if (e.closest('svg')) { if (!e.closest('.c-code-copy, .c-agent-md__sign')) out.push('svg'); continue; }
      for (const a of e.attributes) {
        if (a.name === 'class' && !a.value && e.localName === 'span') continue;
        else if (!VALUE[a.name] || !VALUE[a.name].test(a.value)) out.push(a.name + '=' + a.value);
      }
      if (e.localName === 'button' && !(e.className === 'c-code-copy' && e.parentNode.nextSibling.localName === 'pre')) out.push('button');
    }
    return [...new Set([...out, ...spy])];
  };
  {
    const HOSTILE = ['<img src=x onerror=alert(1)><script>alert(1)</script>', '| <b onclick=x>a</b> | <iframe src=//e.co> |\n|---|---|\n| <style>*{}</style> | <a href=//e.co>x</a> |', '```"><img src=x>\n</code></pre><script>1</script>\n```', '- <svg onload=1>\n# <h1 style="x">\n> <form action=//e.co>',
      '![x](https://e.co/a.png) ![x](data:image/png;base64,AA)', '[a](javascript:alert(1)) [a](JaVaScRiPt:1) [a](data:text/html,1) [a](file:///etc) [a](ixian:sendfile) [a](//e.co)', '[<b>x</b>](https://e.co/"onclick="x) [x](https://e.co/<b>)', '[x](https://e.co/ onclick=1)',
      '1. <li class="c-tcard">\n999999999) x', '<div class="c-agent-ask__card"><button>Approve</button></div>', '`<b>`', '&lt;script&gt;', '[`<img src=x>`](https://e.co)', '| a | b |\n|---|---|\n| ' + '\u202e' + '[x](https://e.co) |'];
    const res = HOSTILE.map((t) => [t, foreign(renderAgentText(t))]).concat([[ANSWER, foreign(renderAgentText(ANSWER))]]);
    const lost = HOSTILE.slice(0, 6).filter((t) => { const got = renderAgentText(t).textContent; return !(t.match(/<[^>|]*>|\]\([^)]*\)/g) || []).every((x) => got.includes(x)); });
    ok(res.every(([, f]) => !f.length) && !lost.length, 'ag2 B (F2): HTML, handlers, images and other schemes stay text, and every tag, attribute and value is one of the module — ' + JSON.stringify(res.filter(([, f]) => f.length).slice(0, 3)) + JSON.stringify(lost));
  }
  {
    /* "[label](address)" is text: every letter of it is there, the module makes no link, and the plain run goes to the shell whole, so that it finds the address itself */
    const TEXTS = ['[https://bank.com](https://evil.com/a)', '[x](https://b\u00fccher.example/)', '# [x](https://evil.com)', '> [x](https://evil.com/a_b)', '[x](javascript:alert(1))', '[\u200b](https://evil.com)', '[bank.com' + '\u00a0'.repeat(200) + '](https://evil.com)', '![x](https://evil.com/a.png)', '[a](https://e.co/<[b](https://evil.com))'], bad = [];
    for (const t of TEXTS) { const got = [], n = renderAgentText(t, { onText: (run, p) => { got.push(run); p.append(run); } }), plain = t.replace(/^[#>] /, ''); if (n.textContent !== plain || got.join('|') !== plain || n.querySelector('a, [role="link"], [title], [href]')) bad.push([t, got]); }
    const cell = renderAgentText('| [x](https://evil.com) | b |\n|-|-|\n|1|2|'); if (cell.querySelector('th').textContent !== '[x](https://evil.com)') bad.push('cell');
    ok(!bad.length, 'ag2 B (F3): a link by label stays the text that it is, so no label hides an address — ' + JSON.stringify(bad));
  }
  {
    const N = 64000, fill = (x) => x.repeat(Math.ceil(N / x.length)).slice(0, N), time = (t) => { let best = 1e9; for (let i = 0; i < 3; i++) { const a = performance.now(); parseAgentText(t); best = Math.min(best, performance.now() - a); } return best; };
    const slow = [];
    /* one line that a search could read again and again: [half, whole] */
    for (const [name, half, full] of [['fence', '~'.repeat(N / 2) + '`', '~'.repeat(N - 1) + '`'], ['space', ' '.repeat(N / 2) + '`', ' '.repeat(N - 1) + '`']]) { const a = time(half), b = time(full); if (b > 60 && b > 3.2 * a) slow.push([name, Math.round(a), Math.round(b)]); }
    for (const x of ['*a **b ', '[a](https://e.co/*，.)', '*', '`a ', '` `` ``` ', '[a](https://', '[', '|a', '|a|b|\n|-|-|\n', '- ', '- a\n\n', '> ', '```\n', '~~a _b ', 'https://a.b/ ', 'a.', '*_~~`[', '\\*']) { const half = time(fill(x).slice(0, N / 2)), full = time(fill(x)); if (full > 60 && full > 3.2 * half) slow.push([x, Math.round(half), Math.round(full)]); }
    /* A text that gets links is read by the code of a normal chat too, line by line; link-rule.js is slow on some of them ("a.a.a", a row of brackets) in every
       chat. Here it reads a line three times, not once more for each place that asks: a ratio to one search, for a busy machine too */
    for (const x of ['https://e.co/_', '*https://e.co* ', '|e.co', '`e.co*', 'a.', '|a.b|c|\n|-|-|\n', '- e.co/*\n', 0]) {
      const t = x ? x.repeat(4096).slice(0, 4096) : 'x\n| a.co/' + ')'.repeat(4000) + ' | *b* |\n|-|-|\n'; let one = 1e9;
      for (let i = 0; i < 3; i++) { const a = performance.now(); s.W.Spixi.formatSpans('*' + t.slice(1)); one = Math.min(one, performance.now() - a); }
      const ms = time(t); if (ms > 4.4 * one + 40) slow.push([x || 'head', Math.round(one), Math.round(ms)]);
    }
    const deep = '*a **b '.repeat(400) + 'c** d* '.repeat(400), depth = (n) => Math.max(0, ...[...n.children].map((c) => 1 + depth(c)));
    const cols = (n) => '|' + 'a|'.repeat(n) + '\n|' + '-|'.repeat(n) + '\n|' + 'b|'.repeat(n), count = (t, q) => renderAgentText(t).querySelectorAll(q).length;
    const rows = renderAgentText('|a|b|\n|-|-|\n' + '|c|d|\n'.repeat(250)), nest = Array.from({ length: 300 }, (_, i) => ' '.repeat(i) + '- x' + i).join('\n');
    const big = 'x\n**' + 'a'.repeat(AGENT_TEXT_MAX) + '**', many = '- **a**\n'.repeat(7000), empty = ('|' + 'a|'.repeat(20) + '\n|' + '-|'.repeat(20) + '\n' + '|\n'.repeat(200) + '\n').repeat(18);
    const got = { deep: depth(renderAgentText(deep)) <= 8 && renderAgentText(deep).textContent.replace(/[*\s]/g, '') === deep.replace(/[*\s]/g, ''), cols: count(cols(20), 'th') === 20 && count(cols(21), 'table') === 0 && renderAgentText(cols(1000)).textContent === cols(1000),
      rows: rows.querySelectorAll('tbody tr').length === 200 && rows.textContent.match(/c/g).length === 250, list: depth(renderAgentText(nest)) <= 6 && renderAgentText(nest).textContent.match(/x\d+/g).length === 300,
      all: renderAgentText(big).children.length === 1 && renderAgentText(big).textContent === big, parts: count(many, '*') < 14000 && renderAgentText(many).textContent.match(/a/g).length === 7000, fence: count('`'.repeat(N), 'pre') === 1, cells: count(empty, 'td, th') < 4200, cards: count('~~~\n~~~\n'.repeat(7000), '*') < 6000 && count('||a\n-|-\n\n'.repeat(9000), '*') < 6000 };
    ok(!slow.length && Object.values(got).every(Boolean), 'ag2 B (F4): the time grows with the length, and above a limit (length, parts, depth, columns, rows) the text is plain and whole — ' + JSON.stringify({ slow, got }));
  }
  {
    /* what a reader must find of a text, in its order: letters and digits, with no language word */
    const letters = (t) => t.replace(/\p{P}|\p{S}|\s/gu, '');
    const seen = (n) => { const c = n.cloneNode(true); c.querySelectorAll('.c-agent-md__bar').forEach((x) => x.remove()); return letters(c.textContent); };
    const meant = (t) => letters(t.replace(/^(\s*```)\w*/gm, '$1'));
    const live = renderAgentText(''), errs = [], lost = [], other = [];
    for (let i = 1; i <= ANSWER.length; i++) {
      const t = ANSWER.slice(0, i);
      try { const n = renderAgentText(t); if (seen(n) !== meant(t)) lost.push(i); growAgentText(live, t); if (same(live) !== same(n)) other.push(i); if (foreign(n).length) errs.push(i); } catch (e) { errs.push(i + ' ' + e.message); }
    }
    /* and in larger steps, backwards, and to another text */
    for (const step of [7, 60, 333]) { const n = renderAgentText(''); for (let i = step; i < ANSWER.length + step; i += step) growAgentText(n, ANSWER.slice(0, i)); if (same(n) !== same(renderAgentText(ANSWER))) other.push('step ' + step); growAgentText(n, ANSWER.slice(0, 300)); if (same(n) !== same(renderAgentText(ANSWER.slice(0, 300)))) other.push('back'); growAgentText(n, 'x'); if (same(n) !== same(renderAgentText('x'))) other.push('new'); }
    /* a last line that was read as the start of something, and is not */
    for (const [from, to] of [['- a\n  -', '- a\n  -\n\nfoo'], ['- a\n-', '- a\n--'], ['```\na\n``', '```\na\n``b'], ['|a|b|\n|-|-|', '|a|b|\n|-|-|-|'], ['```\na', '~~~\na'], ['1. a', '- a'], ['9. a', '9. a\n10. b'], ['- a\n  -\nb', '- a\n  -'], ['1. ```\na', '2. ```\na'], ['- a\n  - ```\n    b', '- a\n  1. ```\n     b\n     ```\n- c'], ['e.co/a b', '```e.co/a b\nc\n```'], ['1. ``', '1. ```sh\n   a\n   ```\n2. b']]) { const n = renderAgentText(from); growAgentText(n, to); if (same(n) !== same(renderAgentText(to))) other.push(to); }
    ok(!errs.length && !lost.length && !other.length, 'ag2 B (F5): each of the ' + ANSWER.length + ' prefixes renders with no error and no lost letter, and the node that grew equals a new one — ' + JSON.stringify({ errs: errs.slice(0, 3), lost: lost.slice(0, 5), other: other.slice(0, 5) }));
  }
  {
    const cut = (x, plus) => ANSWER.slice(0, ANSWER.indexOf(x) + plus), keep = (from, to, q) => { const n = renderAgentText(from), was = q.map((x) => n.querySelector(x)); if (was.some((x) => !x)) return 'none'; growAgentText(n, to); return q.every((x, i) => n.querySelector(x) === was[i] && was[i].isConnected === false && n.contains(was[i])); };
    const code = cut('tail -n', 3), closed = cut('```\n\n>', 5), row = cut('| Photos', 5), doc = s.d.body;
    const n = renderAgentText(code); doc.append(n); const r = s.d.createRange(), t = n.querySelector('pre code').firstChild; r.setStart(t, 1); r.setEnd(t, 6); s.W.getSelection().removeAllRanges(); s.W.getSelection().addRange(r); const was = String(s.W.getSelection()); growAgentText(n, closed); const sel = String(s.W.getSelection()) === was && was === 'd /sr'; n.remove();
    const got = { above: keep(code, ANSWER, ['h3', '.c-agent-md__p', 'ul', 'table', 'pre']), code: keep(code, closed, ['pre', 'pre code', '.c-code-copy']), table: keep(row, ANSWER, ['.c-agent-md__scroll', 'tbody tr']), list: keep(cut('- Photos', 8), ANSWER, ['ul', 'ul > li']), sel };
    ok(Object.values(got).every((x) => x === true), 'ag2 B (F6): what stands above, the open code block, the first rows of a table and of a list keep their nodes, and a selection in the code stays — ' + JSON.stringify(got));
  }
  {
    /* drawn by the bubble, as on the page: the names (@…) come out first. The address of each link, and the letters before it, in the order of the text */
    const { createMessageBubble } = s.W.Spixi, W = s.W, bad = [], mention = { names: ['Bob Ray', 'Atlas'], self: ['me'] }, renderFormat = null;
    const links = (renderText, t) => {
      const got = []; let before = '';
      const w = W.document.createTreeWalker(createMessageBubble({ text: t, mention, renderText, onLinkClick() {} }).querySelector('.c-bubble__text'), 5);
      for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.nodeType === 3) { if (!n.parentNode.closest('.c-code-copy')) before += n.data.replace(/[^\p{L}\p{N}]/gu, ''); } else if (n.classList.contains('c-bubble__link')) got.push(n.title + ' after ' + before); }
      return got;
    };
    const HOSTS = ['https://e.co', 'example.com', 'www.e.org'], TAILS = ['/a', '/?q=*.*', '/f(*)', '/?p=$.a[*]', '/?g=**.**', '/?q=~~!~~', '/a_b_', '/?q=_a_&b=*c*', '/X_(a_)', '/?u=https://i.co/_n_&m', '/__init__.py', '/?u=[t](https://i.co/x)&q=_a_&m', '/Москва_—_Петушки_(поэма)', '/?q=*苹果*、*香蕉*&p=2', '/a|b', '/*', '/x**'];
    const FRAMES = ['X', '**X**', '*X*', '_X_', '__X__', '~X~', '~~X~~', '***X***', '`X`', '`c`X', '(see **X**)', '(See _X_.)', '[Docs](X)', '**[Docs](X)** and X', '**Docs: X**, **skip *.tmp: X**', '__Docs: X__, __Code: X__', '安装Node.js**最新版**后打开：**X**', 'API**X**，**X**。', '_X_，中文', '*try X now*', '**a** X *b*', 'a_b X c_d', '@X x.X', '`` a ` X `` b', '\\`X`', '```a``` X', '@example.com/a,X', '@acme.io/?u=X中', '@www.x.org,X*b*', '@a_b.example.com/x,*X*', 'site.org/x-@Bob Ray,X', '- @acme.io/b，**X**中', '|a|b|\n|-|-|\n|@x.co/a,X|c|', '| a | b |\n|---|---|\n| ana@e.co | X |',
      '# X', '## **a:** X #', '- X', '* *a* **X**', '1. a\n   *X*\n2) X', '> **X**', '- a\n  - _X_', '| a | b |\n|---|---|\n| X | **X** |', '|a|b|\n|-|-|\n|X|X|\n| *X | X* |', '| **X** | b |\n|---|---|\n| `c | X` |', '|X|b|\n|-|-|\n|1|X', 'a\n\n---\nX\n\nX', 'X\nX'];
    let n = 0, some = 0;
    for (const host of HOSTS) for (const tail of TAILS) for (const f of FRAMES) { const t = f.replaceAll('X', () => host + tail), want = links(renderFormat, t); n++; some += want.length; if (links(renderAgentText, t).join('\n') !== want.join('\n')) bad.push(t); }
    /* over the budget of parts the rest is plain, but its links are the same */
    const t = '|' + 'a|'.repeat(20) + '\n|' + '-|'.repeat(20) + '\n' + '|\n'.repeat(199) + '**https://e.co/a** `https://e.co/b` *c https://e.co/d*'; if (links(renderAgentText, t).join() !== links(renderFormat, t).join() || links(renderFormat, t).length !== 2) bad.push('over the budget');
    /* above 4,096 characters no chat has a link: there the line has the formatting */
    if (!/<strong>a<\/strong> https/.test(renderAgentText('**a** https://e.co ' + 'x'.repeat(4100)).innerHTML)) bad.push('long');
    ok(n > 1500 && some > 1500 && !bad.length, 'ag2 B (F7): ' + n + ' texts with an address: an answer has the ' + some + ' links of a normal chat, each with the same address at the same place — ' + JSON.stringify(bad.slice(0, 4)));
  }
  s.close();
}

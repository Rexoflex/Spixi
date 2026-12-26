/* revfix4, the limit of the format pass (src/components/msg-format.js, run here with a jsdom document). Breaks: breaks.mjs.
 *   F1 a text of more than 4 096 characters has at most 200 marks of all kinds together, counted from its start; the rest is the text as it
 *      was typed; the page, the bar (formatSpans) and the strip agree (but for the newline beside a block, which the page leaves out) · F2 a text of up to 4 096 characters has no limit, and its marks are the ones that
 *      its lines have when each is read alone (how an agent chat reads a line with an address) · F3 the 200th mark is drawn, the 201st not, for
 *      each kind; a long text with 150 marks keeps them all.
 * LIMITS: the time is not pinned here (it is measured in a real browser: docs/review-brief-revfix4.md); the number of nodes is. */
import { pathToFileURL } from 'node:url';
export default async function (h) {
  const { ok, root, join, JSDOM } = h, was = globalThis.document;
  const M = await import(pathToFileURL(join(root, 'src/components/msg-format.js')).href), dom = new JSDOM('<!doctype html><div></div>');
  globalThis.document = dom.window.document;
  try {
    const draw = (t) => { const d = dom.window.document.createElement('div'); d.append(M.renderFormat(t)); return d; };
    const look = (t) => { const d = draw(t); return { marks: d.querySelectorAll('*').length, spans: M.formatSpans(t).length, same: M.stripFormat(t).replace(/\n/g, '') === d.textContent.replace(/\n/g, ''), text: d.textContent }; };
    const over = { code: '`a', bold: '*a* ', nest: '_*~a~*_ ', block: '```\na\n```\n', mix: '*a* `b` _c_ ~d~ _*e*_\n```\nf\n```\n' };
    const out = {}; let fine = true;
    for (const [k, part] of Object.entries(over)) {
      const t = part.repeat(Math.ceil(64000 / part.length)).slice(0, 64000), r = look(t), last = M.formatSpans(t).reduce((n, s) => Math.max(n, s[2]), 0);
      out[k] = [r.marks, r.spans, r.same]; fine = fine && r.marks === 200 && r.spans === 200 && r.same && r.text.endsWith(t.slice(last).trimStart());
    }
    ok(fine, 'revfix4 (F1): a long text has at most 200 marks, the rest stays as it was typed, and the page, the bar and the strip agree — ' + JSON.stringify(out));
    const line = '*b* `c` _*~d~*_ https://a.example/x_y_ ', small = (line + '\n').repeat(200).slice(0, 4096), spans = M.formatSpans(small), alone = []; let at = 0;
    for (const l of small.split('\n')) { for (const [k, a, b] of M.formatSpans(l)) alone.push([k, a + at, b + at].join()); at += l.length + 1; }
    const chips = look('`a'.repeat(2048)), dense = look('_*~a~*_'.repeat(585));
    ok(spans.length > 500 && spans.map((s) => s.join()).sort().join('|') === alone.sort().join('|') && chips.marks === 1024 && dense.marks === 1755, 'revfix4 (F2): up to 4 096 characters there is no limit, and each line has the marks that it has alone — ' + [spans.length, alone.length, chips.marks, dense.marks]);
    const pad = '\n' + 'plain words '.repeat(400), n = {};
    for (const [k, one] of [['code', '`a` '], ['bold', '*a* '], ['block', '```\na\n```\n']]) n[k] = [look(one.repeat(200) + pad).marks, look(one.repeat(201) + pad).marks, look(one.repeat(199) + '*x _y_ z* `q`' + pad).marks].join('/');
    const essay = look(('A line that a person writes, with *one word* and `code` in it, and so on until its end.\n').repeat(75));
    ok(Object.values(n).every((v) => v === '200/200/200') && essay.marks === 150 && essay.same, 'revfix4 (F3): the 200th mark is drawn and the 201st is not; a long text with 150 marks keeps them all — ' + JSON.stringify([n, essay.marks]));
  } finally { if (was === undefined) delete globalThis.document; else globalThis.document = was; dom.window.close(); }
}

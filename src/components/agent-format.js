/** The text of an agent, formatted: text → DOM nodes. Every other chat uses msg-format.js. The text is a stranger's:
 * it becomes text nodes only, it names no tag, class, id, style or attribute, and nothing here asks the network.
 * Blocks: titles (#), code (``` or ~~~), lists (- * + 1.), quotes (>), a line (---), tables (|). In a line:
 * **bold**, *italic*, ~~struck~~, `code`. Anything else stays the text that it is, HTML too.
 * A line with an address is read by msg-format.js and link-rule.js, as in every chat, so a link here is always the
 * one that a normal chat has; "[label](address)" stays text, so a label can never name another address. Limits:
 * AGF_PARTS, AGF_COLS, AGF_ROWS, AGF_DEPTH and 64 000 characters; beyond them the text is plain. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createCodeCopy } from './bubble-parts.js';
import { LINKIFY_MAX, urlSpans } from './link-rule.js';
import { formatSpans } from './msg-format.js';

export const AGENT_TEXT_MAX = 64000;
const AGF_TAG = { b: 'strong', i: 'em', s: 's' };
const AGF_PARTS = 4000, AGF_COLS = 20, AGF_ROWS = 200, AGF_DEPTH = 6;

/* ═══ in a line ═══ */
const agfSpace = (c) => !c || /\s/.test(c);
const agfWord = (c) => !!c && /[\p{L}\p{N}/\\]/u.test(c);   // a slash too: a path is not cut
/* the letters of formulas and paths: a sign beside one is text (2*3*x) */
const agfTight = (c) => !!c && /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}0-9/\\]/u.test(c);

/* The code signs of a line, found first and one time: start → [where the end sign starts, where it ends]. None after
 * a backslash. */
function agfCodes(s) {
  const out = new Map();
  if (!s.includes('`')) return out;
  const runs = [...s.matchAll(/`+/g)], next = new Map();
  for (let r = runs.length - 1; r >= 0; r--) { const n = runs[r][0].length; runs[r].to = next.get(n); next.set(n, runs[r].index); }
  for (const m of runs) if (m.to !== undefined && s[m.index - 1] !== '\\') out.set(m.index, [m.to, m.to + m[0].length]);
  return out;
}

/* A line as a normal chat reads it: spans = its marks and code ([kind, from, to), the outer one first), links = the
 * addresses. unsure: a normal chat takes the names (@name.org) out first, and an address beside one can come free
 * then. Only for a text that gets links: this search costs the square of the length. */
function agfChat(s) {
  const spans = [], links = [], unsure = s.includes('@') && /\/|www\./i.test(s);
  if (!/\.|:\/\//.test(s)) return { spans, links };   // no address without one of these
  spans.push(...formatSpans(s).sort((a, b) => a[1] - b[1] || b[2] - a[2]));
  /* a run of text ends at each mark, and so does a link */
  let at = 0;
  const run = (to) => { for (const u of urlSpans(s.slice(at, to))) links.push(u.url); };
  for (const [from, to] of spans.flatMap(([k, a, b]) => (AGF_TAG[k] ? [[a, a + 1], [b - 1, b]] : [[a, b]])).sort((a, b) => a[0] - b[0])) { run(from); at = to; }
  run(s.length);
  return { spans, links, unsure, hit: links.length > 0 || unsure };
}
/* the part [from, to) of such a line → nodes */
function agfChatNodes(s, spans, from = 0, to = s.length) {
  const own = spans.filter((x) => from <= x[1] && x[2] <= to);
  let n = 0;
  const walk = (at, end) => {
    const out = [];
    while (n < own.length && own[n][1] < end) {
      const [k, a, b] = own[n++], w = k === 'pre' ? 3 : 1;
      if (a > at) out.push(s.slice(at, a));
      out.push(AGF_TAG[k] ? [k, ...walk(a + 1, b - 1)] : ['code', s.slice(a + w, b - w)]);
      at = b;
    }
    if (end > at) out.push(s.slice(at, end));
    return out;
  };
  return walk(from, to);
}
/* the addresses that become links in these nodes */
function agfLinks(nodes, out = []) {
  let run = '';
  const say = () => { if (/\.|:\/\//.test(run)) for (const u of urlSpans(run)) out.push(u.url); run = ''; };
  for (const n of nodes) { if (typeof n === 'string') run += n; else { say(); if (n[0] !== 'code') agfLinks(n.slice(1), out); } }
  say();
  return out;
}

/* A line without an address → nodes: a string, ['b'|'i'|'s', …nodes] or ['code', text]. `ctx` counts the parts. */
function agfLine(s, ctx) {
  if (!/[`*_~]/.test(s)) return s ? [s] : [];
  const out = [], open = [], byKey = { '*': [], _: [], '~': [] };   // open: { c, len, at (its place in out), depth (of what came after it) }
  const codes = agfCodes(s);
  let text = 0;
  const flush = (to) => { if (to > text) out.push(s.slice(text, to)); };
  const drop = (n) => { while (open.length > n) { const o = open.pop(); byKey[o.c].pop(); if (open.length) open[open.length - 1].depth = Math.max(open[open.length - 1].depth, o.depth); } };
  const deeper = (d) => { if (open.length) open[open.length - 1].depth = Math.max(open[open.length - 1].depth, d); };
  const close = (o) => {
    const n = open.lastIndexOf(o), at = o.at;
    drop(n + 1);
    const depth = o.depth + (o.len === 3 ? 2 : 1);
    drop(n);
    if (depth > AGF_DEPTH) return false;
    const kids = out.splice(at + 1);
    out[at] = o.c === '~' ? ['s', ...kids] : o.len === 3 ? ['b', ['i', ...kids]] : [o.len === 2 ? 'b' : 'i', ...kids];
    deeper(depth);
    ctx.parts--;
    return true;
  };
  const sign = /[`*_~]/g;
  for (let m; ctx.parts > 0 && (m = sign.exec(s));) {
    const i = m.index, c = m[0], before = i ? (/[\uDC00-\uDFFF]/.test(s[i - 1]) ? s.slice(Math.max(0, i - 2), i) : s[i - 1]) : '';   // a whole character, also one of two units
    let e = i + 1; while (s[e] === c) e++;
    const len = e - i;
    sign.lastIndex = e;
    if (c === '`') {
      const to = codes.get(i);
      if (!to) continue;
      let t = s.slice(e, to[0]);
      if (t.length > 2 && t[0] === ' ' && t[t.length - 1] === ' ' && t.trim()) t = t.slice(1, -1);
      flush(i); out.push(['code', t]); deeper(1); ctx.parts--;
      text = sign.lastIndex = to[1];
      continue;
    }
    if (before === '\\') continue;
    if (c === '*' ? len > 3 : c === '_' ? len !== 1 : len !== 2) continue;
    const after = e < s.length ? String.fromCodePoint(s.codePointAt(e)) : '', stack = byKey[c], near = c === '_' ? agfWord : agfTight;
    /* Bold can end inside a word, because many languages add an ending there; but not before a digit: **a:**2 yes,
     * x**2 no. */
    const canClose = !agfSpace(before) && !(c === '*' && len === 2 ? /[0-9]/.test(after) && !/[:.,!?%\uFF1A\uFF0C\u3001\u3002\uFF01\uFF1F]/.test(before) : near(after));
    const top = stack[stack.length - 1], second = stack[stack.length - 2];
    if (canClose && top && (top.len === len || (second && top.len + second.len === len))) {
      flush(i); text = i;
      if (top.len === len) { if (close(top)) text = e; } else if (close(top)) { if (close(second)) text = e; else text = i + top.len; }
      continue;
    }
    if (!agfSpace(after) && !near(before)) {
      flush(i); out.push(s.slice(i, e)); text = e;
      const o = { c, len, at: out.length - 1, depth: 0 };
      open.push(o); stack.push(o);
    }
  }
  flush(s.length);
  return out;
}

/* ═══ the blocks ═══ */
/* The rest is taken in one piece, so that no sign is read twice. A "`" after a fence of "`" makes it a line of text. */
const agfFence = (l) => { const m = /^(\s*)(`{3,}|~{3,})([^]*)$/.exec(l); return m && (m[2][0] === '~' || !m[3].includes('`')) ? m : null; };
const AGF_TITLE = /^ {0,3}(#{1,6})[ \t]+(\S.*)$/;
const AGF_RULE = /^ {0,3}(?:-[ \t]*){3,}$|^ {0,3}(?:\*[ \t]*){3,}$|^ {0,3}(?:_[ \t]*){3,}$/;
const AGF_ROW = /^([ \t]*)([-*+]|\d{1,9}[.)])[ \t]+(\S.*)$/;
const AGF_BARE = /^([ \t]*)([-+]|\d{1,9}[.)])[ \t]*()$/;   // the next row is being written
const AGF_QUOTE = /^ {0,3}>[ \t]?(.*)$/;

/* The places [from, to) of the cells of a table line; the rest stays in the last one. */
function agfCells(line, max = Infinity) {
  const trim = (a, b) => { while (a < b && agfSpace(line[a])) a++; while (b > a && agfSpace(line[b - 1])) b--; return [a, b]; }, out = [];
  let [from, end] = trim(0, line.length);
  if (from < end && line[from] === '|') from++;
  if (from < end && line[end - 1] === '|' && line[end - 2] !== '\\') end--;
  for (let i = line.indexOf('|', from); i >= 0 && i < end && out.length < max - 1; i = line.indexOf('|', i + 1)) if (line[i - 1] !== '\\') { out.push(trim(from, i)); from = i + 1; }
  out.push(trim(from, end));
  return out;
}
/* The second line of a table → the side of each column ('' | 'end' | 'mid'), or null. */
function agfSides(line) {
  if (!line || line.length > 4096 || !line.includes('|') || !/^[\s|:-]+$/.test(line)) return null;
  const cells = agfCells(line).map(([a, b]) => line.slice(a, b));
  return cells.every((x) => /^:?-+:?$/.test(x)) ? cells.map((x) => (x.endsWith(':') ? (x[0] === ':' && x.length > 1 ? 'mid' : 'end') : '')) : null;
}
const agfWide = (indent) => { let n = 0; for (const c of indent) n += c === '\t' ? 4 : 1; return n; };

/** The text → its blocks, in order. The same `k` and `src` give the same nodes, which is what growAgentText lives on.
 * { k: 'p'|'q'|'h1'|'h2'|'raw', src, lines } · { k: 'hr', src } · { k: 'pre', src, text } · { k: 'ul'|'ol', src,
 * rows, open } · { k: 'table', src, sides, rows, open }. rows[0] of a table is its head; `wide` = one cell with the
 * whole line; `open` = the last line can still grow. */
export function parseAgentText(value) {
  const text = value == null ? '' : String(value);
  if (text.length > AGENT_TEXT_MAX) return [{ k: 'raw', src: text, lines: [[text]] }];
  const L = text.replace(/\r\n/g, '\n').split('\n'), out = [];
  let parts = AGF_PARTS, i = 0;
  const linked = text.length <= LINKIFY_MAX, none = { spans: [], links: [] }, chat = (s) => (linked ? agfChat(s) : none);
  const own = (s) => { const ctx = { parts }, r = agfLine(s, ctx); parts = ctx.parts - 1; return r; };
  /* the end `s` of the line `whole`, perhaps without its last blanks */
  const line = (s, whole = s) => {
    const c = chat(whole), from = whole.trimEnd().length - s.trimEnd().length, nodes = c.hit ? null : own(s);
    if (nodes && !(linked && agfLinks(nodes).length)) return nodes;
    parts -= c.spans.length + 1;
    return agfChatNodes(whole, c.spans, from, from + s.length);
  };
  /* the cells of a row, or its line as one cell */
  const row = (s, max) => {
    const c = chat(s), at = agfCells(s, max), inOne = (x) => at.some(([a, b]) => a <= x[1] && x[2] <= b);
    let cells = null;
    if (!c.hit) cells = at.map(([a, b]) => own(s.slice(a, b).replace(/\\\|/g, '|')));
    else if (c.spans.every(inOne) && !(c.unsure && /[^\s|]\|/.test(s))) { cells = at.map(([a, b]) => agfChatNodes(s, c.spans, a, b)); parts -= at.length + c.spans.length; }
    if (cells && linked && cells.flatMap((x) => agfLinks(x)).join('\n') !== c.links.join('\n')) cells = null;
    return cells ? { src: s, cells } : { src: s, cells: [agfChatNodes(s, c.spans)], wide: true };
  };
  const raw = (src) => ({ k: 'raw', src, lines: linked ? src.split('\n').map((s) => { const c = chat(s); return c.hit || agfLinks([s]).length ? agfChatNodes(s, c.spans) : [s]; }) : [[src]] });
  const take = (from, k, more) => { out.push({ k, src: L.slice(from, i).join('\n'), ...more }); };
  const headAt = (n) => {
    if (!L[n].includes('|')) return null;
    const sides = agfSides(L[n + 1]);
    if (!sides || sides.length < 2 || sides.length > AGF_COLS || L[n].split('|').length > 4 * AGF_COLS || agfCells(L[n]).length !== sides.length) return null;
    const was = parts, head = row(L[n]), cost = was - parts;
    parts = was;
    return head.wide ? null : { sides, head, cost };
  };
  let seen = -1, table = null;   // the line above asks first, then the table: read one time
  const tableAt = (n) => { if (seen !== n) { seen = n; table = headAt(n); } return table; };
  while (i < L.length) {
    const at = i, l = L[i];
    if (parts <= 0) { out.push(raw(L.slice(i).join('\n'))); break; }
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = agfFence(l))) {
      const end = new RegExp('^\\s*' + (m[2][0] === '`' ? '`' : '~') + '{' + m[2].length + ',}\\s*$');
      const code = [];
      for (i++; i < L.length && !end.test(L[i]); i++) code.push(L[i]);
      if (i < L.length) i++;
      else if (code.length && [m[2][0], m[2][0] + m[2][0]].includes(code[code.length - 1].trim())) code.pop();   // the fence at the end is being written
      /* The blanks before the fence go from the code too, the same number from each line, so that the lines keep
       * their places. */
      const cut = code.reduce((n, x) => (x.trim() ? Math.min(n, /^\s*/.exec(x)[0].length) : n), m[1].length);
      parts -= 10;
      /* The word for the language goes; any other text there stands above the code. */
      const info = m[3].trim(), coded = chat(l).hit || chat(info).hit;
      if (info && (coded || !/^[\w+#.-]{1,30}$/.test(info))) out.push({ k: 'p', src: l, lines: [coded ? [['code', info]] : line(info)] });
      take(at, 'pre', { text: code.map((x) => x.slice(cut)).join('\n') });
      continue;
    }
    if ((m = AGF_TITLE.exec(l))) { i++; take(at, m[1].length === 1 ? 'h1' : 'h2', { lines: [line(m[2], l)] }); continue; }
    if (AGF_RULE.test(l)) { i++; parts--; take(at, 'hr'); continue; }
    if (AGF_QUOTE.test(l)) {
      const lines = [];
      while (parts > 0 && i < L.length && (m = AGF_QUOTE.exec(L[i]))) { lines.push(line(m[1], L[i])); i++; }
      take(at, 'q', { lines });
      continue;
    }
    if (tableAt(i)) {
      const { sides, head, cost } = table, rows = [head];
      parts -= 6 + cost;
      for (i += 2; parts > 0 && rows.length <= AGF_ROWS && i < L.length && L[i].trim() && L[i].includes('|') && !agfFence(L[i]); i++) {
        rows.push(row(L[i], sides.length));
        parts -= sides.length - rows[rows.length - 1].cells.length;   // an empty cell is a node too
      }
      take(at, 'table', { sides, rows, open: i >= L.length });
      continue;
    }
    if ((m = AGF_ROW.exec(l))) {
      const k = /\d/.test(m[2]) ? 'ol' : 'ul', base = agfWide(m[1]), rows = [];
      let row = null, last = null, bare = false, held = '';
      while (parts > 0 && i < L.length) {
        const s = L[i];
        if (!s.trim()) {   // an empty line in a list: it goes on when a row follows
          let n = i + 1; while (n < L.length && !L[n].trim()) n++;
          const r = n < L.length ? AGF_ROW.exec(L[n]) || (n === L.length - 1 ? AGF_BARE.exec(L[n]) : null) : null;
          if (!r || AGF_RULE.test(L[n]) || (agfWide(r[1]) < base + 2 && (/\d/.test(r[2]) ? 'ol' : 'ul') !== k)) break;
          i = n; continue;
        }
        let r = AGF_RULE.test(s) ? null : AGF_ROW.exec(s);
        if (!r && row && i === L.length - 1 && (r = AGF_BARE.exec(s))) bare = true;
        if (r && agfFence(r[3])) {   // a code block that starts in a row stands after it
          const own = { src: s, mark: r[2], lines: [], sub: [] };
          if (row && agfWide(r[1]) >= base + 2) { row.sub.push(own); row.src += '\n' + s; }
          else if ((/\d/.test(r[2]) ? 'ol' : 'ul') === k) rows.push(own);
          else break;
          parts--; held = s; L[i] = ' '.repeat(s.length - r[3].length) + r[3];
          break;
        }
        if (r && row && agfWide(r[1]) >= base + 2) { last = { mark: r[2], lines: [line(r[3], s)] }; row.sub.push(last); row.src += '\n' + s; }
        else if (r && (/\d/.test(r[2]) ? 'ol' : 'ul') === k) { last = row = { src: s, mark: r[2], lines: [line(r[3], s)], sub: [] }; rows.push(row); }
        else if (!r && row && /^(?: {2}|\t)/.test(s) && !agfFence(s) && !AGF_RULE.test(s)) { last.lines.push(line(s.trim(), s)); row.src += '\n' + s; }
        else break;
        i++;
      }
      take(at, k, { rows, open: bare, ...(held && { src: [...L.slice(at, i), held].join('\n') }) });
      continue;
    }
    const lines = [];
    do { lines.push(line(L[i])); i++; } while (parts > 0 && i < L.length && L[i].trim() && !agfFence(L[i]) && !AGF_TITLE.test(L[i]) && !AGF_RULE.test(L[i]) && !AGF_QUOTE.test(L[i]) && !AGF_ROW.test(L[i]) && !tableAt(i));
    take(at, 'p', { lines });
  }
  return out;
}

/* ═══ the nodes ═══ */
const agfEl = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = 'c-agent-md__' + cls; n.append(...kids); return n; };
/* the first letter says the direction */
const agfRtl = (t) => { const m = /\p{L}/u.exec(t); return !!m && /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u.test(m[0]); };
let agfIds = 0;
const agfState = new WeakMap();   // the root → { blocks: [{ block, el }], opts }

/* strings beside each other are one run: an address must not be cut in two */
function agfNodes(nodes, parent, opts) {
  let run = '';
  const say = () => { if (run) { if (opts.onText) opts.onText(run, parent); else parent.append(run); run = ''; } };
  for (const n of nodes) {
    if (typeof n === 'string') { run += n; continue; }
    say();
    if (n[0] === 'code') { const c = agfEl('code', 'icode', n[1]); c.dir = 'ltr'; parent.append(c); }
    else { const e = document.createElement(AGF_TAG[n[0]]); agfNodes(n.slice(1), e, opts); parent.append(e); }
  }
  say();
}
function agfLines(lines, parent, opts) { lines.forEach((nodes, i) => { if (i) parent.append('\n'); agfNodes(nodes, parent, opts); }); return parent; }

/* which side hides something, left or right as on screen; the stylesheet fades it */
function agfEdges(sc) {
  sc.tabIndex = 0;
  const look = () => {
    const max = sc.scrollWidth - sc.clientWidth, x = Math.abs(sc.scrollLeft), rtl = sc.dir === 'rtl', start = max > 1 && x > 1, end = max > 1 && x < max - 1;
    sc.toggleAttribute('data-more-left', rtl ? end : start); sc.toggleAttribute('data-more-right', rtl ? start : end);
  };
  sc.addEventListener('scroll', look, { passive: true });
  if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(look); ro.observe(sc); ro.observe(sc.firstElementChild); }
}

function agfCode(b, opts) {
  const code = agfEl('code', '', document.createTextNode(b.text)), pre = agfEl('pre', 'pre', code), sign = agfEl('span', 'sign', icon('code', { size: 20 }));
  sign.setAttribute('aria-hidden', 'true');
  pre.dir = 'ltr'; pre.setAttribute('role', 'region'); pre.setAttribute('aria-label', (getStrings() || {}).formatCode || 'Code');
  agfEdges(pre);
  return agfEl('div', 'code', agfEl('div', 'bar', sign, ...createCodeCopy(() => code.textContent, opts.onCopyFail)), pre);
}

function agfTableRow(row, tag, n, opts) {
  const tr = document.createElement('tr');
  for (let c = 0; c < (row.wide ? 1 : n); c++) {
    const inner = document.createElement('span'), cell = document.createElement(tag);
    inner.dir = 'auto';   // "3.1 GB" keeps its order in a right-to-left table
    agfNodes(row.cells[c] || [], inner, opts);
    if (tag === 'th') cell.scope = 'col';
    if (row.wide) cell.colSpan = n;
    cell.append(inner); tr.append(cell);
  }
  return tr;
}
/* A column of plain numbers stands at its end when the agent named no side. The last line of a text that grows does
 * not count. */
function agfSidesOf(b, table) {
  const rows = [...table.rows].filter((r) => r.cells.length === b.sides.length), body = rows.filter((r) => r.rowIndex && !(b.open && r.rowIndex === b.rows.length - 1));
  b.sides.forEach((side, c) => {
    const at = side || (body.length && body.every((r) => /^[\d.,\s%+-]*$/.test(r.cells[c].textContent)) && body.some((r) => /\d/.test(r.cells[c].textContent)) ? 'end' : '');
    for (const r of rows) { r.cells[c].classList.toggle('c-agent-md__end', at === 'end'); r.cells[c].classList.toggle('c-agent-md__mid', at === 'mid'); }
  });
}
function agfTable(b, opts) {
  const table = document.createElement('table'), head = document.createElement('thead'), body = document.createElement('tbody'), n = b.sides.length;
  head.append(agfTableRow(b.rows[0], 'th', n, opts));
  body.append(...b.rows.slice(1).map((r) => agfTableRow(r, 'td', n, opts)));
  table.append(head, body);
  agfSidesOf(b, table);
  const sc = agfEl('div', 'scroll', table);
  sc.dir = agfRtl(head.textContent) ? 'rtl' : 'ltr';
  head.id = 'agent-md-' + ++agfIds;   // the head of the table names the region
  sc.setAttribute('role', 'region'); sc.setAttribute('aria-labelledby', head.id);
  agfEdges(sc);
  return agfEl('div', 'table', sc);
}

function agfListRow(row, opts) {
  const li = agfEl('li', 'li', agfEl('span', 'mark', /\d/.test(row.mark) ? row.mark : ''), agfLines(row.lines, agfEl('div', 'item'), opts));
  if (row.sub && row.sub.length) {
    let list = null;
    for (const s of row.sub) { const tag = /\d/.test(s.mark) ? 'ol' : 'ul'; if (!list || list.localName !== tag) li.lastChild.append(list = agfList(tag, 'sub')); list.append(agfListRow(s, opts)); }
    li.lastChild.querySelectorAll('ol').forEach(agfMarks);
  }
  return li;
}
/* every row leaves room for the longest number */
function agfMarks(el) { const n = Math.max(...[...el.children].map((r) => r.firstChild.textContent.length)); el.classList.toggle('c-agent-md__list3', n === 3); el.classList.toggle('c-agent-md__list4', n > 3); }
function agfList(tag, cls) { const l = agfEl(tag, cls); l.setAttribute('role', 'list'); return l; }   // WebKit drops the role of a list without markers

function agfBlock(b, opts) {
  if (b.k === 'pre') return agfCode(b, opts);
  if (b.k === 'table') return agfTable(b, opts);
  if (b.k === 'hr') return agfEl('hr', 'hr');
  let e;
  if (b.k === 'ul' || b.k === 'ol') { e = agfList(b.k, 'list'); e.append(...b.rows.map((r) => agfListRow(r, opts))); agfMarks(e); }
  else if (b.k === 'raw') { e = agfEl('p', 'p'); agfLines(b.lines, e, opts); }
  else e = agfLines(b.lines, agfEl(b.k === 'h1' ? 'h3' : b.k === 'h2' ? 'h4' : b.k === 'q' ? 'blockquote' : 'p', b.k), opts);
  e.dir = 'auto';
  return e;
}

/* Puts `b` into the node of `was`, or null: a code block that grew, or a list or table whose first rows are the
 * same. */
function agfGrow(was, el, b, opts) {
  if (was.k !== b.k) return null;
  if (b.k === 'pre') {
    let same = 0; while (same < was.text.length && was.text[same] === b.text[same]) same++;
    el.querySelector('code').firstChild.replaceData(same, was.text.length - same, b.text.slice(same));
    return el;
  }
  const table = b.k === 'table';
  if (!table && b.k !== 'ul' && b.k !== 'ol') return null;
  let same = 0; while (same < was.rows.length && same < b.rows.length && was.rows[same].src === b.rows[same].src) same++;
  if (!table) same = Math.min(same, was.rows.length - (was.open ? 1 : 0), b.rows.length - (b.open ? 1 : 0));   // a last row without a text is made anew
  if (!same || (table && was.sides.join() !== b.sides.join())) return null;
  const into = table ? el.querySelector('tbody') : el, off = table ? 1 : 0;
  while (into.children.length > same - off) into.lastElementChild.remove();
  into.append(...b.rows.slice(same).map((r) => (table ? agfTableRow(r, 'td', b.sides.length, opts) : agfListRow(r, opts))));
  if (table) agfSidesOf(b, el.querySelector('table')); else agfMarks(el);
  return el;
}

/* whether there are links depends on the length of the whole text (link-rule.js) */
const agfBig = (text) => String(text == null ? '' : text).length > LINKIFY_MAX;

/** The text as one node. onText(run, parent, text) adds a plain run with its links and names, as in every chat;
 * onCopyFail() says that a code block could not be copied. */
export function renderAgentText(text, given = {}) {
  const opts = { ...given, onText: given.onText && ((run, parent) => given.onText(run, parent, opts.text)), text: String(text == null ? '' : text) };
  const root = document.createElement('div'), blocks = parseAgentText(text).map((block) => ({ block, el: agfBlock(block, opts) }));
  root.className = 'c-agent-md';
  root.append(...blocks.map((x) => x.el));
  agfState.set(root, { blocks, opts });
  return root;
}

/** A newer text in the same node: only what changed is made anew, so a selection and a scroll stay. */
export function growAgentText(root, text) {
  const st = agfState.get(root);
  if (!st) return false;
  const next = parseAgentText(text), was = st.blocks, same = agfBig(text) === agfBig(st.opts.text);   // otherwise every run is read again
  let n = 0;
  st.opts.text = String(text == null ? '' : text);
  while (same && n < was.length && n < next.length && was[n].block.k === next[n].k && was[n].block.src === next[n].src && !was[n].block.open === !next[n].open) n++;
  const made = next.slice(n).map((block, i) => ({ block, el: (same && !i && was[n] && agfGrow(was[n].block, was[n].el, block, st.opts)) || agfBlock(block, st.opts) }));
  for (const x of was.slice(n)) if (!made[0] || x.el !== made[0].el) x.el.remove();
  made.forEach((x) => { if (x.el.parentNode !== root) root.append(x.el); });
  st.blocks = [...was.slice(0, n), ...made];
  return true;
}

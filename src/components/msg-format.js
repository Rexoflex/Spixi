/** The marks in a message: *bold* _italic_ ~struck~ `code` ```block```. It builds DOM nodes and text nodes only; the
 * text is never read as HTML. C# removes the marks by the same rules, and both are tested with
 * scripts/pins-s20/f-vectors.json.
 * parseFormat(text) → a tree: a string, ['b'|'i'|'s', …children], ['code', text], ['pre', text]; renderFormat(text,
 * { onText }) → a fragment, where onText(run, parent) gets each plain run; stripFormat(text) → the text without the
 * marks.
 * No mark begins or ends inside an address (link-rule.js). Every search is bounded, so a text made of thousands of
 * signs cannot stop the chat; above LINKIFY_MAX characters only the first FMT_MAX marks count, because each is a box
 * of its own. */

import { LINKIFY_MAX, urlSpans } from './link-rule.js';

const FMT_MARK_TAG = { '*': 'b', '_': 'i', '~': 's' };
const FMT_LD_RE = /[\p{L}\p{N}]/u;      // a letter or a digit (C#: char.IsLetterOrDigit)
const FMT_WS_RE = /\s/;                 // a blank (C#: char.IsWhiteSpace)
const FMT_FENCE = '```';
const FMT_MAX = 200;                    // see the top

function fmtIsLD(ch) { return !!ch && FMT_LD_RE.test(ch); }
function fmtIsWS(ch) { return !!ch && FMT_WS_RE.test(ch); }

/* the first place in the sorted array with a value of at least x */
function fmtLowerBound(arr, x) {
  let lo = 0, hi = arr.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid] < x) lo = mid + 1; else hi = mid; }
  return lo;
}

function fmtCtx(s) {
  const n = s.length;
  // nl[i] = the next end of a line from i on, n when there is none
  const nl = new Int32Array(n + 1);
  nl[n] = n;
  for (let i = n - 1; i >= 0; i--) nl[i] = s[i] === '\n' ? i : nl[i + 1];
  // inside an address that becomes a link; above the limit there are none
  const inUrl = new Uint8Array(n);
  if (n <= LINKIFY_MAX && /[*_~]/.test(s)) {
    for (const sp of urlSpans(s)) {
      let e = sp.end;
      while (e > sp.start && /[*_~]/.test(s[e - 1])) e--;   // signs at the end of an address are marks
      inUrl.fill(1, sp.start, e);
    }
  }
  // The places where a mark can end: after no blank, before the end or no letter, not in an address.
  const closers = { '*': [], '_': [], '~': [] };
  for (let j = 1; j < n; j++) {
    const c = s[j];
    if (c !== '*' && c !== '_' && c !== '~') continue;
    if (inUrl[j]) continue;
    if (fmtIsWS(s[j - 1])) continue;
    if (j + 1 < n && fmtIsLD(s[j + 1])) continue;
    closers[c].push(j);
  }
  return { s, n, nl, closers, inUrl };
}

/* step 3: bold, italic and struck in [a, b) */
function fmtEmph(ctx, a, b, out) {
  const { s, nl, closers, inUrl } = ctx;
  let i = a, textStart = a;
  while (i < b && ctx.left > 0) {
    const c = s[i];
    const tag = FMT_MARK_TAG[c];
    if (tag && !inUrl[i] && (i === a || !fmtIsLD(s[i - 1])) && i + 1 < b && !fmtIsWS(s[i + 1])) {
      const list = closers[c];
      const k = fmtLowerBound(list, i + 2);
      const j = k < list.length ? list[k] : -1;
      const limit = Math.min(b, nl[i + 1]);   // no end of a line inside, never beyond the run
      if (j !== -1 && j < limit) {
        if (i > textStart) fmtPushText(out, s.slice(textStart, i));
        ctx.left--;
        const kids = [];
        fmtEmph(ctx, i + 1, j, kids);
        if (ctx.spans) ctx.spans.push([tag, i, j + 1]);
        out.push([tag, ...kids]);
        i = j + 1;
        textStart = i;
        continue;
      }
    }
    i++;
  }
  if (b > textStart) fmtPushText(out, s.slice(textStart, b));
}

function fmtPushText(out, str) {
  if (!str) return;
  const last = out.length ? out[out.length - 1] : null;
  if (typeof last === 'string') out[out.length - 1] = last + str;
  else out.push(str);
}

/* step 2: code in [a, b), step 3 between */
function fmtInline(ctx, a, b, out) {
  const { s, nl } = ctx;
  let runStart = a;
  let k = s.indexOf('`', a);
  while (k !== -1 && k < b && ctx.left > 0) {
    const m = s.indexOf('`', k + 1);
    if (m !== -1 && m < b && m < nl[k] && m > k + 1) {
      fmtEmph(ctx, runStart, k, out);
      runStart = k;
      if (ctx.left <= 0) break;   // the run took the last mark: this is text
      ctx.left--;
      out.push(['code', s.slice(k + 1, m)]);
      if (ctx.spans) ctx.spans.push(['code', k, m + 1]);
      runStart = m + 1;
      k = s.indexOf('`', m + 1);
    } else {
      k = m;   // a plain backtick; look at the next one
    }
  }
  fmtEmph(ctx, runStart, b, out);
}

/** The tree; strings beside each other are joined. */
export function parseFormat(text) { return fmtParse(text, null); }

/** The place of each mark: [kind, start, end). For the format bar. */
export function formatSpans(text) {
  const spans = [];
  fmtParse(text, spans);
  return spans;
}

function fmtParse(text, spans) {
  const s = text == null ? '' : String(text);
  const out = [];
  if (!s) return out;
  const ctx = fmtCtx(s);
  ctx.spans = spans;
  ctx.left = s.length > LINKIFY_MAX ? FMT_MAX : Infinity;
  // step 1: blocks; a fence at the start of a line, to the next one
  let segStart = 0;
  let p = 0;
  while (p <= s.length - 3) {
    const f = s.indexOf(FMT_FENCE, p);
    if (f === -1) break;
    if (f !== 0 && s[f - 1] !== '\n') { p = f + 1; continue; }
    const close = s.indexOf(FMT_FENCE, f + 3);
    if (close === -1) break;   // no end: no later block can have one
    let body = s.slice(f + 3, close);
    if (body.startsWith('\n')) body = body.slice(1);
    if (body.endsWith('\n')) body = body.slice(0, -1);
    if (!body) { p = f + 1; continue; }
    fmtInline(ctx, segStart, f, out);
    segStart = f;
    if (ctx.left <= 0) break;
    ctx.left--;
    out.push(['pre', body]);
    if (spans) spans.push(['pre', f, close + 3]);
    segStart = p = close + 3;
  }
  fmtInline(ctx, segStart, s.length, out);
  return out;
}

function fmtStripNodes(nodes) {
  let r = '';
  for (const n of nodes) {
    if (typeof n === 'string') r += n;
    else if (n[0] === 'code' || n[0] === 'pre') r += n[1];
    else r += fmtStripNodes(n.slice(1));
  }
  return r;
}

/** The text without its marks. */
export function stripFormat(text) {
  const s = text == null ? '' : String(text);
  if (!/[*_~`]/.test(s)) return s;   // no mark at all: done
  return fmtStripNodes(parseFormat(s));
}

const FMT_TAG_EL = { b: 'strong', i: 'em', s: 's' };
const FMT_TAG_CLASS = { b: 'c-fmt-b', i: 'c-fmt-i', s: 'c-fmt-s' };

function fmtDefaultOnText(run, parent) { parent.append(document.createTextNode(run)); }

function fmtRenderNodes(nodes, parent, onText, codeTools) {
  for (let x = 0; x < nodes.length; x++) {
    const n = nodes[x];
    if (typeof n === 'string') {
      /* a block is a box: the one end of a line beside it would give an empty line */
      let t = n;
      if (x > 0 && Array.isArray(nodes[x - 1]) && nodes[x - 1][0] === 'pre' && t[0] === '\n') t = t.slice(1);
      if (x + 1 < nodes.length && Array.isArray(nodes[x + 1]) && nodes[x + 1][0] === 'pre' && t.endsWith('\n')) t = t.slice(0, -1);
      if (t) onText(t, parent);
      continue;
    }
    const kind = n[0];
    if (kind === 'code') {
      const c = document.createElement('code');
      c.className = 'c-fmt-code';
      c.dir = 'ltr';                           // code reads from left to right, in any message
      c.textContent = n[1];                    // as typed: no link and no mark inside
      parent.append(c);
    } else if (kind === 'pre') {
      const p = document.createElement('pre');
      p.className = 'c-fmt-pre';
      p.dir = 'ltr';
      p.textContent = n[1];
      p.tabIndex = 0;                          // it scrolls sideways, so the keys must reach it
      if (!codeTools) { parent.append(p); continue; }
      const block = document.createElement('div');   // the button stands beside the <pre> and not in it: the text of a block is the code alone
      block.className = 'c-fmt-block';
      block.dir = 'ltr';
      block.append(p, ...codeTools(n[1]));
      parent.append(block);
    } else {
      const e = document.createElement(FMT_TAG_EL[kind]);
      e.className = FMT_TAG_CLASS[kind];
      fmtRenderNodes(n.slice(1), e, onText, codeTools);
      parent.append(e);
    }
  }
}

/** The nodes. onText(run, parent) adds a plain run; codeTools(code) gives what stands at the top of a block, such as
 * Copy. */
export function renderFormat(text, { onText = fmtDefaultOnText, codeTools = null } = {}) {
  const frag = document.createDocumentFragment();
  fmtRenderNodes(parseFormat(text), frag, onText || fmtDefaultOnText, codeTools);
  return frag;
}

/* strip-comments — a page, a style sheet or a script without its comments. build-shells.mjs runs it on each file that it writes.
 *
 * Each language is read by a parser: parse5 for HTML, css-tree for CSS, acorn for JavaScript. So a comment sign inside a
 * string, a template, a regular expression, a url() or a text is content and stays.
 *   · A comment that has lines for itself goes with them. Two or more empty lines in a row become one, in a page only beside a
 *     comment. All other white space stays as it is written, but for the spaces at the two sides of a comment that is gone.
 *   · In a script or a sheet a notice of somebody else's code stays (NOTICE), with the line comments directly above and below it.
 *   · Text that a parser cannot read, and a comment or an element with no end, stop the build.
 * LIMIT: a comment in <pre> or <textarea> is refused, but white space that only a style keeps (white-space: pre) is not seen. Put no
 * comment beside such a text. A comment above the doctype, or with a space at both sides between two words of one text, goes here
 * but counts as a change in html-equal, so the page build stops.
 * The result is not trusted here: codeDiff compares it with the source, with the parsers of scripts/quality. */
import { parse as parseJs } from 'acorn';
import { tokenize, tokenTypes } from 'css-tree';
import { parse as parseHtml } from 'parse5';
import { cssDiff } from '../quality/css-equal.mjs';
import { jsDiff } from '../quality/js-equal.mjs';
import { pageDiff } from '../quality/html-equal.mjs';
import { refuseNoEnd } from '../quality/lib-pages.mjs';

const NOTICE = /\bCopyright (?:\(c\)|©) \d{4}\b|@licen[cs]e\b/i;
const PAGE_SPACE = /[ \t\r\n\f]/;   // what HTML takes for white space: a no-break space is text
const CUT = '\0';

/** One stretch of white space and comments between two pieces of content, without the comments (`cuts`, offsets in `text`).
 *  `edge`: the stretch begins at the start of the file. `js`: a comment that holds a line break counts as one, and a space stays
 *  only where it parts two tokens. `before`, `after`: the characters at its two sides, '' at the end. */
function tidy(text, cuts, { edge = false, js = false, before, after } = {}) {
  let s = '', from = 0;
  for (const [a, b] of cuts) {
    s += text.slice(from, a) + (js && text.slice(a, b).includes('\n') ? CUT + '\n' + CUT : CUT);
    from = b;
  }
  s += text.slice(from);
  if (/[^\s\0]/.test(s)) throw new Error('strip-comments: unread text between two tokens: ' + JSON.stringify(s.slice(0, 60)));
  const lines = s.split('\n');
  if (lines.length === 1) {
    if (!cuts.length) return text;
    if (after === '' || (js && (/[([]/.test(before) || /[)\],;]/.test(after)))) return '';
    return js || /\s/.test(s) ? ' ' : '';
  }
  const bare = (line) => line.replaceAll(CUT, '');
  const first = lines.shift(), last = lines.pop();
  const kept = [];
  if (edge) lines.unshift(first);
  const emptyAbove = () => (kept.length ? !kept[kept.length - 1].trim() : edge);
  for (const line of lines) if (!line.includes(CUT) && !(emptyAbove() && !line.trim())) kept.push(line);
  const head = edge ? '' : (first.includes(CUT) ? '' : first) + '\n';
  return head + kept.map((line) => line + '\n').join('') + (last.includes(CUT) ? /^\s*/.exec(bare(last))[0] : last);
}

/** `text` with each stretch between its `tokens` tidied; tokens and comments = [start, end], in order. */
function rebuild(text, tokens, comments, js) {
  let out = '', from = 0, c = 0;
  for (const [a, b] of [...tokens, [text.length, text.length]]) {
    if (a > from) {
      const cuts = [];
      for (; c < comments.length && comments[c][1] <= a; c++) cuts.push([comments[c][0] - from, comments[c][1] - from]);
      out += tidy(text.slice(from, a), cuts, { edge: from === 0, js, before: text.slice(Math.max(0, from - 1), from), after: text.slice(a, a + 1) });
    }
    out += text.slice(a, b);
    from = b;
  }
  return out;
}

/** A script without its comments. */
export function stripJs(js, sourceType = 'script') {
  const tokens = [], comments = [];
  parseJs(js, {
    ecmaVersion: 'latest', sourceType,
    onToken(t) { if (t.end > t.start) tokens.push([t.start, t.end]); },
    onComment(block, body, start, end) { comments.push([start, end, block]); },
  });
  // line comments on lines that follow each other are one: a notice is written that way
  const units = [];
  for (const [start, end, block] of comments) {
    const u = units[units.length - 1];
    if (u && !block && !u[2] && /^\r?\n[ \t]*$/.test(js.slice(u[1], start))) u[1] = end;
    else units.push([start, end, block]);
  }
  const notices = units.filter(([a, b]) => NOTICE.test(js.slice(a, b)));
  return rebuild(js, [...tokens, ...notices].sort((p, q) => p[0] - q[0]), units.filter((u) => !notices.includes(u)), true);
}

/** A style sheet, or a part of one, without its comments. */
export function stripCss(css) {
  const tokens = [], comments = [];
  tokenize(css, (type, start, end) => {
    if (type === tokenTypes.WhiteSpace) return;
    if (type !== tokenTypes.Comment) { tokens.push([start, end]); return; }
    if (end - start < 4 || !css.startsWith('*/', end - 2)) throw new Error('strip-comments: a CSS comment with no end');
    (NOTICE.test(css.slice(start, end)) ? tokens : comments).push([start, end]);
  });
  return rebuild(css, tokens, comments, false);
}

const SCRIPT_TYPE = /^(|module|text\/javascript|application\/javascript)$/i;
/** A page without its comments, those of its inline scripts and styles included. */
export function stripHtml(html) {
  const comments = [], bodies = [];
  const walk = (node, kept) => {
    const at = node.sourceCodeLocation;
    if (node.nodeName === '#comment') {
      if (kept) throw new Error('strip-comments: a comment inside <pre> or <textarea>, where white space is content');
      comments.push([at.startOffset, at.endOffset]);
    }
    if ((node.tagName === 'script' || node.tagName === 'style') && node.childNodes.length) {
      const type = ((node.attrs.find((a) => a.name === 'type') || {}).value || '').trim();
      const from = at.startTag.endOffset, to = at.endTag.startOffset, body = html.slice(from, to);
      if (node.tagName === 'style') bodies.push([from, to, stripCss(body)]);
      else if (SCRIPT_TYPE.test(type)) bodies.push([from, to, stripJs(body, /^module$/i.test(type) ? 'module' : 'script')]);
      return;
    }
    const inside = kept || /^(pre|textarea)$/.test(node.nodeName);
    for (const child of node.childNodes || []) walk(child, inside);
    if (node.content) walk(node.content, inside);
  };
  walk(parseHtml(html, { sourceCodeLocationInfo: true, onParseError: refuseNoEnd }), false);
  let out = '', from = 0;
  const markup = (to) => {
    for (let i = comments.findIndex(([a]) => a >= from); i !== -1 && i < comments.length && comments[i][1] <= to; i++) {
      // the stretch: the comment, its neighbours and the white space around them
      let a = comments[i][0], b = comments[i][1];
      const cuts = [[a, b]];
      while (a > from && PAGE_SPACE.test(html[a - 1])) a--;
      for (;;) {
        while (b < to && PAGE_SPACE.test(html[b])) b++;
        if (i + 1 < comments.length && comments[i + 1][0] === b) { i++; cuts.push(comments[i]); b = comments[i][1]; } else break;
      }
      out += html.slice(from, a) + tidy(html.slice(a, b), cuts.map(([p, q]) => [p - a, q - a]), { edge: a === 0 });
      from = b;
    }
    out += html.slice(from, to);
    from = to;
  };
  for (const [a, b, body] of bodies) { markup(a); out += body; from = b; }
  markup(html.length);
  return out;
}

const KIND = (name) => name.slice(name.lastIndexOf('.') + 1);
/** The built file `name` without its comments. */
export const stripComments = (name, text) => ({ html: stripHtml, css: stripCss, js: stripJs })[KIND(name)](text);
/** null when both texts hold the same code, else { base, head }: the first place that differs, or why one cannot be read. */
export function codeDiff(name, a, b) {
  try { return ({ html: pageDiff, css: cssDiff, js: (x, y) => jsDiff(x, y, 'script') })[KIND(name)](a, b); } catch (e) { return { base: 'no comparison', head: e.message }; }
}

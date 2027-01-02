/* lib-pages — the pages and the scripts, read by parsers (parse5, acorn) for bridge-contract.mjs and isolation-check.mjs.
 * A script that does not parse and a comment or an element with no end throw, so a check never passes on something that it did not
 * see. Other faults of a page are read as a browser reads them. */
import { parse as parseJs } from 'acorn';
import { parse as parseHtml } from 'parse5';

/** The tokens of a script without its comments: [{ type, value, start, end }], type = name, keyword, string, number, regexp,
 *  private, punct or template. A template is one token at its end, its value = the whole template; each `${` in it is a punct token
 *  that reaches back over the text before it. The tokens of its expressions stand between them. */
export function jsTokens(code) {
  const out = [], open = [];   // open = the templates around this place: { start, piece, braces }, braces = -1 in their text
  const add = (type, start, end, value = code.slice(start, end)) => out.push({ type, value, start, end });
  parseJs(code, {
    ecmaVersion: 'latest', sourceType: 'script', allowImportExportEverywhere: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true,
    onToken({ type, start, end }) {
      const top = open[open.length - 1], label = type.label;
      if (label === 'eof' || label === 'template') return;
      if (label === '`') {
        if (top && top.braces === -1) { open.pop(); add('template', top.piece, end, code.slice(top.start, end)); } else open.push({ start, piece: start, braces: -1 });
        return;
      }
      if (label === '${') { add('punct', top.piece, end, '${'); top.braces = 0; return; }
      if (top && label === '}' && top.braces === 0) { top.braces = -1; top.piece = start; return; }
      if (top && label === '{') top.braces++;
      if (top && label === '}') top.braces--;
      const kinds = { name: 'name', string: 'string', num: 'number', regexp: 'regexp', privateId: 'private' };
      add(kinds[label] || (type.keyword ? 'keyword' : 'punct'), start, end);
    },
  });
  return out;
}

/** For parse5: stops at the end of a page inside a comment, a tag or a script. A browser would take the rest of the page for it. */
export function refuseNoEnd(error) {
  if (error.code.startsWith('eof-in-')) throw new Error('line ' + error.startLine + ': the page ends inside something (' + error.code + ')');
}

const JS_TYPE = /^(|text\/javascript|application\/javascript|text\/ecmascript|application\/ecmascript)$/i;
const EMBEDS = new Set(['iframe', 'frame', 'frameset', 'object', 'embed', 'portal', 'webview', 'fencedframe']);

/** { parts, embeds } of a page. parts = the page in pieces, in order, so that their texts joined are the page:
 *  { kind: 'markup' | 'script' | 'style', text, line, classicJs }. embeds = the elements that hold another document: [{ name, line }]. */
export function readPage(html) {
  const bodies = [], embeds = [];
  const walk = (node) => {
    const at = node.sourceCodeLocation, name = node.tagName;
    if (EMBEDS.has(name)) embeds.push({ name, line: at ? at.startLine : 0 });
    if (name === 'script' || name === 'style') {
      if (!at || !at.startTag || !at.endTag) throw new Error('line ' + (at ? at.startLine : '?') + ': a <' + name + '> with no end');
      if (!node.namespaceURI.endsWith('/xhtml')) throw new Error('line ' + at.startLine + ': a <' + name + '> inside <svg> or <math>');
      const attr = (key) => node.attrs.find((a) => a.name === key);
      bodies.push({ kind: name, from: at.startTag.endOffset, to: at.endTag.startOffset, line: at.startTag.endLine,
        classicJs: name === 'script' && !attr('src') && JS_TYPE.test(((attr('type') || {}).value || '').trim()) });
      return;
    }
    for (const child of node.childNodes || []) walk(child);
    if (node.content) walk(node.content);
  };
  walk(parseHtml(html, { sourceCodeLocationInfo: true, onParseError: refuseNoEnd }));
  const parts = [];
  let from = 0;
  for (const b of bodies.sort((p, q) => p.from - q.from)) {
    parts.push({ kind: 'markup', text: html.slice(from, b.from) }, { kind: b.kind, text: html.slice(b.from, b.to), line: b.line, classicJs: b.classicJs });
    from = b.to;
  }
  parts.push({ kind: 'markup', text: html.slice(from) });
  return { parts, embeds };
}

/** Which part of a text is a link. For the links of a message (message-bubble.js) and for the marks (msg-format.js),
 * which must never cut a link. LinkRule.cs in C# has the same rule: change both.
 * A link is http(s)://, www. or a plain domain with a well-known ending; not one that hangs on a letter, an "@", a
 * dot, a dash or a slash ("a@b.com"). A longer text than LINKIFY_MAX is not searched, because the search for plain
 * domains grows with the square of the length. */
export const LINKIFY_MAX = 4096;
const BARE_TLDS = 'com|org|net|io|ai|app|dev|co|me|xyz|info|news|link|site|online|network|finance|exchange|market|money|cash|gg|tv|sh|so|to|us|uk|de|fr|es|it|nl|pl|cz|sk|ch|at|se|no|fi|dk|be|pt|gr|hr|rs|ba|si|hu|ro|bg|eu|ca|au|nz|jp|kr|in|br|mx|ar|za|tr|il|ae|sg|hk|tw|id|th|vn|ph|my';
const URL_RE = new RegExp(
  'https?:\\/\\/[^\\s<>"\']+' +
  '|www\\.[^\\s<>"\']+' +
  '|[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\\.(?:' + BARE_TLDS + ')(?:\\/[^\\s<>"\']*)?',
  'gi');

/** The links of a text, in order: [{ start, end, url }]. */
export function urlSpans(text) {
  const out = [];
  for (const m of String(text).matchAll(URL_RE)) {
    const prev = m.index > 0 ? text[m.index - 1] : '';
    if (prev && /[\w@.\-\/]/.test(prev)) continue;
    let url = m[0];
    const trail = url.match(/[.,!?;:]+$/);
    if (trail) url = url.slice(0, url.length - trail[0].length);
    // a ")" too many belongs to the sentence: "(see https://x.com)"
    while (url.endsWith(')') &&
           (url.split('(').length < url.split(')').length)) url = url.slice(0, -1);
    if (!url) continue;
    out.push({ start: m.index, end: m.index + url.length, url });
  }
  return out;
}

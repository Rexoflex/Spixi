// Removes every <!-- … --> comment from a text: the test scripts strip comments from a repo file (a csproj, a manifest,
// a plist, an html shell) before they search it, so that a commented-out line never counts as code.
// The strip repeats until nothing changes. One pass is not enough: in `<!<!-- a -->-- b -->` the first pass removes the
// inner comment and the two remains join into a new comment. Each pass makes the text shorter, so the loop ends.
// It is not a parser: text inside CDATA, and in html `<!-->`, `--!>` or `<!<!--`, can be live for a parser and still be removed
// here (in `<!<!-- a -->-- X -->` the text X goes too), and a cut can join the text on its two sides into a new text. So a check
// that a text is absent, or present, after the strip does not prove it against a spelling made on purpose; it proves it for the
// ordinary comments of the repo's own files.
// For test and build-time scripts only; no app code imports it.
export function stripXmlComments(text) {
  let s = text;
  let prev;
  do {
    prev = s;
    s = s.replace(/<!--[\s\S]*?-->/g, '');
  } while (s !== prev);
  return s;
}

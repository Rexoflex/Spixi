/* A type of the namespace SPIXI.Meta is in sight where the app names it. UIHelpers.cs named SLastMessage with no `using SPIXI.Meta;`: no
 * check compiles that file whole, so the first red was the compiler of a whole build (CS0103, on each platform).
 *   u1 — each file of the app that names such a type by its bare name has `using SPIXI.Meta;`, stands in that namespace, or gives the name
 *        itself (`using X = SPIXI.Meta.X;`). A full name needs nothing. The types are read from the tree, so there is no list to keep.
 *   u2 — the reader itself: small texts that must be seen, and small texts that must not.
 * LIMITS: names, not binding (tree-sitter, scripts/quality/lib-csharp.mjs). Only SPIXI.Meta: another namespace that is not in sight is not
 * seen. A member of another class that has the name of such a type would be red. Each branch of an #if is read. Only the app's own compile
 * is the proof. Break: breaks.mjs. */
import { desc, listFiles, loadParser, parseCs, read } from '../quality/lib-csharp.mjs';

const META = 'SPIXI.Meta', TYPES = ['class_declaration', 'struct_declaration', 'record_declaration', 'interface_declaration', 'enum_declaration', 'delegate_declaration'];
const nameOf = (n) => (n.childForFieldName('name') || { text: '' }).text;

/** the namespace that a node stands in ('' = none) */
function space(node) {
  const file = desc(node.tree.rootNode, ['file_scoped_namespace_declaration'])[0], parts = [];
  if (file) return nameOf(file);
  for (let n = node.parent; n; n = n.parent) {
    if (n.type === 'namespace_declaration') parts.unshift(nameOf(n));
    else if (n.type === 'ERROR' && n.firstChild && n.firstChild.type === 'namespace') parts.unshift(n.namedChild(0).text);   // a file with C# that the parser does not know yet (cs-syntax-check names them)
  }
  return parts.join('.');
}

/** the types that a text declares in SPIXI.Meta itself (not one inside another type) */
export const declared = (src) => desc(parseCs(src).rootNode, TYPES).filter((n) => {
  for (let p = n.parent; p; p = p.parent) if (TYPES.includes(p.type)) return false;
  return space(n) === META;
}).map(nameOf);

/** is this identifier a bare name, so that the compiler must look for it? Not the name that a declaration, an argument or a pattern gives, not the part behind a dot */
function bare(n) {
  const p = n.parent, own = p.childForFieldName('name');
  if (p.type === 'subpattern' && n.nextSibling && n.nextSibling.type === ':') return false;
  return !own || own.id !== n.id || p.type === 'attribute';
}

/** the names of `types` that a text uses bare and does not have in sight */
export function missing(src, types) {
  const root = parseCs(src).rootNode, usings = desc(root, ['using_directive']).map((u) => u.text.replace(/\s+/g, ' '));
  if (usings.some((u) => /^(?:global )?using (?:global::)?SPIXI\.Meta ?;$/.test(u))) return [];
  const alias = new Set(usings.map((u) => (/^(?:global )?using (\w+) ?= ?(?:global::)?SPIXI\.Meta\./.exec(u) || [])[1]));
  return [...new Set(desc(root, ['identifier']).filter((n) => types.has(n.text) && !alias.has(n.text) && bare(n) && space(n) !== META).map((n) => n.text + ':' + (n.startPosition.row + 1)))];
}

export default async function ({ ok, root }) {
  await loadParser();
  const files = listFiles(root, 'Spixi', (f) => f.endsWith('.cs')), text = (f) => read(root, f).replace(/^\ufeff/, '');
  const types = new Set(files.filter((f) => /\bnamespace\s+SPIXI\.Meta\b/.test(text(f))).flatMap((f) => declared(text(f))));
  const named = new RegExp('\\b(?:' + [...types].join('|') + ')\\b'), asks = files.filter((f) => named.test(text(f)));
  const bad = asks.flatMap((f) => missing(text(f), types).map((m) => f + ' ' + m));
  ok(types.size >= 20 && asks.length >= 50 && bad.length === 0, '★ train11 u1 each file that names a type of SPIXI.Meta has the namespace in sight (' + types.size + ' types, ' + asks.length + ' files) — failing: ' + JSON.stringify(bad));

  const T = new Set(['SThing']), wrap = (body, head = 'using IXICore.Meta;') => head + '\nnamespace SPIXI { class A { ' + body + ' } }', hit = (s) => missing(s, T).length;
  const red = { call: 'void f() { SThing.go(); }', type: 'SThing x;', cast: 'object f(object o) => (SThing)o;', of: 'string f() => nameof(SThing.go);', generic: 'List<SThing> x;', argument: 'void f() { g(SThing.go); }', named: 'void f() { g(a: SThing.go); }', text: 'string f() => $"{SThing.go()}";' };
  const calm = { comment: '// SThing.go()\n /* SThing */ int x;', string: 'string f() => "SThing.go()";', full: 'void f() { SPIXI.Meta.SThing.go(); }', member: 'void f() { other.SThing(); }', maybe: 'void f() { other?.SThing(); }', declares: 'int SThing { get; }', argName: 'void f() { g(SThing: 1); }', pattern: 'bool f(object o) => o is B { SThing: 1 };' };
  const wrong = [...Object.keys(red).filter((k) => hit(wrap(red[k])) !== 1), ...Object.keys(calm).filter((k) => hit(wrap(calm[k])) !== 0)];
  const heads = { using: 'using SPIXI.Meta;', alias: 'using SThing = SPIXI.Meta.SThing;' };
  wrong.push(...Object.keys(heads).filter((k) => hit(wrap(red.call, heads[k])) !== 0));
  if (hit('namespace SPIXI.Meta;\nclass A { void f() { SThing.go(); } }') !== 0) wrong.push('inside');
  if (hit(wrap(red.call, '// using SPIXI.Meta;')) !== 1) wrong.push('usingInComment');
  if (hit('namespace SPIXI { using SPIXI.Meta; class A { void f() { SThing.go(); } } }') !== 0) wrong.push('usingInside');
  const cut = (space) => 'namespace ' + space + ' { class A { void f() { SThing.go(); if (a) { b = 0; }';   // a text that the parser cannot read to its end: the namespace is an ERROR node, as in a file with newer C#
  if (parseCs(cut(META)).rootNode.namedChild(0).type !== 'ERROR' || hit(cut(META)) !== 0 || hit(cut('SPIXI')) !== 1) wrong.push('unread');
  if (declared('namespace SPIXI.Meta { class SThing { struct Inner { } } }\nnamespace SPIXI { class Other { } }').join() !== 'SThing' || declared('namespace SPIXI.Meta;\nstatic class SThing { }').join() !== 'SThing') wrong.push('declared');
  ok(wrong.length === 0, '★ train11 u2 the reader of u1 sees a bare name, and not a comment, a string, a full name or a member — failing: ' + JSON.stringify(wrong));
}

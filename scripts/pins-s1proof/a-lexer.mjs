/* ==== s1proof A — unit rows on the C# lexer of scripts/quality/token-equal.mjs (scripts/quality/tokeq/, Roslyn).
 *
 * WHAT THIS PIN IS: a behaviour pin on the token list. Each row writes a small C# file into os.tmpdir() and runs
 * `node scripts/quality/token-equal.mjs --tokens <file>` of the tree under test (by child_process), then reads the
 * `<line>\t<kind>\t<JSON text>` lines and asserts the exact tokens. Row 1 asks the built lexer (buildLexer() of the tree
 * under test) for its `version` line and checks that it names the installed SDK's Roslyn/bincore folder, that the compiler
 * assemblies beside tokeq.dll are byte copies of it, that `version` and `--tokens` refuse a changed copy (placed as the
 * cache entry of a private XDG_CACHE_HOME; both compiler assemblies), that a cache folder open to others is refused, that a
 * changed tool source is a new cache entry, that `--tokens` names the version on stderr, that the version equals
 * `csc -version` of the SDK, and that the build sits in the
 * user's cache folder, outside the tree.
 * Its limits: the rows are small shapes, not the real tree; they prove what Roslyn of THIS SDK gives for them (another SDK
 * may lex a future syntax otherwise, and the version row only names it); the mode row reads the cache folder only on a
 * POSIX file system; the cache-key row runs a dotnet stand-in that refuses `build` (it proves a cache miss, not a
 * build); row 1 proves byte equality with the SDK's Roslyn/bincore assemblies, not that those assemblies are
 * the ones `csc` of a device build uses; the rows read view 0 only (no symbols, every inactive branch lexed again; the
 * symbol views are rows of b-cases); the rows need `dotnet` and fail (never skip) without it; the first run builds the
 * lexer into the user's cache folder (some seconds).
 * Rows: 1 version and the SDK's compiler · 2 comments and white space give no token; a "// x" string is one token ·
 * 3 every #if / #elif / #else branch is lexed, with the directive tokens and conditions; a directive in an inactive
 * region carries +inactive · 4 interpolated strings
 * ($"{x:/*}", a comment in a hole, a raw $"""…""") · 5 a Unicode format character stays in an identifier · 6 a #region
 * message is a token · 7 the JS helpers isPageJs and jsTokens (the goal, +nl, a fixed goal that fails, .mjs) · 8 a comment
 * holding the generated-code marker is a token.
 * Self-check: one token of Program.cs changed in a copy of the tree (node scripts/run-pins.mjs --root <copy>
 * pins-s1proof/a-lexer) turns the row of that code red. */
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, statSync, cpSync, appendFileSync, mkdirSync, chmodSync, symlinkSync, readdirSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join as pjoin, dirname, basename } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export default async function ({ ok, root }) {
  const cliPath = pjoin(root, 'scripts', 'quality', 'token-equal.mjs');
  const te = await import(pathToFileURL(cliPath).href);
  const tmp = mkdtempSync(pjoin(tmpdir(), 's1proof-a-'));
  let n = 0;
  /* the token list of one C# text → { code, toks: [{ line, kind, text }], err } */
  const lex = (text) => {
    const f = pjoin(tmp, 'f' + (++n) + '.cs');
    writeFileSync(f, text);
    const r = spawnSync(process.execPath, [cliPath, '--tokens', f], { encoding: 'utf8' });
    const toks = (r.stdout || '').split('\n').filter(Boolean).map((l) => {
      const [line, kind, ...rest] = l.split('\t');
      let t; try { t = JSON.parse(rest.join('\t')); } catch (e) { t = '<bad JSON ' + rest.join('\t') + '>'; }
      return { line: Number(line), kind, text: t };
    });
    return { code: r.status, toks, err: r.stderr || '' };
  };
  const kt = (toks) => toks.map((t) => t.kind + ' ' + t.text);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');

  try {
    /* 1 version: the lexer is the SDK's own compiler */
    const dll = te.buildLexer();
    const v = spawnSync('dotnet', [dll, 'version'], { encoding: 'utf8' });
    const m = /^roslyn (\d+\.\d+\.\d+\S*) (.+)$/.exec((v.stdout || '').trim());
    const sdkV = spawnSync('dotnet', ['--version'], { encoding: 'utf8' }).stdout.trim();
    const sdkLine = (spawnSync('dotnet', ['--list-sdks'], { encoding: 'utf8' }).stdout || '').split('\n').find((l) => l.startsWith(sdkV + ' ['));
    const bincore = sdkLine ? pjoin(sdkLine.slice(sdkLine.indexOf('[') + 1, sdkLine.lastIndexOf(']')), sdkV, 'Roslyn', 'bincore') : '';
    const folder = m ? m[2] : '';
    const names = ['Microsoft.CodeAnalysis.dll', 'Microsoft.CodeAnalysis.CSharp.dll'];
    const fromBincore = /Roslyn[\\/]bincore[\\/]?$/.test(folder);
    const byteEqual = Boolean(bincore) && names.every((x) => existsSync(pjoin(folder, x)) && existsSync(pjoin(bincore, x)) && sha(pjoin(folder, x)) === sha(pjoin(bincore, x)));
    ok(v.status === 0 && m && fromBincore && folder === bincore && byteEqual,
      'S1PROOF-A 1 version: "roslyn <version> <folder>", the folder is Roslyn/bincore of SDK ' + sdkV + ', and the two compiler assemblies beside tokeq.dll are byte copies of its files (got ' + JSON.stringify((v.stdout || '').trim()) + '; bincore ' + bincore + '; ends in bincore ' + fromBincore + ', byte-equal ' + byteEqual + ')');
    /* a lexer whose compiler assembly is not the SDK's copy (one byte appended) is refused by `version` */
    const fake = pjoin(tmp, 'fake-out'); cpSync(dirname(dll), fake, { recursive: true });
    appendFileSync(pjoin(fake, 'Microsoft.CodeAnalysis.CSharp.dll'), Buffer.from([0]));
    const vf = spawnSync('dotnet', [pjoin(fake, 'tokeq.dll'), 'version'], { encoding: 'utf8' });
    ok(vf.status === 2 && (vf.stdout || '') === '' && /not the SDK's own copy/.test(vf.stderr || ''),
      'S1PROOF-A 1 version refuses a changed copy: Microsoft.CodeAnalysis.CSharp.dll with one byte appended → exit 2, no version line (exit ' + vf.status + ', ' + JSON.stringify((vf.stderr || '').trim().split('\n')[0]) + ')');
    const cache = pjoin(process.env.XDG_CACHE_HOME || pjoin(homedir(), '.cache'), 'spixi-tokeq');
    const cmode = existsSync(cache) ? statSync(cache).mode & 0o077 : -1;
    /* --tokens runs the same byte check first: the changed copy, placed as the cache entry of a private cache folder */
    const xdg = pjoin(tmp, 'xdg'); const entry = pjoin(xdg, 'spixi-tokeq', basename(dirname(dirname(dll))));
    cpSync(dirname(dirname(dll)), entry, { recursive: true });
    appendFileSync(pjoin(entry, 'out', 'Microsoft.CodeAnalysis.CSharp.dll'), Buffer.from([0]));
    const tf = pjoin(tmp, 'tok.cs'); writeFileSync(tf, 'class A { }\n');
    const vt = spawnSync(process.execPath, [cliPath, '--tokens', tf], { encoding: 'utf8', env: { ...process.env, XDG_CACHE_HOME: xdg } });
    ok(vt.status === 2 && (vt.stdout || '') === '' && /not the SDK's own copy/.test(vt.stderr || ''),
      'S1PROOF-A 1 --tokens refuses a changed copy: the same cache entry with one byte appended to the compiler assembly → exit 2, no token line (exit ' + vt.status + ', ' + JSON.stringify((vt.stderr || '').trim().split('\n')[0]) + ')');
    const xdgB = pjoin(tmp, 'xdgB'); const entryB = pjoin(xdgB, 'spixi-tokeq', basename(dirname(dirname(dll))));
    cpSync(dirname(dirname(dll)), entryB, { recursive: true });
    appendFileSync(pjoin(entryB, 'out', 'Microsoft.CodeAnalysis.dll'), Buffer.from([0]));
    const vb = spawnSync(process.execPath, [cliPath, '--tokens', tf], { encoding: 'utf8', env: { ...process.env, XDG_CACHE_HOME: xdgB } });
    ok(vb.status === 2 && (vb.stdout || '') === '' && /Microsoft\.CodeAnalysis\.dll is not the SDK's own copy/.test(vb.stderr || ''),
      'S1PROOF-A 1 --tokens refuses a changed second assembly: Microsoft.CodeAnalysis.dll with one byte appended → exit 2 (exit ' + vb.status + ', ' + JSON.stringify((vb.stderr || '').trim().split('\n')[0]) + ')');
    /* the cache folder must be the user's own and closed to others */
    const xdgC = pjoin(tmp, 'xdgC'); mkdirSync(pjoin(xdgC, 'spixi-tokeq'), { recursive: true }); chmodSync(pjoin(xdgC, 'spixi-tokeq'), 0o777);
    const vc = spawnSync(process.execPath, [cliPath, '--tokens', tf], { encoding: 'utf8', env: { ...process.env, XDG_CACHE_HOME: xdgC } });
    ok(vc.status === 2 && (vc.stdout || '') === '' && /is not a folder of this user closed to others \(mode 777\)/.test(vc.stderr || ''),
      'S1PROOF-A 1 cache open to others: a spixi-tokeq folder of mode 777 → exit 2, nothing built or run (exit ' + vc.status + ', ' + JSON.stringify((vc.stderr || '').trim().split('\n')[0]) + ')');
    /* a changed tool source is a new cache entry: two copies of the tool, one with a comment added to Program.cs, a dotnet
     * that refuses to build; the unchanged copy finds the cached entry, the changed one must build (and fails) */
    const copyTool = (name, extra) => {
      const t = pjoin(tmp, name); mkdirSync(pjoin(t, 'scripts'), { recursive: true });
      cpSync(pjoin(root, 'scripts', 'quality'), pjoin(t, 'scripts', 'quality'), { recursive: true, filter: (src) => !/[\\/](bin|obj)([\\/]|$)/.test(src) });
      cpSync(pjoin(root, 'scripts', 'size-lib.mjs'), pjoin(t, 'scripts', 'size-lib.mjs'));
      symlinkSync(pjoin(root, 'node_modules'), pjoin(t, 'node_modules'));
      if (extra) appendFileSync(pjoin(t, 'scripts', 'quality', 'tokeq', 'Program.cs'), extra);
      return pjoin(t, 'scripts', 'quality', 'token-equal.mjs');
    };
    const xdgD = pjoin(tmp, 'xdgD'); cpSync(dirname(dirname(dll)), pjoin(xdgD, 'spixi-tokeq', basename(dirname(dirname(dll)))), { recursive: true });
    const fakeDn = pjoin(tmp, 'fake-dotnet'); writeFileSync(fakeDn, '#!/bin/sh\nif [ "$1" = build ]; then echo "error: this row builds nothing" >&2; exit 1; fi\nexec dotnet "$@"\n'); chmodSync(fakeDn, 0o755);
    const envD = { ...process.env, XDG_CACHE_HOME: xdgD, TOKEQ_DOTNET: fakeDn };
    const d1 = spawnSync(process.execPath, [copyTool('t1', null), '--tokens', tf], { encoding: 'utf8', env: envD });
    const d2 = spawnSync(process.execPath, [copyTool('t2', '\n// one more comment line\n'), '--tokens', tf], { encoding: 'utf8', env: envD });
    ok(d1.status === 0 && /ClassKeyword/.test(d1.stdout || '') && d2.status === 2 && /the lexer build failed/.test(d2.stderr || '') && readdirSync(pjoin(xdgD, 'spixi-tokeq')).length === 1,
      'S1PROOF-A 1 cache key: an unchanged copy of the tool reuses the cached lexer; a copy with one comment line added to Program.cs needs a new entry (its build is refused here → exit 2) (got ' + d1.status + ', ' + d2.status + ' ' + JSON.stringify((d2.stderr || '').trim().split('\n')[0]) + ')');
    const csc = spawnSync('dotnet', [pjoin(bincore, 'csc.dll'), '-version'], { encoding: 'utf8' });
    const cscVer = (csc.stdout || '').trim().split(/[ +]/)[0];
    ok(csc.status === 0 && m && cscVer.length > 0 && m[1] === cscVer, 'S1PROOF-A 1 version is csc\'s: the Roslyn version equals `csc -version` of the SDK\'s Roslyn/bincore (cut at the build tag) (' + (m && m[1]) + ' vs ' + JSON.stringify((csc.stdout || '').trim()) + ')');
    ok(basename(dll) === 'tokeq.dll' && basename(dirname(dll)) === 'out' && dirname(dirname(dirname(dll))) === cache && !dll.startsWith(root + '/') && cmode === 0,
      'S1PROOF-A 1 build: the lexer is built in the user\'s cache folder <XDG_CACHE_HOME or ~/.cache>/spixi-tokeq/<hash>/out, never in the tree, the folder closed to group and others (' + dll + ', mode bits g/o ' + (cmode >= 0 ? cmode.toString(8) : 'missing') + ')');

    /* 1 the --tokens list names the Roslyn version on stderr; stdout holds only the token lines */
    const tv = spawnSync(process.execPath, [cliPath, '--tokens', (() => { const f = pjoin(tmp, 'v.cs'); writeFileSync(f, 'class A { }\n'); return f; })()], { encoding: 'utf8' });
    ok(tv.status === 0 && m && tv.stderr === 'token-equal: the tokens of Roslyn ' + m[1] + '\n' && !/Roslyn|token-equal/.test(tv.stdout) && tv.stdout.split('\n').filter(Boolean).every((l) => /^\d+\t\S+\t"/.test(l)),
      'S1PROOF-A 1 --tokens version: stderr is "token-equal: the tokens of Roslyn ' + (m && m[1]) + '", stdout only token lines (got ' + JSON.stringify(tv.stderr) + ')');

    /* 2 comments and white space */
    const c2 = lex('// one\n/* two\n   lines */\n/// <summary>three</summary>\n/** four */\n   \t\n');
    ok(c2.code === 0 && c2.toks.length === 0, 'S1PROOF-A 2 comments only: //, /* */, /// and /** */ with white space give no token (exit ' + c2.code + ', ' + c2.toks.length + ' tokens)');
    const c2b = lex('/// <summary>x</summary>\nclass A { /* c */ string s = "// x"; // tail\n}\n');
    ok(c2b.code === 0 && same(kt(c2b.toks), ['ClassKeyword class', 'IdentifierToken A', 'OpenBraceToken {', 'StringKeyword string', 'IdentifierToken s', 'EqualsToken =', 'StringLiteralToken "// x"', 'SemicolonToken ;', 'CloseBraceToken }']) && c2b.toks[6].line === 2 && c2b.toks[8].line === 3,
      'S1PROOF-A 2 string "// x": exactly the code tokens, the string is ONE StringLiteralToken "\\"// x\\"" at line 2 (got ' + JSON.stringify(kt(c2b.toks)) + ')');

    /* 3 every #if branch */
    const c3 = lex('class A\n{\n#if ANDROID\n    void P() { Foo(); }\n#elif IOS\n    void Q() { Bar(); }\n#else\n    void R() { Baz(); }\n#endif\n}\n');
    const body = (name, fn) => ['VoidKeyword void', 'IdentifierToken ' + name, 'OpenParenToken (', 'CloseParenToken )', 'OpenBraceToken {', 'IdentifierToken ' + fn, 'OpenParenToken (', 'CloseParenToken )', 'SemicolonToken ;', 'CloseBraceToken }'];
    const want3 = ['ClassKeyword class', 'IdentifierToken A', 'OpenBraceToken {',
      'HashToken #', 'IfKeyword if', 'IdentifierToken ANDROID', 'EndOfDirectiveToken ', ...body('P', 'Foo'),
      'HashToken #', 'ElifKeyword elif', 'IdentifierToken IOS', 'EndOfDirectiveToken ', ...body('Q', 'Bar'),
      'HashToken #', 'ElseKeyword else', 'EndOfDirectiveToken ', ...body('R', 'Baz'),
      'HashToken #', 'EndIfKeyword endif', 'EndOfDirectiveToken ', 'CloseBraceToken }'];
    ok(c3.code === 0 && same(kt(c3.toks), want3), 'S1PROOF-A 3 #if/#elif/#else: the tokens of every branch (inactive ones too) and the directives with ANDROID and IOS, in order (got ' + JSON.stringify(kt(c3.toks)) + ')');
    const foo = c3.toks.find((t) => t.text === 'Foo'); const bar = c3.toks.find((t) => t.text === 'Bar');
    ok(foo && foo.line === 4 && bar && bar.line === 6, 'S1PROOF-A 3 lines: a token of an inactive branch carries its own file line (Foo 4, Bar 6; got ' + (foo && foo.line) + ', ' + (bar && bar.line) + ')');

    const c3n = lex('class A\n{\n#if ANDROID\n#if X\n    int a;\n#endif\n#pragma warning disable CS1\n#endif\n}\n');
    const inact = c3n.toks.filter((t) => /\+inactive$/.test(t.kind)).map((t) => t.line + ' ' + t.kind);
    ok(c3n.code === 0 && inact.includes('4 HashToken+inactive') && inact.includes('4 IdentifierToken+inactive') && inact.includes('6 EndIfKeyword+inactive') && inact.includes('7 PragmaKeyword+inactive') && !c3n.toks.some((t) => t.line === 3 && /\+inactive/.test(t.kind)) && !c3n.toks.some((t) => t.line === 8 && /\+inactive/.test(t.kind)),
      'S1PROOF-A 3 inactive directives: a nested #if X and a #pragma inside an inactive #if ANDROID carry +inactive on every token; the active #if / #endif do not (got ' + JSON.stringify(inact) + ')');

    /* 4 interpolated strings */
    const c4 = lex('class A { string t = $"{x:/*}"; int z = 1; /* */ }\n');
    const k4 = kt(c4.toks);
    ok(c4.code === 0 && same(k4.slice(5, 13), ['EqualsToken =', 'InterpolatedStringStartToken $"', 'OpenBraceToken {', 'IdentifierToken x', 'ColonToken :', 'InterpolatedStringTextToken /*', 'CloseBraceToken }', 'InterpolatedStringEndToken "']) && same(k4.slice(13), ['SemicolonToken ;', 'IntKeyword int', 'IdentifierToken z', 'EqualsToken =', 'NumericLiteralToken 1', 'SemicolonToken ;', 'CloseBraceToken }']),
      'S1PROOF-A 4 $"{x:/*}": split into its parts, the "/*" is format text, and int z = 1 after it is still code (got ' + JSON.stringify(k4) + ')');
    const c4b = lex('class A { string u = $"a{ /* c */ q // d\n}b"; }\n');
    ok(c4b.code === 0 && same(kt(c4b.toks).slice(6, 13), ['InterpolatedStringStartToken $"', 'InterpolatedStringTextToken a', 'OpenBraceToken {', 'IdentifierToken q', 'CloseBraceToken }', 'InterpolatedStringTextToken b', 'InterpolatedStringEndToken "']) && !c4b.toks.some((t) => /\/\*|\/\//.test(t.text)),
      'S1PROOF-A 4 comment in a hole: the /* c */ and // d inside the hole are dropped, the hole\'s identifier is a token (got ' + JSON.stringify(kt(c4b.toks)) + ')');
    const c4c = lex('class A { string v = $"""x{q}y"""; }\n');
    ok(c4c.code === 0 && same(kt(c4c.toks).slice(6, 13), ['InterpolatedSingleLineRawStringStartToken $"""', 'InterpolatedStringTextToken x', 'OpenBraceToken {', 'IdentifierToken q', 'CloseBraceToken }', 'InterpolatedStringTextToken y', 'InterpolatedRawStringEndToken """']),
      'S1PROOF-A 4 raw $"""x{q}y""": split too, q is an identifier token (got ' + JSON.stringify(kt(c4c.toks)) + ')');

    /* 5 a format character inside an identifier */
    for (const [nm, ch] of [['U+200D', '\u200D'], ['U+200B', '\u200B']]) {
      const c5 = lex('class A { int a' + ch + 'b = 0; }\n');
      const id = c5.toks.filter((t) => t.kind === 'IdentifierToken').map((t) => t.text);
      ok(c5.code === 0 && same(id, ['A', 'a' + ch + 'b']), 'S1PROOF-A 5 ' + nm + ': the format character is kept in the identifier\'s text (one IdentifierToken "a' + nm + 'b"; got ' + JSON.stringify(id) + ')');
    }

    /* 6 the #region message */
    const c6 = lex('#region The send path\nclass A { }\n#endregion\n');
    ok(c6.code === 0 && same(kt(c6.toks).slice(0, 4), ['HashToken #', 'RegionKeyword region', 'PreprocessingMessageTrivia The send path', 'EndOfDirectiveToken ']),
      'S1PROOF-A 6 #region: the message is kept as a PreprocessingMessageTrivia token (a #region name change is a difference) (got ' + JSON.stringify(kt(c6.toks).slice(0, 4)) + ')');

    /* 7 the JS helpers */
    ok(te.isPageJs('src/a.js') && te.isPageJs('src/x/b.mjs') && !te.isPageJs('src/a.css') && !te.isPageJs('scripts/a.js') && !te.isPageJs('Spixi/Resources/Raw/html/a.js'),
      'S1PROOF-A 7 isPageJs: src/**.js and .mjs only (not CSS, not scripts/, not the built html)');
    const acorn = await import(pathToFileURL(pjoin(root, 'node_modules', 'acorn', 'dist', 'acorn.mjs')).href);
    const kj = (r) => (r && r.toks ? r.toks.map((t) => t.kind + ' ' + t.text) : r);
    const j = te.jsTokens(acorn, '﻿// c\nvar r = /a[//]b/; /* d */ var s = "//";\n', null, 'src/a.js');
    ok(j.goal === 'module' && same(kj(j), ['var var', 'name r', '= =', 'regexp /a[//]b/', '; ;', 'var var', 'name s', '= =', 'string "//"', '; ;']) && j.toks[0].line === 2,
      'S1PROOF-A 7 jsTokens: goal module, comments and the BOM dropped, a regex with // and a "//" string one token each, the first token carries no +nl although a comment line stands above it (got ' + JSON.stringify([j.goal, kj(j)]) + ')');
    const jn = te.jsTokens(acorn, 'function f() { return /*\n*/ x; }\n', null, 'src/a.js');
    const jn2 = te.jsTokens(acorn, 'function f() { return /* */ x; }\n', null, 'src/a.js');
    const xKind = (r) => (r.toks.find((t) => t.text === 'x') || {}).kind;
    ok(xKind(jn) === 'name+nl' && xKind(jn2) === 'name', 'S1PROOF-A 7 jsTokens +nl: a line break inside a comment before a token marks it (return /*⏎*/ x returns undefined) (got ' + xKind(jn) + ', ' + xKind(jn2) + ')');
    const js1 = te.jsTokens(acorn, 'with (o) { a = 1; }\n', null, 'src/a.js');
    const js2 = te.jsTokens(acorn, 'with (o) { a = 1; }\n', 'module', 'src/a.js');
    ok(js1.goal === 'script' && js1.toks.length > 0 && js2.goal === 'module' && js2.toks === null && typeof js2.error === 'string' && js2.error.length > 0,
      'S1PROOF-A 7 jsTokens goal: a script-only text is read as a script when no goal is given, and gives toks null with an error in a fixed module goal (got ' + JSON.stringify([js1.goal, js2.goal, js2.toks, js2.error]) + ')');
    let threw = ''; try { te.jsTokens(acorn, 'with (o) { a = 1; }\n', null, 'src/a.mjs'); } catch (e) { threw = e.message; }
    ok(/acorn cannot read the file/.test(threw), 'S1PROOF-A 7 jsTokens .mjs: a .mjs file is a module only (a script-only text throws) (got ' + JSON.stringify(threw) + ')');

    /* 8 the generated-code marker in a comment is a token */
    const mark = '<' + 'auto-generated/>'; const mark2 = '<' + 'AutoGenerated>';
    const c8 = lex('// ' + mark + '\n/* ' + mark2 + ' */\n// a header\nclass A { }\n');
    ok(c8.code === 0 && same(kt(c8.toks).slice(0, 3), ['AutoGeneratedComment // ' + mark, 'AutoGeneratedComment /* ' + mark2 + ' */', 'ClassKeyword class']),
      'S1PROOF-A 8 generated marker: a comment holding the marker (any letter case, // or /* */) is a token; a plain comment is not (got ' + JSON.stringify(kt(c8.toks).slice(0, 3)) + ')');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

/* ==== s1proof B — the command line of scripts/quality/token-equal.mjs on temporary git repositories.
 *
 * WHAT THIS PIN IS: a behaviour pin. Each case builds a small git repository in os.tmpdir() (a base commit and a head
 * commit; the `git` binary of the machine, a fixed name and address, signing off), then runs
 * `node scripts/quality/token-equal.mjs --repo <tmp> --base HEAD^ --head HEAD [--rename-map <file>] [--js]` of the tree
 * under test by child_process and asserts the exit code AND the key output line: the row(s) of the case (EQUAL / DIFF /
 * NEW / GONE / RENAME / MODE / CAPTURE / LEFTOVER, with the file, the view of a DIFF row and for most DIFF rows the
 * exact file:line on both sides), the `not compared` line and the RESULT line with the Roslyn version (and the acorn
 * version when a JS file was compared) that the lexer's `version` line and node_modules/acorn name. A break case must
 * be red for exactly its reason: exactly the rows that are not EQUAL that the case names. An error case must be exit 2
 * with no row, no RESULT line and its own message. All repositories are removed at the end.
 * Its limits: the cases are small shapes, not the real history (the real-data run is in the handoff); a pass proves
 * lexical equality as the Roslyn of this SDK and the pinned acorn read it, not that the code means the same; a map run
 * proves lexical equality modulo the map, and the CAPTURE / LEFTOVER rows pin a best-effort check with one shape per
 * case, not every way a name can be bound (the platform compiles prove the binding); the symbol views are the subsets
 * of the symbols the file's own conditions name (the rows show a few shapes of a verbatim string that runs past a
 * directive, not every construct that can); the Pattern set is frozen here as a literal list of its names (a change of
 * the set is made with that row); the environment rows set GIT_DIR / GIT_WORK_TREE,
 * diff.relative, core.worktree and a shadowing tag only, not every GIT_* variable, config key or ref; the rows need
 * `git` and `dotnet` on the PATH (without them they FAIL, never skip); a file under src/ is compared only with --js (a
 * row below holds that); the rename map applies to C# only.
 * Cases: P pass (exit 0) — comment-only, reflow, a comment beside List<List<int>>, white space around a touching >>,
 * ?. and ?[ split by a space (the parser joins them), a comment in an inactive #if ANDROID, a trailing reason comment on
 * a catch line inside #if ANDROID, a doc comment, a BOM, a rename with the map (in code, a hole, an inactive branch),
 * escaped, Cf-spelled and @ base identifiers renamed by the map, a file rename with the map, non-app files only (the C#
 * and Spixi/ ones named), .editorconfig and a scripts/x.CS named, a csproj only, a lower-case spixi/ path, build files (.gitattributes, .globalconfig,
 * Directory.Build.props, global.json, local-nuget/X.nupkg named), --js comment-only (module and script; script only), a
 * JS header comment above the first statement, a mapped move into a nested obj folder (Spixi/Lib/obj), a comment edit
 * beside a directive in an inactive branch, src without --js, comment-only edits in files with 5 and 10 condition
 * symbols, a GIT_DIR of another repository in the caller's environment · B break (exit 1) — a "// x" string, an #if
 * condition, code into a comment, the $"{x:/*}" shape, a format character in an identifier and in a path (also an
 * astral one), a rename without the map, a rename the map does not list, a CAPTURE (in the changed file, an unchanged
 * partial class file, a using in another file, only in a symbol view, only in a view the fixed point finds, through an
 * escaped and a Cf-spelled identifier, the …Attribute form (C# and XAML) and the stripped form (target BarAttribute,
 * base class Bar), Spixi-PushService, RocksDbSharp, a .CS file, a XAML x:Name (line 1; column 0 of line 3 of
 * App.xaml), a UTF-16 LE and BE XAML, XML character references (also upper-case hex), an Android resource file name
 * (also a nine-patch stem), values file and .xaml, --repo a subfolder), a LEFTOVER (a platform folder file, inside #if
 * ANDROID of an unchanged file, an overload and its caller, an Android resource file name, a .cs under the resource
 * folder, an Attribute short form left in the compared file), a symlinked .cs, .xaml and Android values file in both
 * trees, a symlinked FOLDER above a channel (Spixi/Platforms/Android/Resources, Spixi/Views), XAML paths that hold a
 * line break (LF, U+2028), a renamed condition symbol that switches directives of an inactive region, the map not reaching string text or a #region
 * message, a new file, a deleted file, a file rename outside the map, a git -M rename to a non-app path, a mapped rename
 * while git -M pairs another deleted file, a mapped rename to another kind of file (also docs/*.txt → Spixi/*.cs), into
 * each platform folder (android, ios, maccatalyst, windows, a mixed-case one), into or out of a folder the build skips
 * (obj, BIN, a dot folder; bin / obj only as the first folder under Spixi/, so Spixi/bin/a → Spixi/Sub/bin is "out
 * of" and Spixi/Sub/obj → Spixi/obj is "into"), or to / from a generated-code name (.g.cs, .Designer.cs, .generated.cs, .g.i.cs,
 * TemporaryGeneratedFile_), a header comment that becomes the generated-code marker, a code token in an inactive #if and
 * in an active and an inactive #else, >> / >>= / .. split by a space, a verbatim string that runs past #else in one
 * symbol view only (ANDROID; two and three symbols; two of 8 symbols; a symbol seen only in one view; a symbol named
 * only in #elif), code appended at the end (C# and JS), a file that became a symlink and a symlink that became a file,
 * a mapped rename into a symlink and out of one (each symlink's target text is the code itself, so a read of the blob
 * would say EQUAL), diff.relative with --repo a
 * subfolder, a GIT_DIR of another repository, core.worktree set to another repository, a tag named like the head blob's
 * short id, --js code, --js regex with //, a JS statement moved to its own line, a line break (LF, U+2028, U+2029, CR)
 * in a comment after return, a JS head that parses only in another goal, a JS comment that only the script goal reads
 * (`<!--`), the last JS statement deleted, a mapped .js → .mjs rename · E error (exit 2) — no arguments, an unknown
 * argument, an unknown revision, not a git repository, base and head the same commit, a map that is not JSON, an
 * unknown map key, a duplicate JSON key (top level, in identifiers, in files), a keyword in the map (with and without a
 * C# change), a reserved or contextual name (var, nameof, field, value, dynamic, args, _, nint, nuint, notnull,
 * unmanaged; also as the target), a non-ASCII letter, two names or two files to one target, a chain and a swap, a
 * pattern name as target (Select) and as key (GetEnumerator), every name of the Pattern set as key and as target, more
 * than 10 condition symbols, TOKEQ_DOTNET that does not exist, C# text that is not valid in its encoding (UTF-8, UTF-8
 * with a BOM, UTF-16 with a lone surrogate), a XAML with a NUL, a UTF-32 LE and BE XAML, a tree path that is not UTF-8
 * in an unchanged file, a src file that is not UTF-8, a changed path
 * that is not UTF-8, --tokens with --repo · V the versions in the RESULT line (C#, with JS, without JS) · S the output
 * of a multi-file case is stable and sorted · U unit rows on platformParts and skippedFolder.
 * Self-check: one token of token-equal.mjs or Program.cs changed in a copy of the tree (node scripts/run-pins.mjs
 * --root <copy> pins-s1proof/b-cases) turns the row of that code red. */
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join as pjoin, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';

export default async function ({ ok, root }) {
  const cliPath = pjoin(root, 'scripts', 'quality', 'token-equal.mjs');
  const te = await import(pathToFileURL(cliPath).href);
  const tmp = mkdtempSync(pjoin(tmpdir(), 's1proof-b-'));
  let n = 0;

  const gitIn = (dir, input, ...a) => {
    const r = spawnSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...a], { encoding: 'utf8', input });
    if (r.status !== 0) throw new Error('git ' + a.join(' ') + ': ' + (r.stderr || r.error));
    return r.stdout.trim();
  };
  const write = (dir, files) => { for (const [rel, body] of Object.entries(files)) { if (body === null || (body && body.symlink)) continue; const p = pjoin(dir, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, body); } };
  /* a repository with a base commit and a head commit; a head value of null deletes the file, { symlink: 'target' }
   * makes it a symlink in the index, a Buffer is written as bytes → the repository folder */
  const mk = (base, head) => {
    const repo = pjoin(tmp, 'r' + (++n)); mkdirSync(repo);
    gitIn(repo, null, 'init', '-q', '-b', 'main', '--template=');
    write(repo, base);
    // a symlink of the base is a real one in the work tree, so that the head commit keeps it
    for (const [rel, body] of Object.entries(base)) if (body && body.symlink) { mkdirSync(dirname(pjoin(repo, rel)), { recursive: true }); symlinkSync(body.symlink, pjoin(repo, rel)); }
    gitIn(repo, null, 'add', '-A'); gitIn(repo, null, 'commit', '-q', '-m', 'base');
    for (const [rel, body] of Object.entries(head)) if (body === null) gitIn(repo, null, 'rm', '-q', rel);
    write(repo, head); gitIn(repo, null, 'add', '-A');
    for (const [rel, body] of Object.entries(head)) {
      if (body && body.symlink) { const blob = gitIn(repo, body.symlink, 'hash-object', '-w', '--stdin'); gitIn(repo, null, 'update-index', '--add', '--cacheinfo', '120000,' + blob + ',' + rel); }
    }
    gitIn(repo, null, 'commit', '-q', '-m', 'head');
    return repo;
  };
  const mapFile = (obj) => { const p = pjoin(tmp, 'map' + (++n) + '.json'); writeFileSync(p, typeof obj === 'string' ? obj : JSON.stringify(obj)); return p; };
  const cli = (args, env) => {
    const e = { ...process.env, ...(env || {}) }; if (!env || !('TOKEQ_DOTNET' in env)) delete e.TOKEQ_DOTNET;
    const r = spawnSync(process.execPath, [cliPath, ...args], { encoding: 'utf8', env: e });
    const lines = (r.stdout || '').split('\n').filter(Boolean);
    const rows = lines.filter((l) => /^(EQUAL|DIFF|NEW|GONE|RENAME|MODE|CAPTURE|LEFTOVER)\s/.test(l));
    // the RESULT line: the verdict, then ` · Roslyn <v>` and, when a JS file was compared, ` · acorn <v>`; `result` is the
    // verdict part only when the line has exactly that shape (else the whole line, which no row expects)
    const full = lines.find((l) => l.startsWith('RESULT ')) || '';
    const rm = /^(RESULT .*?) · Roslyn (\S+)(?: · acorn (\S+))?$/.exec(full);
    return { code: r.status, out: r.stdout || '', err: r.stderr || '', lines, rows, bad: rows.filter((l) => !l.startsWith('EQUAL')), full, result: rm ? rm[1] : full, roslyn: rm ? rm[2] : null, acorn: rm ? rm[3] || null : null, nc: lines.find((l) => l.startsWith('not compared: ')) || '' };
  };
  const runOn = (repo, extra = [], env) => cli(['--repo', repo, '--base', 'HEAD^', '--head', 'HEAD', ...extra], env);
  /* the versions every verdict must name: the lexer's own `version` line and the installed acorn */
  const ROSLYN = spawnSync('dotnet', [te.buildLexer(), 'version'], { encoding: 'utf8' }).stdout.trim().split(' ')[1];
  const ACORN = JSON.parse(readFileSync(pjoin(root, 'node_modules', 'acorn', 'package.json'), 'utf8')).version;
  const jsCompared = (r) => r.rows.some((l) => /^(EQUAL|DIFF) +src\/\S*\.m?js[ )]/.test(l) || /^(EQUAL|DIFF) +src\/\S* → src\/\S*\.m?js[ )]/.test(l));
  const versions = (r) => r.roslyn === ROSLYN && r.acorn === (jsCompared(r) ? ACORN : null);
  const brief = (r) => 'exit ' + r.code + '; ' + JSON.stringify(r.rows) + ' ' + JSON.stringify(r.full) + (r.err ? ' stderr ' + JSON.stringify(r.err.trim().split('\n')[0]) : '');

  /* exit 0: every row EQUAL and `row` (a RegExp) among them; `nc` the count of the not-compared line */
  const pass = (name, repo, { extra = [], row, compared = 1, nc = 0 } = {}) => {
    const r = runOn(repo, extra);
    const good = r.code === 0 && versions(r) && r.bad.length === 0 && r.result === 'RESULT EQUAL (' + compared + ' file' + (compared === 1 ? '' : 's') + ' compared)' && (!row || r.rows.some((l) => row.test(l))) && r.nc.startsWith('not compared: ' + nc + ' ');
    ok(good, 'S1PROOF-B ' + name + ': exit 0, RESULT EQUAL (' + compared + ')' + (row ? ', a row ' + row : '') + ' (got ' + brief(r) + ')');
    return r;
  };
  /* exit 1 for exactly one reason: one non-EQUAL row, matching `row` */
  const brk = (name, repo, row, extra = []) => {
    const r = runOn(repo, extra);
    const good = r.code === 1 && versions(r) && r.bad.length === 1 && row.test(r.bad[0]) && /^RESULT DIFFERENT \(1 of \d+ files?\)$/.test(r.result);
    ok(good, 'S1PROOF-B ' + name + ': exit 1, exactly one row ' + row + ', RESULT DIFFERENT (got ' + brief(r) + ')');
    return r;
  };
  /* exit 1 with exactly these non-EQUAL rows (each a RegExp, in output order) */
  const brkN = (name, repo, rowsRe, extra = []) => {
    const r = runOn(repo, extra);
    const good = r.code === 1 && versions(r) && r.bad.length === rowsRe.length && rowsRe.every((re, i) => re.test(r.bad[i])) && /^RESULT DIFFERENT \(\d+ of \d+ files?\)$/.test(r.result);
    ok(good, 'S1PROOF-B ' + name + ': exit 1, exactly the rows ' + rowsRe.join(' ') + ' (got ' + brief(r) + ')');
    return r;
  };
  /* exit 2, never a verdict */
  const err = (name, r, msg) => {
    ok(r.code === 2 && r.result === '' && r.rows.length === 0 && /^token-equal: /.test(r.err) && (!msg || msg.test(r.err)), 'S1PROOF-B ' + name + ': exit 2, no row, no RESULT, a token-equal: message' + (msg ? ' ' + msg : '') + ' (got ' + brief(r) + ')');
  };

  const C = (body) => 'namespace N\n{\n    class A\n    {\n' + body + '    }\n}\n';   // body starts at line 5
  const A = 'Spixi/A.cs';
  const X1 = C('        int x = 1;\n');

  try {
    /* ── P: equal tokens, exit 0 ── */
    pass('P comment-only', mk({ [A]: X1 }, { [A]: C('        // the count starts at one so the first row shows\n        int x = 1; /* why */\n') }), { row: /^EQUAL  Spixi\/A\.cs \(\d+ tokens\)$/ });
    pass('P reflow', mk({ [A]: C('        int Sum(int a, int b) { return a + b; }\n') }, { [A]: C('        int Sum(int a,\n\t\t\t\tint b)\n        {\n            return a\n                + b;\n        }\n\n\n') }), { row: /^EQUAL  Spixi\/A\.cs/ });
    pass('P comment beside List<List<int>>', mk({ [A]: C('        List<List<int>> l;\n        int y = 2;\n') }, { [A]: C('        List<List<int>> l; // rows of cells\n        /* the count */ int y = 2;\n') }));
    pass('P white space around a touching >>', mk({ [A]: C('        int a = x>>2;\n') }, { [A]: C('        int a = x >> 2;\n') }));
    const AND = (inner) => C('#if ANDROID\n' + inner + '#endif\n');
    pass('P comment in inactive #if ANDROID', mk({ [A]: AND('        void P() { Foo(); }\n') }, { [A]: AND('        // the platform hook runs first\n        void P() { Foo(); /* x */ }\n') }));
    pass('P trailing catch comment in #if ANDROID', mk({ [A]: AND('        void P() { try { Foo(); } catch (Exception) { } }\n') }, { [A]: AND('        void P() { try { Foo(); } catch (Exception) { } // best effort: why\n        }\n') }));
    pass('P doc comment', mk({ [A]: C('        /// <summary>Old.</summary>\n        /** old */\n        void M() { }\n') }, { [A]: C('        /// <summary>New text,\n        /// longer.</summary>\n        /** new */\n        void M() { }\n') }));
    pass('P BOM added', mk({ [A]: X1 }, { [A]: '\uFEFF' + X1 }));
    const R0 = (id) => C('        void ' + id + '() { }\n        string s = $"{' + id + '()}";\n#if ANDROID\n        void P() { ' + id + '(); }\n#endif\n');
    const mapFB = mapFile({ identifiers: { Foo: 'Bar' } });
    pass('P rename with the map', mk({ [A]: R0('Foo') }, { [A]: R0('Bar') }), { extra: ['--rename-map', mapFB], row: /^EQUAL  Spixi\/A\.cs/ });
    const OLD = 'namespace N\n{\n    class Old\n    {\n        public Old() { }\n        int x = 1;\n        int y = 2;\n    }\n}\n';
    const mapFile1 = mapFile({ identifiers: { Old: 'New' }, files: { 'Spixi/Old.cs': 'Spixi/New.cs' } });
    pass('P file rename with the map', mk({ 'Spixi/Old.cs': OLD }, { 'Spixi/Old.cs': null, 'Spixi/New.cs': OLD.replace(/Old/g, 'New') }), { extra: ['--rename-map', mapFile1], row: /^EQUAL  Spixi\/Old\.cs → Spixi\/New\.cs \(\d+ tokens\)$/ });
    const V = 'Spixi/Platforms/MacCatalyst/RocksDbSharp/V.cs';
    const r9 = pass('P non-app files only', mk({ [A]: X1, 'docs/x.md': 'a\n', 'scripts/x.cs': 'class S { int a = 1; }\n', [V]: X1 }, { 'docs/x.md': 'b\n', 'scripts/x.cs': 'class S { int a = 2; }\n', [V]: C('        int x = 2;\n') }), { compared: 0, nc: 3 });
    ok(r9.nc === 'not compared: 3 changed files of other kinds (under Spixi/, C# or build files, look at them by hand: ' + V + ', scripts/x.cs)' && r9.rows.length === 0, 'S1PROOF-B P non-app lines: "not compared: 3 …" names the vendored RocksDbSharp file and scripts/x.cs for a look by hand, not docs/x.md; no row (got ' + JSON.stringify(r9.nc) + ')');
    const r9b = pass('P a csproj change is not compared', mk({ [A]: X1, 'Spixi/Spixi.csproj': '<a/>\n' }, { 'Spixi/Spixi.csproj': '<b/>\n' }), { compared: 0, nc: 1 });
    ok(/ \(under Spixi\/, C# or build files, look at them by hand: Spixi\/Spixi\.csproj\)$/.test(r9b.nc), 'S1PROOF-B P csproj named: a changed Spixi/*.csproj is named for a look by hand (got ' + JSON.stringify(r9b.nc) + ')');
    const r9c = pass('P a lower-case spixi/ path is not compared', mk({ [A]: X1 }, { 'spixi/Evil.cs': 'class Evil { }\n' }), { compared: 0, nc: 1 });
    ok(/ \(under Spixi\/, C# or build files, look at them by hand: spixi\/Evil\.cs\)$/.test(r9c.nc), 'S1PROOF-B P lower-case spixi/ named: spixi/Evil.cs (a case-insensitive checkout compiles it) is named for a look by hand (got ' + JSON.stringify(r9c.nc) + ')');
    const red = pass('P .editorconfig and a .CS outside Spixi are not compared', mk({ [A]: X1, '.editorconfig': 'root = true\n', 'scripts/x.CS': 'class S { }\n' }, { '.editorconfig': 'root = false\n', 'scripts/x.CS': 'class S { int a; }\n' }), { compared: 0, nc: 2 });
    ok(red.nc === 'not compared: 2 changed files of other kinds (under Spixi/, C# or build files, look at them by hand: .editorconfig, scripts/x.CS)', 'S1PROOF-B P .editorconfig named: .editorconfig and scripts/x.CS are named for a look by hand (got ' + JSON.stringify(red.nc) + ')');
    const rbf = pass('P build files are not compared', mk({ [A]: X1, '.gitattributes': '* text\n', '.globalconfig': 'is_global = true\n', 'Directory.Build.props': '<a/>\n', 'global.json': '{}\n', 'local-nuget/X.nupkg': Buffer.from([0x50, 0x4b, 1]) }, { '.gitattributes': '* text eol=lf\n', '.globalconfig': 'is_global = false\n', 'Directory.Build.props': '<b/>\n', 'global.json': '{ }\n', 'local-nuget/X.nupkg': Buffer.from([0x50, 0x4b, 2]) }), { compared: 0, nc: 5 });
    ok(rbf.nc === 'not compared: 5 changed files of other kinds (under Spixi/, C# or build files, look at them by hand: .gitattributes, .globalconfig, Directory.Build.props, global.json, local-nuget/X.nupkg)', 'S1PROOF-B P build files named: a changed .gitattributes, .globalconfig, Directory.Build.props, global.json and local-nuget/X.nupkg are named for a look by hand (got ' + JSON.stringify(rbf.nc) + ')');
    pass('P --js comment-only', mk({ 'src/a.js': '// c\nvar a = 1;\nvar b = 2;\n' }, { 'src/a.js': '// keeps the badge in step\n// a second line\nvar a = 1; /* x */\n/* y\n */ var b = 2;\n' }), { extra: ['--js'], row: /^EQUAL  src\/a\.js \(tokens equal \(module, script\)\)$/ });
    pass('P --js header comment above the first statement', mk({ 'src/a.js': 'var a = 1;\nvar b = 2;\n' }, { 'src/a.js': '// what this page script does\n/* and why */\nvar a = 1;\nvar b = 2;\n' }), { extra: ['--js'], row: /^EQUAL  src\/a\.js \(tokens equal \(module, script\)\)$/ });
    pass('P --js comment-only, a script', mk({ 'src/a.js': 'with (o) { a = 1; }\n' }, { 'src/a.js': 'with (o) { a = 1; } // the old page\n' }), { extra: ['--js'], row: /^EQUAL  src\/a\.js \(tokens equal \(script\)\)$/ });
    pass('P ?. split by a space (the parser joins it)', mk({ [A]: C('        var r = a?.b;\n        var q = a?[0];\n') }, { [A]: C('        var r = a? .b;\n        var q = a ? [0];\n') }));
    pass('P src without --js is not compared', mk({ 'src/a.js': 'var a = 1;\n' }, { 'src/a.js': 'var a = 2;\n' }), { compared: 0, nc: 1 });

    /* ── B: a difference, exit 1 ── */
    const b1 = brk('B "// x" string', mk({ [A]: C('        string s = "// x"; int k = 1;\n') }, { [A]: C('        string s = "// y"; int k = 1;\n') }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:5 "\\"\/\/ x\\"" \(StringLiteralToken\) · head Spixi\/A\.cs:5 "\\"\/\/ y\\"" \(StringLiteralToken\)$/);
    brk('B #if condition', mk({ [A]: AND('        void P() { }\n') }, { [A]: C('#if IOS\n        void P() { }\n#endif\n') }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:5 "ANDROID" \(IdentifierToken\) · head Spixi\/A\.cs:5 "IOS" \(IdentifierToken\)$/);
    brk('B code into a comment', mk({ [A]: C('        void M()\n        {\n            Foo();\n            Bar();\n        }\n') }, { [A]: C('        void M()\n        {\n            /* Foo(); */\n            Bar();\n        }\n') }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:7 "Foo" \(IdentifierToken\) · head Spixi\/A\.cs:8 "Bar" \(IdentifierToken\)$/);
    brk('B $"{x:/*}" shape', mk({ [A]: C('        string s = $"{x:/*}"; int a = 1; /* */\n') }, { [A]: C('        string s = $"{x:/*}"; int a = 2; /* */\n') }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:5 "1" \(NumericLiteralToken\) · head Spixi\/A\.cs:5 "2" \(NumericLiteralToken\)$/);
    brk('B format character in an identifier', mk({ [A]: C('        int ab = 0;\n') }, { [A]: C('        int a\u200Db = 0;\n') }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:5 "ab" \(IdentifierToken\) · head Spixi\/A\.cs:5 "a\\u200Db" \(IdentifierToken\)$/);
    brk('B rename without the map', mk({ [A]: R0('Foo') }, { [A]: R0('Bar') }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:5 "Foo" \(IdentifierToken\) · head Spixi\/A\.cs:5 "Bar"/);
    const R2 = (a, b) => C('        void ' + a + '() { }\n        void ' + b + '() { }\n');
    brk('B rename the map does not list', mk({ [A]: R2('Foo', 'Baz') }, { [A]: R2('Bar', 'Qux') }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:6 "Baz" \(IdentifierToken\) · head Spixi\/A\.cs:6 "Qux"/, ['--rename-map', mapFB]);
    brk('B new file', mk({ [A]: X1 }, { 'Spixi/N.cs': X1 }), /^NEW    Spixi\/N\.cs \(a new file\)$/);
    brk('B deleted file', mk({ [A]: X1, 'Spixi/D.cs': C('        int d = 4;\n') }, { 'Spixi/D.cs': null }), /^GONE   Spixi\/D\.cs \(a deleted file\)$/);
    brk('B file rename outside the map', mk({ 'Spixi/Old.cs': OLD }, { 'Spixi/Old.cs': null, 'Spixi/Moved.cs': OLD }), /^RENAME Spixi\/Old\.cs → Spixi\/Moved\.cs \(renamed from Spixi\/Old\.cs outside the map\)$/);
    brk('B file rename, the map names identifiers only', mk({ 'Spixi/Old.cs': OLD }, { 'Spixi/Old.cs': null, 'Spixi/Moved.cs': OLD }), /^RENAME Spixi\/Old\.cs → Spixi\/Moved\.cs/, ['--rename-map', mapFB]);
    brk('B code in inactive #if ANDROID', mk({ [A]: AND('        void P() { Foo(1); }\n') }, { [A]: AND('        void P() { Foo(2); }\n') }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:6 "1" \(NumericLiteralToken\) · head Spixi\/A\.cs:6 "2"/);
    const ELSE = (cond, v) => C('#if ' + cond + '\n        void P() { }\n#else\n        void Q() { Foo(' + v + '); }\n#endif\n');
    brk('B code in an active #else', mk({ [A]: ELSE('ANDROID', 1) }, { [A]: ELSE('ANDROID', 2) }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:8 "1" .* head Spixi\/A\.cs:8 "2"/);
    brk('B code in an inactive #else', mk({ [A]: ELSE('!IOS', 1) }, { [A]: ELSE('!IOS', 2) }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:8 "1" .* head Spixi\/A\.cs:8 "2"/);
    brk('B >> split into > >', mk({ [A]: C('        int a = x >> 2;\n') }, { [A]: C('        int a = x > > 2;\n') }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:5 ">" \(GreaterThanToken\+glued\) · head Spixi\/A\.cs:5 ">" \(GreaterThanToken\)$/);
    brk('B .. split into . .', mk({ [A]: C('        var r = i..j;\n') }, { [A]: C('        var r = i. .j;\n') }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:5 "\." \(DotToken\+glued\) · head Spixi\/A\.cs:5 "\." \(DotToken\)$/);
    brk('B >>= split into > >=', mk({ [A]: C('        void M() { x >>= 2; }\n') }, { [A]: C('        void M() { x > >= 2; }\n') }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:5 ">" \(GreaterThanToken\+glued\) · head Spixi\/A\.cs:5 ">" \(GreaterThanToken\)$/);
    const HOLE3 = (cond, call) => C('#if ' + cond + '\n        string s = @"\n#else\n        /*\n#endif\n        "; ' + call + '(); /*\n#endif\n        */\n#endif\n');
    const MARK = '<' + 'auto-generated/>';
    brk('B a header comment becomes the generated-code marker', mk({ [A]: '// header\n' + X1 }, { [A]: '// ' + MARK + '\n' + X1 }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:2 "namespace" \(NamespaceKeyword\) · head Spixi\/A\.cs:1 "\/\/ <auto-generated\/>" \(AutoGeneratedComment\)$/);
    brk('B a mapped rename to a generated-code name', mk({ [A]: X1 }, { [A]: null, 'Spixi/A.g.cs': X1 }), /^RENAME Spixi\/A\.cs → Spixi\/A\.g\.cs \(the new name marks the file as generated code for the compiler\)$/, ['--rename-map', mapFile({ files: { [A]: 'Spixi/A.g.cs' } })]);
    brk('B a mapped rename from a generated-code name', mk({ 'Spixi/A.Designer.cs': X1 }, { 'Spixi/A.Designer.cs': null, [A]: X1 }), /^RENAME Spixi\/A\.Designer\.cs → Spixi\/A\.cs \(the new name no longer marks the file as generated code for the compiler\)$/, ['--rename-map', mapFile({ files: { 'Spixi/A.Designer.cs': A } })]);
    const CAP = (second) => C('        static int Total = 1;\n        void M()\n        {\n            int ' + second + ' = 2;\n            Write(Total + ' + second + ');\n        }\n');
    const mapHC = mapFile({ identifiers: { Helper: 'Config' } });
    brk('B capture in the changed file', mk({ [A]: CAP('Amount') }, { [A]: CAP('Total') }), /^CAPTURE Spixi\/A\.cs \(the map's target Total already names something here at line 5\)$/, ['--rename-map', mapFile({ identifiers: { Amount: 'Total' } })]);
    const PC = (name) => 'partial class P\n{\n    void ' + name + '() { }\n    void M() { ' + name + '(); }\n}\n';
    brk('B capture in an unchanged partial class file', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/P.Settings.cs': 'partial class P\n{\n    int Config = 1;\n}\n' }, { 'Spixi/P.cs': PC('Config') }), /^CAPTURE Spixi\/P\.Settings\.cs \(the map's target Config already names something here at line 3\)$/, ['--rename-map', mapHC]);
    brk('B capture by a using in another file', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/U.cs': 'using Config = N.Other;\nclass U { }\n' }, { 'Spixi/P.cs': PC('Config') }), /^CAPTURE Spixi\/U\.cs \(the map's target Config already names something here at line 1\)$/, ['--rename-map', mapHC]);
    brk('B capture only in a symbol view', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/U.cs': C('#if ANDROID\n        string s = @"\n#else\n        /*\n#endif\n        "; Config(); /*\n#endif\n        */\n#endif\n') }, { 'Spixi/P.cs': PC('Config') }), /^CAPTURE Spixi\/U\.cs \(the map's target Config already names something here at line 10\)$/, ['--rename-map', mapHC]);
    brk('B capture through an escaped base identifier', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/U.cs': 'class U { int Conf\\u0069g; }\n' }, { 'Spixi/P.cs': PC('Config') }), /^CAPTURE Spixi\/U\.cs \(the map's target Config already names something here at line 1\)$/, ['--rename-map', mapHC]);
    brk('B capture through a Cf-spelled base identifier', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/U.cs': 'class U { int Con\u200Bfig; }\n' }, { 'Spixi/P.cs': PC('Config') }), /^CAPTURE Spixi\/U\.cs \(the map's target Config already names something here at line 1\)$/, ['--rename-map', mapHC]);
    brk('B capture by a XAML x:Name', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Pages/P.xaml': '<ContentPage>\n  <Label x:Name="Config" />\n</ContentPage>\n' }, { 'Spixi/P.cs': PC('Config') }), /^CAPTURE Spixi\/Pages\/P\.xaml \(the map's target Config already stands here at line 2\)$/, ['--rename-map', mapHC]);
    pass('P escaped, Cf and @ base identifiers renamed by the map', mk({ [A]: C('        void F\\u006fo() { }\n        void M() { @Foo(); Fo\u200Bo(); }\n') }, { [A]: C('        void Bar() { }\n        void M() { @Bar(); Bar(); }\n') }), { extra: ['--rename-map', mapFB], row: /^EQUAL  Spixi\/A\.cs/ });
    brk('B the map does not reach string text', mk({ [A]: C('        string s = $"Foo{x}";\n') }, { [A]: C('        string s = $"Bar{x}";\n') }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:5 "Foo" \(InterpolatedStringTextToken\) · head Spixi\/A\.cs:5 "Bar"/, ['--rename-map', mapFB]);
    brk('B the map does not reach a #region message', mk({ [A]: '#region Foo\n' + X1 + '#endregion\n' }, { [A]: '#region Bar\n' + X1 + '#endregion\n' }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:1 "Foo" \(PreprocessingMessageTrivia\) · head Spixi\/A\.cs:1 "Bar"/, ['--rename-map', mapFB]);
    const FIX = (call) => C('#if A\n        string s = @"\n#else\n        /*\n#endif\n        ";\n#if B\n        void P() { ' + call + '(); }\n#endif\n        // */\n#endif\n');
    brk('B a symbol seen only in one view (fixed point)', mk({ [A]: FIX('Good') }, { [A]: FIX('Evil') }), /^DIFF   Spixi\/A\.cs \[symbols: A B\] · base Spixi\/A\.cs:12 "Good" \(IdentifierToken\) · head Spixi\/A\.cs:12 "Evil" \(IdentifierToken\)$/);
    const ELIF = (call) => C('#if false\n#elif ANDROID\n        string s = @"\n#else\n        /*\n#endif\n        "; ' + call + '(); /*\n#endif\n        */\n#endif\n');
    brk('B a symbol named only in #elif', mk({ [A]: ELIF('Good') }, { [A]: ELIF('Evil') }), /^DIFF   Spixi\/A\.cs \[symbols: ANDROID\] · base Spixi\/A\.cs:11 "Good" \(IdentifierToken\) · head Spixi\/A\.cs:11 "Evil" \(IdentifierToken\)$/);
    brk('B C# code appended at the end', mk({ [A]: X1 }, { [A]: X1 + 'class Z { }\n' }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs: end of file · head Spixi\/A\.cs:8 "class" \(ClassKeyword\)$/);
    brk('B a git -M rename to a non-app path', mk({ 'Spixi/X.cs': OLD }, { 'Spixi/X.cs': null, 'docs/X.txt': OLD }), /^GONE   Spixi\/X\.cs \(a deleted file\)$/);
    brk('B a mapped rename to another kind of file', mk({ 'Spixi/X.cs': OLD }, { 'Spixi/X.cs': null, 'docs/X.txt': OLD }), /^RENAME Spixi\/X\.cs → docs\/X\.txt \(the map renames it to another kind of file\)$/, ['--rename-map', mapFile({ files: { 'Spixi/X.cs': 'docs/X.txt' } })]);
    const PATHCF = 'Spixi/a‮b.cs';
    const rcf = brk('B a format character in a path', mk({ [PATHCF]: X1 }, { [PATHCF]: C('        int x = 2;\n') }), /^DIFF   Spixi\/a\\u202Eb\.cs \[no symbols, every branch\] · base Spixi\/a\\u202Eb\.cs:5 "1" \(NumericLiteralToken\)/);
    ok(!/‮/.test(rcf.out), 'S1PROOF-B B a path never printed raw: the U+202E of the path is escaped (got ' + JSON.stringify(rcf.rows) + ')');
    /* git's environment: a GIT_DIR of the caller must not point the check at another repository */
    const loud = mk({ [A]: X1 }, { [A]: C('        int x = 9;\n') });
    const quiet = mk({ [A]: X1 }, { [A]: C('        int x = 1; // c\n') });
    const g1 = runOn(quiet, [], { GIT_DIR: pjoin(loud, '.git'), GIT_WORK_TREE: loud });
    ok(g1.code === 0 && g1.result === 'RESULT EQUAL (1 file compared)' && versions(g1), 'S1PROOF-B P GIT_DIR of another repository: --repo <comment-only repo> with GIT_DIR / GIT_WORK_TREE of a repo with a code change → still exit 0 (got ' + brief(g1) + ')');
    const g2 = runOn(loud, [], { GIT_DIR: pjoin(quiet, '.git'), GIT_WORK_TREE: quiet });
    ok(g2.code === 1 && g2.bad.length === 1 && /^DIFF   Spixi\/A\.cs .* "1" .* "9"/.test(g2.bad[0]), 'S1PROOF-B B GIT_DIR of another repository: --repo <code-change repo> with GIT_DIR of a comment-only repo → still exit 1 (got ' + brief(g2) + ')');
    /* diff.relative in the repository's config, --repo a subfolder: the app file is still compared */
    const rel = mk({ [A]: X1, 'docs/x.md': 'a\n' }, { [A]: C('        int x = 2;\n') });
    gitIn(rel, null, 'config', 'diff.relative', 'true');
    const g3 = cli(['--repo', pjoin(rel, 'docs'), '--base', 'HEAD^', '--head', 'HEAD']);
    ok(g3.code === 1 && g3.bad.length === 1 && /^DIFF   Spixi\/A\.cs /.test(g3.bad[0]), 'S1PROOF-B B diff.relative and --repo <repo>/docs: Spixi/A.cs is still compared (exit 1, its DIFF row) (got ' + brief(g3) + ')');
    const rel2 = mk({ [A]: X1, 'Spixi/sub/x.md': 'a\n' }, { [A]: C('        int x = 2;\n') });
    gitIn(rel2, null, 'config', 'diff.relative', 'true');
    const g4 = cli(['--repo', pjoin(rel2, 'Spixi', 'sub'), '--base', 'HEAD^', '--head', 'HEAD']);
    ok(g4.code === 1 && g4.bad.length === 1 && /^DIFF   Spixi\/A\.cs /.test(g4.bad[0]), 'S1PROOF-B B diff.relative and --repo <repo>/Spixi/sub: the paths stay repository paths (exit 1, the DIFF row of Spixi/A.cs) (got ' + brief(g4) + ')');
    brk('B a mapped rename to X.generated.cs', mk({ [A]: X1 }, { [A]: null, 'Spixi/A.generated.cs': X1 }), /^RENAME Spixi\/A\.cs → Spixi\/A\.generated\.cs \(the new name marks/, ['--rename-map', mapFile({ files: { [A]: 'Spixi/A.generated.cs' } })]);
    brk('B a mapped rename to X.g.i.cs', mk({ [A]: X1 }, { [A]: null, 'Spixi/A.g.i.cs': X1 }), /^RENAME Spixi\/A\.cs → Spixi\/A\.g\.i\.cs \(the new name marks/, ['--rename-map', mapFile({ files: { [A]: 'Spixi/A.g.i.cs' } })]);
    brk('B a mapped rename to TemporaryGeneratedFile_X.cs', mk({ [A]: X1 }, { [A]: null, 'Spixi/TemporaryGeneratedFile_A.cs': X1 }), /^RENAME Spixi\/A\.cs → Spixi\/TemporaryGeneratedFile_A\.cs \(the new name marks/, ['--rename-map', mapFile({ files: { [A]: 'Spixi/TemporaryGeneratedFile_A.cs' } })]);
    brk('B a mapped rename from a text file into Spixi/', mk({ [A]: X1, 'docs/Evil.txt': OLD }, { 'docs/Evil.txt': null, 'Spixi/Evil.cs': OLD }), /^RENAME docs\/Evil\.txt → Spixi\/Evil\.cs \(the map renames it to another kind of file\)$/, ['--rename-map', mapFile({ files: { 'docs/Evil.txt': 'Spixi/Evil.cs' } })]);
    brk('B a mapped rename while git -M pairs another deleted file', mk({ [A]: X1, 'Spixi/C.cs': X1 + '// c\n' }, { [A]: null, 'Spixi/C.cs': null, 'Spixi/B.cs': X1 + '// c\n' }), /^GONE   Spixi\/C\.cs \(a deleted file\)$/, ['--rename-map', mapFile({ files: { [A]: 'Spixi/B.cs' } })]);
    const PATHAST = 'Spixi/a\u{E0001}b.cs';
    const rast = brk('B an astral format character in a path', mk({ [PATHAST]: X1 }, { [PATHAST]: C('        int x = 2;\n') }), /^DIFF   Spixi\/a\\u\{E0001\}b\.cs \[no symbols, every branch\] · base Spixi\/a\\u\{E0001\}b\.cs:5 "1"/);
    ok(!/[\u{E0001}󠀁]/u.test(rast.out), 'S1PROOF-B B an astral path never printed raw: neither U+E0001 nor a lone surrogate half is printed (got ' + JSON.stringify(rast.rows) + ')');
    /* object ids: a tag named like the head blob's short id, pointing at the base blob, must not change the verdict */
    const shadow = mk({ [A]: X1 }, { [A]: C('        int x = 2;\n') });
    const baseBlob = gitIn(shadow, null, 'rev-parse', 'HEAD^:' + A);
    for (const len of [7, 8, 9, 10, 11, 12]) gitIn(shadow, null, 'tag', gitIn(shadow, null, 'rev-parse', 'HEAD:' + A).slice(0, len), baseBlob);
    gitIn(shadow, null, 'tag', gitIn(shadow, null, 'rev-parse', '--short', 'HEAD:' + A) + '', baseBlob, '-f');
    brk('B a tag named like the head blob short id', shadow, /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:5 "1" \(NumericLiteralToken\) · head Spixi\/A\.cs:5 "2"/);
    /* core.worktree pointing at another repository: the verdict is about --repo */
    const wt = mk({ [A]: X1 }, { [A]: C('        int x = 2;\n') });
    const wtQuiet = mk({ [A]: X1 }, { [A]: C('        int x = 1; // c\n') });
    gitIn(wt, null, 'config', 'core.worktree', wtQuiet);
    brk('B core.worktree set to another repository', wt, /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:5 "1" .* "2"/);
    brk('B a string past #else only with three symbols', mk({ [A]: HOLE3('A && B && C', 'Good') }, { [A]: HOLE3('A && B && C', 'Evil') }), /^DIFF   Spixi\/A\.cs \[symbols: A B C\] · base Spixi\/A\.cs:10 "Good" \(IdentifierToken\) · head Spixi\/A\.cs:10 "Evil" \(IdentifierToken\)$/);
    /* the binding checks of a rename: LEFTOVER (an old name left in the head outside the compared files) and the
     * wider CAPTURE (every .cs of the tree, XAML in any encoding, Android resources, the …Attribute form) */
    const mapMF = mapFile({ identifiers: { MacfixaFlags: 'MacFlags' } });
    const FL = (n) => 'static class ' + n + ' { public static void Go() { } }\n';
    brkN('B leftover in a platform folder file', mk({ 'Spixi/Flags.cs': FL('MacfixaFlags'), 'Spixi/Platforms/MacCatalyst/X.cs': 'class X { void M() { MacfixaFlags.Go(); } }\n' }, { 'Spixi/Flags.cs': FL('MacFlags') }),
      [/^LEFTOVER Spixi\/Platforms\/MacCatalyst\/X\.cs \(the map's old name MacfixaFlags still names something here at line 1\)$/], ['--rename-map', mapMF]);
    brkN('B leftover inside #if ANDROID of an unchanged file', mk({ 'Spixi/Flags.cs': FL('MacfixaFlags'), 'Spixi/U.cs': 'class U\n{\n#if ANDROID\n    void P() { MacfixaFlags.Go(); }\n#endif\n}\n' }, { 'Spixi/Flags.cs': FL('MacFlags') }),
      [/^LEFTOVER Spixi\/U\.cs \(the map's old name MacfixaFlags still names something here at line 4\)$/], ['--rename-map', mapMF]);
    brkN('B leftover by an overload and its caller', mk({ 'Spixi/P.cs': 'partial class P { void Foo(int a) { } }\n', 'Spixi/P2.cs': 'partial class P { void Foo(long a) { } }\n', 'Spixi/Q.cs': 'class Q { void M(P p) { p.Foo(1); } }\n' }, { 'Spixi/P.cs': 'partial class P { void Bar(int a) { } }\n' }),
      [/^LEFTOVER Spixi\/P2\.cs \(the map's old name Foo still names something here at line 1\)$/, /^LEFTOVER Spixi\/Q\.cs \(the map's old name Foo still names something here at line 1\)$/], ['--rename-map', mapFB]);
    brkN('B capture by the Attribute form', mk({ [A]: C('        [Foo] void M() { }\n'), 'Spixi/BarAttribute.cs': 'class BarAttribute : System.Attribute { }\n' }, { [A]: C('        [Bar] void M() { }\n') }),
      [/^CAPTURE Spixi\/BarAttribute\.cs \(the map's target Bar already names something here at line 1\)$/], ['--rename-map', mapFB]);
    brkN('B capture in Spixi-PushService', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi-PushService/T.cs': 'class T\n{\n    int Config;\n}\n' }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi-PushService\/T\.cs \(the map's target Config already names something here at line 3\)$/], ['--rename-map', mapHC]);
    brkN('B capture in the vendored RocksDbSharp', mk({ 'Spixi/P.cs': PC('Helper'), [V]: 'class V { int Config; }\n' }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/Platforms\/MacCatalyst\/RocksDbSharp\/V\.cs \(the map's target Config already names something here at line 1\)$/], ['--rename-map', mapHC]);
    brkN('B a symlinked .cs in both trees', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/L.cs': { symlink: 'P.cs' } }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/L\.cs \(a symbolic link: the base file it points to cannot be read here\)$/, /^LEFTOVER Spixi\/L\.cs \(a symbolic link: the head file it points to cannot be read here\)$/], ['--rename-map', mapHC]);
    const XU16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('<ContentPage>\n  <Label x:Name="Config" />\n</ContentPage>\n', 'utf16le')]);
    brkN('B capture in a UTF-16 XAML', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Pages/U.xaml': XU16 }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/Pages\/U\.xaml \(the map's target Config already stands here at line 2\)$/], ['--rename-map', mapHC]);
    const U16BE = Buffer.concat([Buffer.from([0xfe, 0xff]), Buffer.from('<ContentPage>\n  <Label x:Name="Config" />\n</ContentPage>\n', 'utf16le').swap16()]);
    brkN('B capture in a UTF-16 BE XAML', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Pages/B.xaml': U16BE }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/Pages\/B\.xaml \(the map's target Config already stands here at line 2\)$/], ['--rename-map', mapHC]);
    brkN('B a symlinked .xaml in both trees', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Pages/L.xaml': { symlink: 'X.xaml' } }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/Pages\/L\.xaml \(a symbolic link: the base file it points to cannot be read here\)$/, /^LEFTOVER Spixi\/Pages\/L\.xaml \(a symbolic link: the head file it points to cannot be read here\)$/], ['--rename-map', mapHC]);
    brkN('B a symlinked Android values file in both trees', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Platforms/Android/Resources/values/l.xml': { symlink: 'x.xml' } }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/Platforms\/Android\/Resources\/values\/l\.xml \(a symbolic link: the base file it points to cannot be read here\)$/, /^LEFTOVER Spixi\/Platforms\/Android\/Resources\/values\/l\.xml \(a symbolic link: the head file it points to cannot be read here\)$/], ['--rename-map', mapHC]);
    brkN('B leftover in a .cs under the Android resource folder', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Platforms/Android/Resources/R.cs': 'class R { void M() { Helper(); } }\n' }, { 'Spixi/P.cs': PC('Config') }),
      [/^LEFTOVER Spixi\/Platforms\/Android\/Resources\/R\.cs \(the map's old name Helper still names something here at line 1\)$/], ['--rename-map', mapHC]);
    brkN('B capture in a .xaml under the Android resource folder', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Platforms/Android/Resources/R.xaml': '<Label x:Name="Config" />\n' }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/Platforms\/Android\/Resources\/R\.xaml \(the map's target Config already stands here at line 1\)$/], ['--rename-map', mapHC]);
    brkN('B capture on line 1 of a XAML', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Pages/One.xaml': '<Label x:Name="Config" />\n' }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/Pages\/One\.xaml \(the map's target Config already stands here at line 1\)$/], ['--rename-map', mapHC]);
    brkN('B capture through upper-case hex references', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Pages/H.xaml': '<a>\n  <Label x:Name="Co&#X6E;f&#x69;g" />\n</a>\n' }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/Pages\/H\.xaml \(the map's target Config already stands here at line 2\)$/], ['--rename-map', mapHC]);
    brkN('B capture in a .CS file', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/U.CS': 'class U { int Config; }\n' }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/U\.CS \(the map's target Config already names something here at line 1\)$/], ['--rename-map', mapHC]);
    brkN('B capture by a nine-patch resource stem', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Platforms/Android/Resources/drawable/Config.9.png': Buffer.from([0x89, 0x50]) }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/Platforms\/Android\/Resources\/drawable\/Config\.9\.png \(the map's target Config is the name of this Android resource\)$/], ['--rename-map', mapHC]);
    brkN('B capture by the stripped Attribute form in C#', mk({ [A]: C('        void Foo() { }\n'), 'Spixi/Bar.cs': 'class Bar { }\n' }, { [A]: C('        void BarAttribute() { }\n') }),
      [/^CAPTURE Spixi\/Bar\.cs \(the map's target BarAttribute already names something here at line 1\)$/], ['--rename-map', mapFile({ identifiers: { Foo: 'BarAttribute' } })]);
    const PRES = (cls) => C('        class ' + cls + ' : System.Attribute { }\n        [Preserve] void M() { }\n');
    brkN('B leftover of an Attribute short form in the compared file', mk({ [A]: PRES('PreserveAttribute') }, { [A]: PRES('KeepAttribute') }),
      [/^LEFTOVER Spixi\/A\.cs \(the map's old name PreserveAttribute still names something here at line 6\)$/], ['--rename-map', mapFile({ identifiers: { PreserveAttribute: 'KeepAttribute' } })]);
    /* a XAML path that holds a line-break character (U+2028, LF): still a XAML file of the scan */
    const mapON = mapFile({ identifiers: { OldName: 'NewName' } });
    const nl = pjoin(tmp, 'nlpath'); mkdirSync(nl); gitIn(nl, null, 'init', '-q', '-b', 'main', '--template='); write(nl, { 'Spixi/P.cs': PC('OldName') }); gitIn(nl, null, 'add', '-A');
    const blobN = gitIn(nl, '<ContentPage>\n  <Label x:Name="OldName" />\n</ContentPage>\n', 'hash-object', '-w', '--stdin');
    const uiN = spawnSync('git', ['-C', nl, 'update-index', '-z', '--index-info'], { input: Buffer.from('100644 ' + blobN + '\tSpixi/a b/Page.xaml\0' + '100644 ' + blobN + '\tSpixi/a\nb/Page.xaml\0', 'utf8') });
    gitIn(nl, null, 'commit', '-q', '-m', 'base'); write(nl, { 'Spixi/P.cs': PC('NewName') }); gitIn(nl, null, 'add', 'Spixi/P.cs'); gitIn(nl, null, 'commit', '-q', '-m', 'head');
    const rnl = uiN.status === 0 ? runOn(nl, ['--rename-map', mapON]) : { code: -1, bad: [], rows: [], full: 'update-index failed', roslyn: null, acorn: null, result: '' };
    ok(rnl.code === 1 && versions(rnl) && rnl.bad.length === 2 && rnl.bad[0] === 'LEFTOVER Spixi/a\\u000Ab/Page.xaml (the map\'s old name OldName still stands here at line 2)' && rnl.bad[1] === 'LEFTOVER Spixi/a\\u2028b/Page.xaml (the map\'s old name OldName still stands here at line 2)',
      'S1PROOF-B B XAML paths with a line break: Spixi/a<LF>b/Page.xaml and Spixi/a<U+2028>b/Page.xaml are scanned (two LEFTOVER rows, the paths escaped) (got ' + brief(rnl) + ')');
    /* a symbolic link of a FOLDER above a channel */
    brkN('B a symlinked Android resource folder', mk({ 'Spixi/P.cs': PC('OldName'), 'res/drawable/NewName.png': Buffer.from([0x89, 0x50]), 'Spixi/Platforms/Android/Resources': { symlink: '../../../res' } }, { 'Spixi/P.cs': PC('NewName') }),
      [/^CAPTURE Spixi\/Platforms\/Android\/Resources \(a symbolic link: the base file it points to cannot be read here\)$/, /^LEFTOVER Spixi\/Platforms\/Android\/Resources \(a symbolic link: the head file it points to cannot be read here\)$/], ['--rename-map', mapON]);
    brkN('B a symlinked Spixi/Views folder', mk({ 'Spixi/P.cs': PC('OldName'), 'shared/Page.xaml': '<Label x:Name="NewName" />\n', 'Spixi/Views': { symlink: '../shared' } }, { 'Spixi/P.cs': PC('NewName') }),
      [/^CAPTURE Spixi\/Views \(a symbolic link: the base file it points to cannot be read here\)$/, /^LEFTOVER Spixi\/Views \(a symbolic link: the head file it points to cannot be read here\)$/], ['--rename-map', mapON]);
    /* a directive in an inactive region: a renamed condition symbol that switches it is a difference */
    const INAC = (n) => 'class ' + n + ' {}\n#if ' + n + '\n#nullable disable\n#pragma warning disable CS8618\n#line 500\n#endif\nclass C { string s; }\n';
    brk('B a renamed symbol switches inactive directives', mk({ [A]: INAC('Foo') }, { [A]: INAC('Bar') }), /^DIFF   Spixi\/A\.cs \[symbols: (Bar|Foo)\] · base Spixi\/A\.cs:3 "#" \(HashToken(\+inactive)?\) · head Spixi\/A\.cs:3 "#" \(HashToken(\+inactive)?\)$/, ['--rename-map', mapFB]);
    const INA2 = (note) => C('#if ANDROID\n#pragma warning disable CS1591\n        // ' + note + '\n        void P() { }\n#endif\n');
    pass('P a comment edit beside a directive in an inactive branch', mk({ [A]: INA2('one') }, { [A]: INA2('two') }), { row: /^EQUAL  Spixi\/A\.cs/ });
    brkN('B capture by the Attribute form in XAML', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Pages/A.xaml': '<ContentPage>\n  <local:ConfigAttribute />\n</ContentPage>\n' }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/Pages\/A\.xaml \(the map's target Config already stands here at line 2\)$/], ['--rename-map', mapHC]);
    brkN('B capture through XML character references', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Pages/E.xaml': '<ContentPage>\n  <Label x:Name="Con&#102;i&#x67;" />\n</ContentPage>\n' }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/Pages\/E\.xaml \(the map's target Config already stands here at line 2\)$/], ['--rename-map', mapHC]);
    brkN('B capture at column 0 of line 3 in App.xaml', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/App.xaml': '<Application>\n  <x/>\nConfig\n</Application>\n' }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/App\.xaml \(the map's target Config already stands here at line 3\)$/], ['--rename-map', mapHC]);
    const RES = 'Spixi/Platforms/Android/Resources/';
    brkN('B capture by an Android resource file name', mk({ 'Spixi/P.cs': PC('Helper'), [RES + 'drawable/Config.png']: Buffer.from([0x89, 0x50, 0x4e, 0x47]) }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/Platforms\/Android\/Resources\/drawable\/Config\.png \(the map's target Config is the name of this Android resource\)$/], ['--rename-map', mapHC]);
    brkN('B leftover by an Android resource file name', mk({ 'Spixi/P.cs': PC('Helper'), [RES + 'drawable/Helper.png']: Buffer.from([0x89, 0x50, 0x4e, 0x47]) }, { 'Spixi/P.cs': PC('Config') }),
      [/^LEFTOVER Spixi\/Platforms\/Android\/Resources\/drawable\/Helper\.png \(the map's old name Helper is the name of this Android resource\)$/], ['--rename-map', mapHC]);
    brkN('B capture by a name in an Android values file', mk({ 'Spixi/P.cs': PC('Helper'), [RES + 'values/strings.xml']: '<resources>\n  <string name="Config">x</string>\n</resources>\n' }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/Platforms\/Android\/Resources\/values\/strings\.xml \(the map's target Config already stands here at line 2\)$/], ['--rename-map', mapHC]);
    const FIXC = C('#if A\n        string s = @"\n#else\n        /*\n#endif\n        ";\n#if B\n        void P() { Config(); }\n#endif\n        // */\n#endif\n');
    brkN('B capture only in a view found by the fixed point', mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/U.cs': FIXC }, { 'Spixi/P.cs': PC('Config') }),
      [/^CAPTURE Spixi\/U\.cs \(the map's target Config already names something here at line 12\)$/], ['--rename-map', mapHC]);
    const sub = mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/U.cs': 'class U { int Config; }\n', 'docs/x.md': 'a\n' }, { 'Spixi/P.cs': PC('Config') });
    const rsub = cli(['--repo', pjoin(sub, 'docs'), '--base', 'HEAD^', '--head', 'HEAD', '--rename-map', mapHC]);
    ok(rsub.code === 1 && versions(rsub) && rsub.bad.length === 1 && /^CAPTURE Spixi\/U\.cs \(the map's target Config already names something here at line 1\)$/.test(rsub.bad[0]),
      'S1PROOF-B B capture with --repo a subfolder: --repo <repo>/docs still reads the whole tree (CAPTURE Spixi/U.cs) (got ' + brief(rsub) + ')');
    for (const [dir, part] of [['Spixi/Platforms/Android', 'android'], ['Spixi/Platforms/iOS', 'ios'], ['Spixi/Platforms/MacCatalyst', 'maccatalyst'], ['Spixi/Platforms/Windows', 'windows'], ['Spixi/platforms/MACCatalyst', 'maccatalyst']]) {
      brk('B a mapped move into ' + dir, mk({ [A]: X1 }, { [A]: null, [dir + '/A.cs']: X1 }), new RegExp('^RENAME Spixi/A\\.cs → ' + dir.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&') + '/A\\.cs \\(the move changes the platform folders \\(none → ' + part + '\\), so other targets compile it\\)$'), ['--rename-map', mapFile({ files: { [A]: dir + '/A.cs' } })]);
    }
    for (const dir of ['Spixi/obj', 'Spixi/.hidden', 'Spixi/BIN']) {
      brk('B a mapped move into ' + dir, mk({ [A]: X1 }, { [A]: null, [dir + '/A.cs']: X1 }), new RegExp('^RENAME Spixi/A\\.cs → ' + dir.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&') + '/A\\.cs \\(the move goes into a folder the build skips \\(bin, obj or a dot folder\\)\\)$'), ['--rename-map', mapFile({ files: { [A]: dir + '/A.cs' } })]);
    }
    brk('B a mapped move out of Spixi/obj', mk({ 'Spixi/obj/A.cs': X1 }, { 'Spixi/obj/A.cs': null, [A]: X1 }), /^RENAME Spixi\/obj\/A\.cs → Spixi\/A\.cs \(the move goes out of a folder the build skips \(bin, obj or a dot folder\)\)$/, ['--rename-map', mapFile({ files: { 'Spixi/obj/A.cs': A } })]);
    ok(te.platformParts('Spixi/Platforms/MacCatalyst/X.cs') === 'maccatalyst' && te.platformParts('Spixi/platforms/IOS/Android/X.cs') === 'android,ios' && te.platformParts('Spixi/Windows.cs') === '' && te.platformParts('Spixi/Tizen/a/X.cs') === 'tizen' && te.platformParts('Spixi/X.cs') === '',
      'S1PROOF-B unit platformParts: folder parts only, any case, sorted, the file name not counted (got ' + JSON.stringify([te.platformParts('Spixi/platforms/IOS/Android/X.cs'), te.platformParts('Spixi/Windows.cs')]) + ')');
    ok(te.skippedFolder('Spixi/obj/X.cs') && te.skippedFolder('Spixi/Bin/X.cs') && te.skippedFolder('Spixi/.vs/X.cs') && te.skippedFolder('Spixi/A/.y/B.cs') && !te.skippedFolder('Spixi/Lib/obj/A.cs') && !te.skippedFolder('Spixi/Sub/bin/X.cs') && !te.skippedFolder('Spixi/.X.cs') && !te.skippedFolder('Spixi/objects/X.cs') && !te.skippedFolder('Spixi/X.cs'),
      'S1PROOF-B unit skippedFolder: bin / obj (any case) only as the first folder under the project folder, a dot folder at any depth; not Spixi/Lib/obj/, not a dot file, not objects/');
    brk('B a mapped move from Spixi/bin/a to Spixi/Sub/bin', mk({ 'Spixi/bin/a/X.cs': X1 }, { 'Spixi/bin/a/X.cs': null, 'Spixi/Sub/bin/X.cs': X1 }), /^RENAME Spixi\/bin\/a\/X\.cs → Spixi\/Sub\/bin\/X\.cs \(the move goes out of a folder the build skips \(bin, obj or a dot folder\)\)$/, ['--rename-map', mapFile({ files: { 'Spixi/bin/a/X.cs': 'Spixi/Sub/bin/X.cs' } })]);
    brk('B a mapped move from Spixi/Sub/obj to Spixi/obj', mk({ 'Spixi/Sub/obj/X.cs': X1 }, { 'Spixi/Sub/obj/X.cs': null, 'Spixi/obj/X.cs': X1 }), /^RENAME Spixi\/Sub\/obj\/X\.cs → Spixi\/obj\/X\.cs \(the move goes into a folder the build skips \(bin, obj or a dot folder\)\)$/, ['--rename-map', mapFile({ files: { 'Spixi/Sub/obj/X.cs': 'Spixi/obj/X.cs' } })]);
    pass('P a mapped move into a nested obj folder (it is compiled)', mk({ [A]: X1 }, { [A]: null, 'Spixi/Lib/obj/A.cs': X1 }), { extra: ['--rename-map', mapFile({ files: { [A]: 'Spixi/Lib/obj/A.cs' } })], row: /^EQUAL  Spixi\/A\.cs → Spixi\/Lib\/obj\/A\.cs \(\d+ tokens\)$/ });
    brk('B a mapped move into a platform folder', mk({ [A]: X1 }, { [A]: null, 'Spixi/Platforms/Windows/A.cs': X1 }), /^RENAME Spixi\/A\.cs → Spixi\/Platforms\/Windows\/A\.cs \(the move changes the platform folders \(none → windows\), so other targets compile it\)$/, ['--rename-map', mapFile({ files: { [A]: 'Spixi/Platforms/Windows/A.cs' } })]);
    const HOLE = (cond, call) => C('#if ' + cond + '\n        string s = @"\n#else\n        /*\n#endif\n        "; ' + call + '(); /*\n#endif\n        */\n#endif\n');
    brk('B string past #else only with ANDROID', mk({ [A]: HOLE('ANDROID', 'Good') }, { [A]: HOLE('ANDROID', 'Evil') }), /^DIFF   Spixi\/A\.cs \[symbols: ANDROID\] · base Spixi\/A\.cs:10 "Good" \(IdentifierToken\) · head Spixi\/A\.cs:10 "Evil" \(IdentifierToken\)$/);
    brk('B string past #else only with two symbols', mk({ [A]: HOLE('ANDROID && SPIXI_DEV_COEXIST', 'Good') }, { [A]: HOLE('ANDROID && SPIXI_DEV_COEXIST', 'Evil') }), /^DIFF   Spixi\/A\.cs \[symbols: ANDROID SPIXI_DEV_COEXIST\] · base Spixi\/A\.cs:10 "Good" \(IdentifierToken\) · head Spixi\/A\.cs:10 "Evil" \(IdentifierToken\)$/);
    const SYMS = (k, note) => C('#if ' + Array.from({ length: k }, (_, i) => 'S' + i).join(' || ') + '\n        // ' + note + '\n        void P() { }\n#endif\n' + Array.from({ length: k }, (_, i) => '#if S' + i + '\n        void Q' + i + '() { }\n#endif\n').join(''));
    pass('P comment-only, 5 symbols', mk({ [A]: SYMS(5, 'one') }, { [A]: SYMS(5, 'two') }));
    pass('P comment-only, 10 symbols (the limit)', mk({ [A]: SYMS(10, 'one') }, { [A]: SYMS(10, 'two') }));
    brk('B a string past a directive in an 8-symbol file', mk({ [A]: SYMS(7, 'x') + HOLE('S3 && SPIXI_DEV_COEXIST', 'Good') }, { [A]: SYMS(7, 'x') + HOLE('S3 && SPIXI_DEV_COEXIST', 'Evil') }), /^DIFF   Spixi\/A\.cs \[symbols: S3 SPIXI_DEV_COEXIST\] · base Spixi\/A\.cs:\d+ "Good" \(IdentifierToken\) · head Spixi\/A\.cs:\d+ "Evil"/);
    brk('B a file became a symlink', mk({ [A]: X1, 'Spixi/L.cs': X1 }, { 'Spixi/L.cs': { symlink: 'A.cs' } }), /^MODE   Spixi\/L\.cs \(not a regular file on one side\)$/);
    /* the mode checks of a mapped pair (either side a symlink) and of a changed file (the OLD side a symlink); a symlink
     * of the base is put in the index only (its target text, here the code X1, is no path in the work tree) */
    const mkIdx = (baseFiles, baseLinks, headFiles, headGone) => {
      const repo = pjoin(tmp, 'r' + (++n)); mkdirSync(repo);
      gitIn(repo, null, 'init', '-q', '-b', 'main', '--template=');
      write(repo, baseFiles); for (const rel of Object.keys(baseFiles)) gitIn(repo, null, 'add', '--', rel);
      for (const [rel, target] of Object.entries(baseLinks)) gitIn(repo, null, 'update-index', '--add', '--cacheinfo', '120000,' + gitIn(repo, target, 'hash-object', '-w', '--stdin') + ',' + rel);
      gitIn(repo, null, 'commit', '-q', '-m', 'base');
      for (const rel of headGone) gitIn(repo, null, 'update-index', '--force-remove', '--', rel);
      write(repo, headFiles); for (const rel of Object.keys(headFiles)) gitIn(repo, null, 'add', '--', rel);
      gitIn(repo, null, 'commit', '-q', '-m', 'head');
      return repo;
    };
    brk('B a mapped rename into a symlink', mk({ [A]: X1 }, { [A]: null, 'Spixi/B.cs': { symlink: X1 } }), /^MODE   Spixi\/A\.cs → Spixi\/B\.cs \(not a regular file on one side\)$/, ['--rename-map', mapFile({ files: { [A]: 'Spixi/B.cs' } })]);
    brk('B a mapped rename out of a symlink', mkIdx({ 'Spixi/K.cs': X1 }, { [A]: X1 }, { 'Spixi/B.cs': X1 }, [A]), /^MODE   Spixi\/A\.cs → Spixi\/B\.cs \(not a regular file on one side\)$/, ['--rename-map', mapFile({ files: { [A]: 'Spixi/B.cs' } })]);
    brk('B a symlink became a file', mkIdx({ [A]: X1 }, { 'Spixi/L.cs': X1 }, { 'Spixi/L.cs': X1 }, []), /^MODE   Spixi\/L\.cs \(not a regular file on one side\)$/);
    brk('B --js code', mk({ 'src/a.js': '// c\nvar a = 1;\n' }, { 'src/a.js': '// c\nvar a = 2;\n' }), /^DIFF   src\/a\.js \[module\] · base src\/a\.js:2 "1" \(num\) · head src\/a\.js:2 "2" \(num\)$/, ['--js']);
    brk('B --js regex with escaped //', mk({ 'src/a.js': 'var r = /a\\/\\/b/; var k = 1;\n' }, { 'src/a.js': 'var r = /a\\/\\/c/; var k = 1;\n' }), /^DIFF   src\/a\.js \[module\] · base src\/a\.js:1 .*\(regexp\) · head src\/a\.js:1 .*\(regexp\)$/, ['--js']);
    brk('B --js regex with a bare //', mk({ 'src/a.js': 'var r = /a[//]b/; var k = 1;\n' }, { 'src/a.js': 'var r = /a[//]c/; var k = 1;\n' }), /^DIFF   src\/a\.js \[module\] · base src\/a\.js:1 "\/a\[\/\/\]b\/" \(regexp\) · head src\/a\.js:1 "\/a\[\/\/\]c\/" \(regexp\)$/, ['--js']);
    brk('B --js code appended at the end', mk({ 'src/a.js': 'var a = 1;\n' }, { 'src/a.js': 'var a = 1;\nvar b = 2;\n' }), /^DIFF   src\/a\.js \[module\] · base src\/a\.js: end of file · head src\/a\.js:2 "var" \(var\+nl\)$/, ['--js']);
    brk('B --js a statement moved to its own line', mk({ 'src/a.js': 'var a = 1; var b = 2;\n' }, { 'src/a.js': 'var a = 1;\nvar b = 2;\n' }), /^DIFF   src\/a\.js \[module\] · base src\/a\.js:1 "var" \(var\) · head src\/a\.js:2 "var" \(var\+nl\)$/, ['--js']);
    brk('B --js a line break inside a comment after return', mk({ 'src/a.js': 'function f() { return /* x */ y; }\n' }, { 'src/a.js': 'function f() { return /* x\n */ y; }\n' }), /^DIFF   src\/a\.js \[module\] · base src\/a\.js:1 "y" \(name\) · head src\/a\.js:2 "y" \(name\+nl\)$/, ['--js']);
    brk('B --js the head parses only in another goal', mk({ 'src/a.js': 'var a = 1;\n' }, { 'src/a.js': 'var a = 1;\n<!-- a script-only comment\n' }), /^DIFF   src\/a\.js \[the head does not parse as a module: [^\]]+\]$/, ['--js']);
    brk('B --js a goal-dependent comment (the script reads <!--)', mk({ 'src/a.js': 'var a = 1, b = 2;\nvar r = a <!--b /*\ngood() //*/\n' }, { 'src/a.js': 'var a = 1, b = 2;\nvar r = a <!--b /*\nevil() //*/\n' }), /^DIFF   src\/a\.js \[script\] · base src\/a\.js:3 "good" \(name\+nl\) · head src\/a\.js:3 "evil" \(name\+nl\)$/, ['--js']);
    brk('B --js a mapped .js → .mjs rename', mk({ 'src/a.js': 'var a = 1;\n' }, { 'src/a.js': null, 'src/a.mjs': 'var a = 1;\n' }), /^RENAME src\/a\.js → src\/a\.mjs \(a \.js \/ \.mjs rename changes how the file is loaded\)$/, ['--js', '--rename-map', mapFile({ files: { 'src/a.js': 'src/a.mjs' } })]);
    brk('B --js the last statement deleted', mk({ 'src/a.js': 'var a = 1;\nvar b = 2;\n' }, { 'src/a.js': 'var a = 1;\n' }), /^DIFF   src\/a\.js \[module\] · base src\/a\.js:2 "var" \(var\+nl\) · head src\/a\.js: end of file$/, ['--js']);
    brk('B --js a U+2028 inside a comment after return', mk({ 'src/a.js': 'function f() { return /* x */ y; }\n' }, { 'src/a.js': 'function f() { return /* x  */ y; }\n' }), /^DIFF   src\/a\.js \[module\] · base src\/a\.js:1 "y" \(name\) · head src\/a\.js:2 "y" \(name\+nl\)$/, ['--js']);
    brk('B --js a U+2029 inside a comment after return', mk({ 'src/a.js': 'function f() { return /* x */ y; }\n' }, { 'src/a.js': 'function f() { return /* x\u2029 */ y; }\n' }), /^DIFF   src\/a\.js \[module\] · base src\/a\.js:1 "y" \(name\) · head src\/a\.js:2 "y" \(name\+nl\)$/, ['--js']);
    brk('B --js a CR inside a comment after return', mk({ 'src/a.js': 'function f() { return /* x */ y; }\n' }, { 'src/a.js': 'function f() { return /* x\r */ y; }\n' }), /^DIFF   src\/a\.js \[module\] · base src\/a\.js:1 "y" \(name\) · head src\/a\.js:2 "y" \(name\+nl\)$/, ['--js']);
    const hv = /· C# lexer Roslyn (\S+) ·/.exec(b1.lines[0]);
    ok(b1.full === 'RESULT DIFFERENT (1 of 1 files) · Roslyn ' + ROSLYN && hv && hv[1] === ROSLYN && /^\d+\.\d+\.\d+/.test(ROSLYN),
      'S1PROOF-B version C#: the RESULT line ends in " · Roslyn <v>", the same version as the head line and as `tokeq version` (' + ROSLYN + '; got ' + JSON.stringify(b1.full) + ')');
    const jv = runOn(mk({ 'src/a.js': 'var a = 1;\n' }, { 'src/a.js': 'var a = 1; // c\n' }), ['--js']);
    const jh = /· JS lexer acorn (\S+) ·/.exec(jv.lines[0] || '');
    ok(jv.code === 0 && jv.full === 'RESULT EQUAL (1 file compared) · Roslyn ' + ROSLYN + ' · acorn ' + ACORN && jh && jh[1] === ACORN,
      'S1PROOF-B version JS: with a compared JS file the RESULT line also ends in " · acorn <v>" of node_modules/acorn/package.json, as the head line (' + ACORN + '; got ' + JSON.stringify(jv.full) + ')');
    const nv = runOn(mk({ 'src/a.js': 'var a = 1;\n' }, { 'src/a.js': 'var a = 1; // c\n' }));
    ok(nv.code === 0 && nv.full === 'RESULT EQUAL (0 files compared) · Roslyn ' + ROSLYN, 'S1PROOF-B version without JS: no JS compared → the RESULT line names Roslyn only (got ' + JSON.stringify(nv.full) + ')');
    ok(/^token-equal: base [0-9a-f]{12} · head [0-9a-f]{12} · C# lexer Roslyn \d+\.\d+\.\d+\S* · map none$/.test(b1.lines[0]), 'S1PROOF-B head line: the two commits, the Roslyn version and the map (got ' + JSON.stringify(b1.lines[0]) + ')');

    /* ── E: errors, exit 2 ── */
    const rq = mk({ [A]: X1 }, { [A]: C('        int x = 2;\n') });
    err('E no arguments', cli([]), /give --base and --head/);
    err('E unknown argument', cli(['--repo', rq, '--base', 'HEAD^', '--head', 'HEAD', '--nope']), /unknown argument: --nope/);
    err('E unknown revision', cli(['--repo', rq, '--base', 'no-such-rev-1234', '--head', 'HEAD']), /ERROR not a commit: no-such-rev-1234/);
    const plain = pjoin(tmp, 'plain'); mkdirSync(plain);
    err('E not a git repository', cli(['--repo', plain, '--base', 'HEAD^', '--head', 'HEAD']), /ERROR --repo: not a git repository: /);
    err('E base and head the same commit', cli(['--repo', rq, '--base', 'HEAD', '--head', 'HEAD~0']), /--base and --head are the same commit/);
    err('E map not JSON', runOn(rq, ['--rename-map', mapFile('{ identifiers: ')]), /--rename-map: /);
    err('E map unknown key', runOn(rq, ['--rename-map', mapFile({ identifiers: { Foo: 'Bar' }, extra: 1 })]), /unknown key extra/);
    const kw = mapFile({ identifiers: { class: 'Klass' } });
    err('E map keyword, a C# change', runOn(rq, ['--rename-map', kw]), /not a plain C# identifier/);
    err('E map keyword, no C# change', runOn(mk({ 'docs/x.md': 'a\n' }, { 'docs/x.md': 'b\n' }), ['--rename-map', kw]), /not a plain C# identifier/);
    const NPI = /not a plain C# identifier/;
    for (const ck of ['var', 'nameof', 'field', 'value', 'dynamic', 'args', '_', 'nint', 'nuint', 'notnull', 'unmanaged']) err('E map reserved name ' + ck, runOn(rq, ['--rename-map', mapFile({ identifiers: { [ck]: 'Renamed' } })]), NPI);
    err('E map reserved name as the target', runOn(rq, ['--rename-map', mapFile({ identifiers: { Foo: 'var' } })]), NPI);
    err('E map non-ASCII letter', runOn(rq, ['--rename-map', mapFile({ identifiers: { Facade: 'Fa\u00e7ade' } })]), NPI);
    err('E map two names to one target', runOn(rq, ['--rename-map', mapFile({ identifiers: { Foo: 'Same', Bar: 'Same' } })]), /two names map to Same/);
    err('E map chain', runOn(rq, ['--rename-map', mapFile({ identifiers: { Foo: 'Bar', Bar: 'Baz' } })]), /Bar is both a name and a target \(no chains or swaps\)/);
    err('E map swap', runOn(rq, ['--rename-map', mapFile({ identifiers: { Foo: 'Bar', Bar: 'Foo' } })]), /is both a name and a target \(no chains or swaps\)/);
    err('E map pattern-name target', runOn(rq, ['--rename-map', mapFile({ identifiers: { Foo: 'Select' } })]), /Select is a name the language binds by pattern/);
    err('E map pattern-name key', runOn(rq, ['--rename-map', mapFile({ identifiers: { GetEnumerator: 'Items' } })]), /GetEnumerator is a name the language binds by pattern/);
    err('E map a duplicate identifiers key', runOn(rq, ['--rename-map', mapFile('{"identifiers":{"Foo":"Bar"},"identifiers":{"Baz":"Qux"}}')]), /the key identifiers is given twice/);
    err('E map a duplicate key inside identifiers', runOn(rq, ['--rename-map', mapFile('{"identifiers":{"Foo":"Bar","Foo":"Baz"}}')]), /the key Foo is given twice/);
    err('E map a duplicate key inside files', runOn(rq, ['--rename-map', mapFile('{"files":{"Spixi/P.cs":"Spixi/Q.cs","Spixi/P.cs":"Spixi/R.cs"}}')]), /the key Spixi\/P\.cs is given twice/);
    err('E a XAML with a NUL and no BOM', runOn(mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Pages/N.xaml': Buffer.from('<a x:Name="Q"/>\0\n') }, { 'Spixi/P.cs': PC('Config') }), ['--rename-map', mapHC]), /Spixi\/Pages\/N\.xaml is not text this tool can read \(a NUL character\)/);
    const U32LE = Buffer.concat([Buffer.from([0xff, 0xfe, 0, 0]), Buffer.from('<a x:Name="Q"/>\n'.split('').flatMap((ch) => [ch.charCodeAt(0), 0, 0, 0]))]);
    const U32BE = Buffer.concat([Buffer.from([0, 0, 0xfe, 0xff]), Buffer.from('<a x:Name="Q"/>\n'.split('').flatMap((ch) => [0, 0, 0, ch.charCodeAt(0)]))]);
    err('E a UTF-32 LE XAML', runOn(mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Pages/W.xaml': U32LE }, { 'Spixi/P.cs': PC('Config') }), ['--rename-map', mapHC]), /Spixi\/Pages\/W\.xaml is not text this tool can read \(a UTF-32 byte order mark\)/);
    err('E a UTF-32 BE XAML', runOn(mk({ 'Spixi/P.cs': PC('Helper'), 'Spixi/Pages/W.xaml': U32BE }, { 'Spixi/P.cs': PC('Config') }), ['--rename-map', mapHC]), /Spixi\/Pages\/W\.xaml is not text this tool can read \(a UTF-32 byte order mark\)/);
    /* a tree path that is not UTF-8 in a file the commit does not change: the scan refuses it */
    const badT = pjoin(tmp, 'badtree'); mkdirSync(badT); gitIn(badT, null, 'init', '-q', '-b', 'main', '--template='); write(badT, { 'Spixi/P.cs': PC('Helper') }); gitIn(badT, null, 'add', '-A');
    const blobT = gitIn(badT, 'x\n', 'hash-object', '-w', '--stdin');
    const uiT = spawnSync('git', ['-C', badT, 'update-index', '-z', '--index-info'], { input: Buffer.concat([Buffer.from('100644 ' + blobT + '\tdocs/'), Buffer.from([0xff]), Buffer.from('.md\0')]) });
    gitIn(badT, null, 'commit', '-q', '-m', 'base'); write(badT, { 'Spixi/P.cs': PC('Config') }); gitIn(badT, null, 'add', 'Spixi/P.cs'); gitIn(badT, null, 'commit', '-q', '-m', 'head');
    err('E a tree path that is not UTF-8 in an unchanged file', uiT.status === 0 ? runOn(badT, ['--rename-map', mapHC]) : { code: -1, rows: [], result: '', err: 'update-index failed' }, /git ls-tree: a path of the base tree is not valid UTF-8/);
    /* every name of the Pattern set, read from Program.cs of the tree under test, as key and as target */
    const progSrc = readFileSync(pjoin(root, 'scripts', 'quality', 'tokeq', 'Program.cs'), 'utf8');
    const pm = /HashSet<string> Pattern = new HashSet<string>\(StringComparer\.Ordinal\) \{([^}]*)\}/.exec(progSrc);
    const PATTERN = pm ? [...pm[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]) : [];
    const PATTERN_LIST = [
      'GetEnumerator', 'GetAsyncEnumerator', 'MoveNext', 'MoveNextAsync', 'Current', 'Dispose', 'DisposeAsync', 'GetAwaiter', 'IsCompleted', 'GetResult',
      'OnCompleted', 'UnsafeOnCompleted', 'Deconstruct', 'Add', 'Select', 'SelectMany', 'Where', 'OrderBy', 'OrderByDescending', 'ThenBy',
      'ThenByDescending', 'GroupBy', 'Join', 'GroupJoin', 'Cast', 'Length', 'Count', 'Slice', 'Item', 'GetPinnableReference',
      'Main', 'ToString', 'Equals', 'GetHashCode', 'PrintMembers', 'EqualityContract', 'Finalize', 'Invoke', 'BeginInvoke', 'EndInvoke',
      'Clone', 'HasValue', 'Value', 'GetValueOrDefault', 'Create', 'Builder', 'AppendLiteral', 'AppendFormatted', 'Start', 'SetResult',
      'SetException', 'Task', 'AwaitOnCompleted', 'AwaitUnsafeOnCompleted', 'SetStateMachine', 'Attribute'];
    ok(JSON.stringify([...PATTERN].sort()) === JSON.stringify([...PATTERN_LIST].sort()), 'S1PROOF-B E the Pattern set is frozen: the set is the list of ' + PATTERN_LIST.length + ' names here (a change of the set is made with this row; missing: ' + JSON.stringify(PATTERN_LIST.filter((x) => !PATTERN.includes(x))) + ', extra: ' + JSON.stringify(PATTERN.filter((x) => !PATTERN_LIST.includes(x))) + ')');
    const lexDll = te.buildLexer();
    const refused = (obj) => { const r = spawnSync('dotnet', [lexDll, 'checkmap', mapFile(obj)], { encoding: 'utf8' }); return r.status === 2 && /is a name the language binds by pattern/.test(r.stderr || ''); };
    const badKey = PATTERN.filter((nm) => !refused({ identifiers: { [nm]: 'Zq' + nm } }));
    const badTarget = PATTERN.filter((nm) => !refused({ identifiers: { Zq: nm } }));
    ok(PATTERN.length >= 50 && badKey.length === 0, 'S1PROOF-B E every pattern name as a key: all ' + PATTERN.length + ' names of the Pattern set (at least 50) are refused (not refused: ' + JSON.stringify(badKey) + ')');
    ok(PATTERN.length >= 50 && badTarget.length === 0, 'S1PROOF-B E every pattern name as a target: all ' + PATTERN.length + ' names of the Pattern set are refused (not refused: ' + JSON.stringify(badTarget) + ')');
    err('E map two files to one target', runOn(rq, ['--rename-map', mapFile({ files: { 'Spixi/P.cs': 'Spixi/Q.cs', 'Spixi/R.cs': 'Spixi/Q.cs' } })]), /two files map to Spixi\/Q\.cs/);
    err('E 11 condition symbols', runOn(mk({ [A]: SYMS(11, 'one') }, { [A]: SYMS(11, 'two') })), /more than 10 condition symbols/);
    err('E TOKEQ_DOTNET missing', runOn(rq, [], { TOKEQ_DOTNET: '/nonexistent' }), /ERROR \/nonexistent: spawnSync \/nonexistent ENOENT/);
    err('E C# not UTF-8', runOn(mk({ [A]: 'class A { }\n' }, { [A]: Buffer.from([0x63, 0x6c, 0x61, 0x73, 0x73, 0x20, 0xff, 0x0a]) })), /not valid text/);
    err('E C# with a UTF-8 BOM and a bad byte', runOn(mk({ [A]: 'class A { }\n' }, { [A]: Buffer.from([0xef, 0xbb, 0xbf, 0x63, 0x6c, 0x61, 0x73, 0x73, 0x20, 0xc3, 0x28, 0x0a]) })), /not valid text/);
    err('E C# in UTF-16 with a lone surrogate', runOn(mk({ [A]: 'class A { }\n' }, { [A]: Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('class A { int ', 'utf16le'), Buffer.from([0x00, 0xd8]), Buffer.from(' = 0; }\n', 'utf16le')]) })), /not valid text/);
    const bad = pjoin(tmp, 'badpath'); mkdirSync(bad); gitIn(bad, null, 'init', '-q', '-b', 'main', '--template='); write(bad, { [A]: X1 }); gitIn(bad, null, 'add', '-A'); gitIn(bad, null, 'commit', '-q', '-m', 'base');
    const blob = gitIn(bad, 'x\n', 'hash-object', '-w', '--stdin');
    const ui = spawnSync('git', ['-C', bad, 'update-index', '-z', '--index-info'], { input: Buffer.concat([Buffer.from('100644 ' + blob + '\tdocs/'), Buffer.from([0xff]), Buffer.from('.md\0')]) });
    gitIn(bad, null, 'commit', '-q', '-m', 'head');
    err('E a changed path that is not UTF-8', ui.status === 0 ? runOn(bad) : { code: -1, rows: [], result: '', err: 'update-index failed' }, /a changed path is not valid UTF-8/);
    const tf = pjoin(tmp, 't.cs'); writeFileSync(tf, X1);
    err('E --tokens with --repo', cli(['--tokens', tf, '--repo', rq]), /--tokens takes no other argument/);
    err('E src not UTF-8 with --js', runOn(mk({ 'src/a.js': 'var a;\n' }, { 'src/a.js': Buffer.from([0x76, 0x61, 0x72, 0x20, 0xff, 0x0a]) }), ['--js']), /not valid UTF-8/);

    /* ── S: a multi-file case, stable and sorted ── */
    const rs = mk({ 'Spixi/Z.cs': X1, 'Spixi/B.cs': X1, [A]: X1, 'docs/x.md': 'a\n' },
      { 'Spixi/Z.cs': null, 'Spixi/B.cs': C('        int x = 3;\n'), [A]: C('        int x = 1; // c\n'), 'Spixi/C/D.cs': 'class D { string q = "new"; }\n', 'docs/x.md': 'b\n' });
    const s1 = runOn(rs); const s2 = runOn(rs);
    const shape = s1.lines.slice(1).map((l) => l.split(' ')[0] + ' ' + (l.match(/Spixi\/\S+/) || [''])[0]);
    ok(s1.code === 1 && s1.out === s2.out && s1.lines.length === 7 && JSON.stringify(shape) === JSON.stringify(['EQUAL Spixi/A.cs', 'DIFF Spixi/B.cs', 'NEW Spixi/C/D.cs', 'GONE Spixi/Z.cs', 'not ', 'RESULT ']) && s1.nc === 'not compared: 1 changed file of other kinds' && s1.result === 'RESULT DIFFERENT (3 of 4 files)' && versions(s1),
      'S1PROOF-B S stable: two runs print the same 7 lines; rows sorted by path (A EQUAL, B DIFF, C/D NEW, Z GONE), then not compared: 1, then RESULT DIFFERENT (3 of 4 files) (got ' + JSON.stringify(s1.lines) + ')');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

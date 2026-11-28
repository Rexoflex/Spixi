/* ==== s1proof B — the command line of scripts/quality/token-equal.mjs on temporary git repositories.
 *
 * WHAT THIS PIN IS: a behaviour pin. Each case builds a small git repository in os.tmpdir() (a base commit and a head
 * commit; the `git` binary of the machine, a fixed name and address, signing off), then runs
 * `node scripts/quality/token-equal.mjs --repo <tmp> --base HEAD^ --head HEAD [--rename-map <file>] [--js]` of the tree
 * under test by child_process and asserts the exit code AND the key output line: the one row of the case (EQUAL / DIFF /
 * NEW / GONE / RENAME / MODE, with the file, the view of a C# DIFF row and for most DIFF rows the exact file:line on both
 * sides), the `not compared` line and the RESULT line. A break case must be red for exactly its reason: exactly one row
 * that is not EQUAL, for the file the case changed. An error case must be exit 2 with no RESULT line. All repositories
 * are removed at the end.
 * Its limits: the cases are small shapes, not the real history (the real-data run is in the handoff); a pass proves
 * lexical equality as the Roslyn of this SDK and the pinned acorn read it, not that the code means the same; the symbol
 * views are the subsets of the symbols the file's own conditions name (a row shows a two-symbol view, not every shape of
 * a construct that runs past a directive); the rows need `git` and `dotnet` on the PATH (without them they FAIL, never
 * skip); a file under src/ is compared only with --js (a row below holds that); the rename map applies to C# only.
 * Cases: P pass (exit 0) — comment-only, reflow, a comment beside List<List<int>>, white space around a touching >>, a
 * comment in an inactive #if ANDROID, a trailing reason comment on a catch line inside #if ANDROID, a doc comment, a
 * BOM, a rename with the map (in code, a hole, an inactive branch), a file rename with the map, non-app files only, a
 * csproj only, --js comment-only, src without --js, comment-only edits in files with 5 and 10 condition symbols ·
 * B break (exit 1) — a "// x" string, an #if condition, code into a comment, the $"{x:/*}" shape, a format character in
 * an identifier, a rename without the map, a rename the map does not list, a new file, a deleted file, a file rename
 * outside the map, a code token in an inactive #if and in an active and an inactive #else, >> / .. / ?. split by a
 * space, a verbatim string that runs past #else in one symbol view only (ANDROID; ANDROID and SPIXI_DEV_COEXIST; two of
 * 8 symbols), a file that became a symlink, --js code, --js regex with // · E error (exit 2) — no arguments, an unknown
 * argument, an unknown revision, not a git repository, a map that is not JSON, an unknown map key, a keyword in the map
 * (with and without a C# change), a contextual or reserved name (var, nameof, field, value, dynamic, args, _; also as
 * the target), more than 10 condition symbols, TOKEQ_DOTNET that does not exist, a C# file and a src file that are not
 * UTF-8 · S the output of a multi-file case is stable and sorted.
 * Self-check: one token of token-equal.mjs or Program.cs changed in a copy of the tree (node scripts/run-pins.mjs
 * --root <copy> pins-s1proof/b-cases) turns the row of that code red. */
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as pjoin, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';

export default async function ({ ok, root }) {
  const cliPath = pjoin(root, 'scripts', 'quality', 'token-equal.mjs');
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
    write(repo, base); gitIn(repo, null, 'add', '-A'); gitIn(repo, null, 'commit', '-q', '-m', 'base');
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
    const rows = lines.filter((l) => /^(EQUAL|DIFF|NEW|GONE|RENAME|MODE)\s/.test(l));
    return { code: r.status, out: r.stdout || '', err: r.stderr || '', lines, rows, bad: rows.filter((l) => !l.startsWith('EQUAL')), result: lines.find((l) => l.startsWith('RESULT ')) || '', nc: lines.find((l) => l.startsWith('not compared: ')) || '' };
  };
  const runOn = (repo, extra = [], env) => cli(['--repo', repo, '--base', 'HEAD^', '--head', 'HEAD', ...extra], env);
  const brief = (r) => 'exit ' + r.code + '; ' + JSON.stringify(r.rows) + ' ' + JSON.stringify(r.result) + (r.err ? ' stderr ' + JSON.stringify(r.err.trim().split('\n')[0]) : '');

  /* exit 0: every row EQUAL and `row` (a RegExp) among them; `nc` the count of the not-compared line */
  const pass = (name, repo, { extra = [], row, compared = 1, nc = 0 } = {}) => {
    const r = runOn(repo, extra);
    const good = r.code === 0 && r.bad.length === 0 && r.result === 'RESULT EQUAL (' + compared + ' file' + (compared === 1 ? '' : 's') + ' compared)' && (!row || r.rows.some((l) => row.test(l))) && r.nc.startsWith('not compared: ' + nc + ' ');
    ok(good, 'S1PROOF-B ' + name + ': exit 0, RESULT EQUAL (' + compared + ')' + (row ? ', a row ' + row : '') + ' (got ' + brief(r) + ')');
    return r;
  };
  /* exit 1 for exactly one reason: one non-EQUAL row, matching `row` */
  const brk = (name, repo, row, extra = []) => {
    const r = runOn(repo, extra);
    const good = r.code === 1 && r.bad.length === 1 && row.test(r.bad[0]) && /^RESULT DIFFERENT \(1 of \d+ files?\)$/.test(r.result);
    ok(good, 'S1PROOF-B ' + name + ': exit 1, exactly one row ' + row + ', RESULT DIFFERENT (got ' + brief(r) + ')');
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
    ok(r9.nc === 'not compared: 3 changed files of other kinds (under Spixi/, look at them by hand: ' + V + ')' && r9.rows.length === 0, 'S1PROOF-B P non-app lines: "not compared: 3 …" names the one under Spixi/ (the vendored RocksDbSharp file) for a look by hand, no row (got ' + JSON.stringify(r9.nc) + ')');
    const r9b = pass('P a csproj change is not compared', mk({ [A]: X1, 'Spixi/Spixi.csproj': '<a/>\n' }, { 'Spixi/Spixi.csproj': '<b/>\n' }), { compared: 0, nc: 1 });
    ok(/look at them by hand: Spixi\/Spixi\.csproj\)$/.test(r9b.nc), 'S1PROOF-B P csproj named: a changed Spixi/*.csproj is named for a look by hand (got ' + JSON.stringify(r9b.nc) + ')');
    pass('P --js comment-only', mk({ 'src/a.js': 'var a = 1;\n' }, { 'src/a.js': '// keeps the badge in step\nvar a = 1; /* x */\n' }), { extra: ['--js'], row: /^EQUAL  src\/a\.js \(tokens equal\)$/ });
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
    brk('B ?. split into ? .', mk({ [A]: C('        var r = a?.b;\n') }, { [A]: C('        var r = a? .b;\n') }), /^DIFF   Spixi\/A\.cs \[no symbols, every branch\] · base Spixi\/A\.cs:5 "\?" \(QuestionToken\+glued\)/);
    const HOLE = (cond, call) => C('#if ' + cond + '\n        string s = @"\n#else\n        /*\n#endif\n        "; ' + call + '(); /*\n#endif\n        */\n#endif\n');
    brk('B string past #else only with ANDROID', mk({ [A]: HOLE('ANDROID', 'Good') }, { [A]: HOLE('ANDROID', 'Evil') }), /^DIFF   Spixi\/A\.cs \[symbols: ANDROID\] · base Spixi\/A\.cs:10 "Good" \(IdentifierToken\) · head Spixi\/A\.cs:10 "Evil" \(IdentifierToken\)$/);
    brk('B string past #else only with two symbols', mk({ [A]: HOLE('ANDROID && SPIXI_DEV_COEXIST', 'Good') }, { [A]: HOLE('ANDROID && SPIXI_DEV_COEXIST', 'Evil') }), /^DIFF   Spixi\/A\.cs \[symbols: ANDROID SPIXI_DEV_COEXIST\] · base Spixi\/A\.cs:10 "Good" \(IdentifierToken\) · head Spixi\/A\.cs:10 "Evil" \(IdentifierToken\)$/);
    const SYMS = (k, note) => C('#if ' + Array.from({ length: k }, (_, i) => 'S' + i).join(' || ') + '\n        // ' + note + '\n        void P() { }\n#endif\n' + Array.from({ length: k }, (_, i) => '#if S' + i + '\n        void Q' + i + '() { }\n#endif\n').join(''));
    pass('P comment-only, 5 symbols', mk({ [A]: SYMS(5, 'one') }, { [A]: SYMS(5, 'two') }));
    pass('P comment-only, 10 symbols (the limit)', mk({ [A]: SYMS(10, 'one') }, { [A]: SYMS(10, 'two') }));
    brk('B a string past a directive in an 8-symbol file', mk({ [A]: SYMS(7, 'x') + HOLE('S3 && SPIXI_DEV_COEXIST', 'Good') }, { [A]: SYMS(7, 'x') + HOLE('S3 && SPIXI_DEV_COEXIST', 'Evil') }), /^DIFF   Spixi\/A\.cs \[symbols: S3 SPIXI_DEV_COEXIST\] · base Spixi\/A\.cs:\d+ "Good" \(IdentifierToken\) · head Spixi\/A\.cs:\d+ "Evil"/);
    brk('B a file became a symlink', mk({ [A]: X1, 'Spixi/L.cs': X1 }, { 'Spixi/L.cs': { symlink: 'A.cs' } }), /^MODE   Spixi\/L\.cs \(not a regular file on one side\)$/);
    brk('B --js code', mk({ 'src/a.js': '// c\nvar a = 1;\n' }, { 'src/a.js': '// c\nvar a = 2;\n' }), /^DIFF   src\/a\.js · base src\/a\.js:2 "1" \(num\) · head src\/a\.js:2 "2" \(num\)$/, ['--js']);
    brk('B --js regex with escaped //', mk({ 'src/a.js': 'var r = /a\\/\\/b/; var k = 1;\n' }, { 'src/a.js': 'var r = /a\\/\\/c/; var k = 1;\n' }), /^DIFF   src\/a\.js · base src\/a\.js:1 .*\(regexp\) · head src\/a\.js:1 .*\(regexp\)$/, ['--js']);
    brk('B --js regex with a bare //', mk({ 'src/a.js': 'var r = /a[//]b/; var k = 1;\n' }, { 'src/a.js': 'var r = /a[//]c/; var k = 1;\n' }), /^DIFF   src\/a\.js · base src\/a\.js:1 "\/a\[\/\/\]b\/" \(regexp\) · head src\/a\.js:1 "\/a\[\/\/\]c\/" \(regexp\)$/, ['--js']);
    ok(/^token-equal: base [0-9a-f]{12} · head [0-9a-f]{12} · C# lexer Roslyn \d+\.\d+\.\d+\S* · map none$/.test(b1.lines[0]), 'S1PROOF-B head line: the two commits, the Roslyn version and the map (got ' + JSON.stringify(b1.lines[0]) + ')');

    /* ── E: errors, exit 2 ── */
    const rq = mk({ [A]: X1 }, { [A]: C('        int x = 2;\n') });
    err('E no arguments', cli([]), /give --base and --head/);
    err('E unknown argument', cli(['--repo', rq, '--base', 'HEAD^', '--head', 'HEAD', '--nope']), /unknown argument: --nope/);
    err('E unknown revision', cli(['--repo', rq, '--base', 'no-such-rev-1234', '--head', 'HEAD']), /ERROR not a commit: no-such-rev-1234/);
    const plain = pjoin(tmp, 'plain'); mkdirSync(plain);
    err('E not a git repository', cli(['--repo', plain, '--base', 'HEAD^', '--head', 'HEAD']), /ERROR/);
    err('E map not JSON', runOn(rq, ['--rename-map', mapFile('{ identifiers: ')]), /--rename-map: /);
    err('E map unknown key', runOn(rq, ['--rename-map', mapFile({ identifiers: { Foo: 'Bar' }, extra: 1 })]), /unknown key extra/);
    const kw = mapFile({ identifiers: { class: 'Klass' } });
    err('E map keyword, a C# change', runOn(rq, ['--rename-map', kw]), /not a plain C# identifier/);
    err('E map keyword, no C# change', runOn(mk({ 'docs/x.md': 'a\n' }, { 'docs/x.md': 'b\n' }), ['--rename-map', kw]), /not a plain C# identifier/);
    for (const ck of ['var', 'nameof', 'field', 'value', 'dynamic', 'args', '_']) err('E map contextual keyword ' + ck, runOn(rq, ['--rename-map', mapFile({ identifiers: { [ck]: 'Renamed' } })]));
    err('E map contextual keyword as the target', runOn(rq, ['--rename-map', mapFile({ identifiers: { Foo: 'var' } })]));
    err('E 11 condition symbols', runOn(mk({ [A]: SYMS(11, 'one') }, { [A]: SYMS(11, 'two') })), /more than 10 condition symbols/);
    err('E TOKEQ_DOTNET missing', runOn(rq, [], { TOKEQ_DOTNET: '/nonexistent' }), /ERROR/);
    err('E C# not UTF-8', runOn(mk({ [A]: 'class A { }\n' }, { [A]: Buffer.from([0x63, 0x6c, 0x61, 0x73, 0x73, 0x20, 0xff, 0x0a]) })), /not valid text/);
    err('E src not UTF-8 with --js', runOn(mk({ 'src/a.js': 'var a;\n' }, { 'src/a.js': Buffer.from([0x76, 0x61, 0x72, 0x20, 0xff, 0x0a]) }), ['--js']), /not valid UTF-8/);

    /* ── S: a multi-file case, stable and sorted ── */
    const rs = mk({ 'Spixi/Z.cs': X1, 'Spixi/B.cs': X1, [A]: X1, 'docs/x.md': 'a\n' },
      { 'Spixi/Z.cs': null, 'Spixi/B.cs': C('        int x = 3;\n'), [A]: C('        int x = 1; // c\n'), 'Spixi/C/D.cs': 'class D { string q = "new"; }\n', 'docs/x.md': 'b\n' });
    const s1 = runOn(rs); const s2 = runOn(rs);
    const shape = s1.lines.slice(1).map((l) => l.split(' ')[0] + ' ' + (l.match(/Spixi\/\S+/) || [''])[0]);
    ok(s1.code === 1 && s1.out === s2.out && s1.lines.length === 7 && JSON.stringify(shape) === JSON.stringify(['EQUAL Spixi/A.cs', 'DIFF Spixi/B.cs', 'NEW Spixi/C/D.cs', 'GONE Spixi/Z.cs', 'not ', 'RESULT ']) && s1.nc === 'not compared: 1 changed file of other kinds' && s1.result === 'RESULT DIFFERENT (3 of 4 files)',
      'S1PROOF-B S stable: two runs print the same 7 lines; rows sorted by path (A EQUAL, B DIFF, C/D NEW, Z GONE), then not compared: 1, then RESULT DIFFERENT (3 of 4 files) (got ' + JSON.stringify(s1.lines) + ')');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

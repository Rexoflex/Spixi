/* citools a — the C# harness's output is whole, and a red harness step names its failed tests. EXECUTED, not read as text.
 *
 * The REAL scripts/run-csh.mjs runs from a temp tree (its bytes copied, an empty scripts/csh, an empty sibling Ixian-Core)
 * with a stand-in `dotnet` first on the PATH that prints a made output. Its stdout is a shell PIPE whose reader sleeps
 * first, as the slow side of `| tee` in CI, or a file. No .NET SDK is needed.
 *   a1 more than 200 KB of test lines, one ✗ near the end: the reader gets every byte, the ✗ line and the sum line, exit 1
 *   a2 more than 2 MB (to a file): whole, exit 1 (spawnSync's default buffer is 1 MiB)
 *   a3 the other exits through the same slow pipe: 0 = no failed test, 1 = no sum line (more than 200 KB of build errors, whole),
 *      3 = no SDK, 3 = no Ixian-Core
 *   a4 the run block of the step "Publish failure details as annotations", cut out of redesign-ci.yml and run by bash over a
 *      csh.log with 12 failed tests: the first annotation is the sum line, then the first 4 ✗ lines; the job summary has
 *      the sum line and all 12; a step that passed gets neither
 * Deliberate breaks: scripts/pins-citools/breaks-a.mjs.
 * LIMITS: Linux and macOS (`sh`, a FIFO pipe, an executable stand-in); on Windows, where Node writes to a pipe before it goes
 * on, the four rows are SKIPPED visibly. a4 does not know that GitHub accepts the file or runs the step (d-ci and c-ci hold
 * its text). The real harness is not started here (node scripts/run-csh.mjs is its own gate). */
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

export default async function ({ ok, root, readFileSync, join }) {
  const T = 'citools ';
  const A1 = T + 'a1 run-csh.mjs through a pipe with a slow reader: a test output over 200 KB arrives whole, with its ✗ line and its sum line, exit 1';
  const A2 = T + 'a2 run-csh.mjs: a test output over 2 MB is not cut by the child buffer, exit 1';
  const A3 = T + 'a3 run-csh.mjs through a slow pipe: exit 0 with no failed test, 1 with no sum line, 3 with no SDK, 3 with no Ixian-Core, each with its own line';
  const A4 = T + 'a4 the annotation step of redesign-ci.yml, run by bash over a csh.log with 12 failed tests: the sum line first, then the first 4 ✗ lines; the job summary has all 12';
  if (process.platform === 'win32') { for (const r of [A1, A2, A3, A4]) ok(true, r + ' — SKIPPED on win32'); return; }

  const top = mkdtempSync(join(tmpdir(), 'citools-a-'));
  try {
    const at = (tree) => join(top, tree, 'spixi', 'scripts', 'run-csh.mjs');
    for (const tree of ['with-core', 'no-core']) {
      mkdirSync(join(top, tree, 'spixi', 'scripts', 'csh'), { recursive: true });
      writeFileSync(at(tree), readFileSync(join(root, 'scripts/run-csh.mjs'), 'utf8'));
    }
    mkdirSync(join(top, 'with-core', 'Ixian-Core'));
    const bin = join(top, 'bin'), made = join(top, 'made.txt');
    mkdirSync(bin);
    writeFileSync(join(bin, 'dotnet'), '#!/bin/sh\n[ -z "$NO_SDK" ] || exit 1\ncase "$1" in\n  --version) echo 10.0.100 ;;\n  --list-sdks) echo "10.0.100 [/x]" ;;\n  run) cat "$MADE" ;;\nesac\n');
    chmodSync(join(bin, 'dotnet'), 0o755);

    /* run-csh.mjs with the made output; → { out, code } (what the reader got, the exit code of run-csh.mjs itself) */
    const run = (text, { tree = 'with-core', noSdk = '', toFile = false } = {}) => {
      writeFileSync(made, text);
      const got = join(top, 'got.txt'), code = join(top, 'code.txt');
      writeFileSync(got, ''); writeFileSync(code, '');
      const cmd = toFile ? '"$NODE" "$CSH" > "$GOT"; echo $? > "$CODE"' : '{ "$NODE" "$CSH"; echo $? > "$CODE"; } | { sleep 1; cat > "$GOT"; }';
      const r = spawnSync('sh', ['-c', cmd], { encoding: 'utf8', timeout: 60000,
        env: { ...process.env, PATH: bin + ':' + process.env.PATH, NODE: process.execPath, CSH: at(tree), MADE: made, GOT: got, CODE: code, NO_SDK: noSdk } });
      return { out: readFileSync(got, 'utf8'), code: readFileSync(code, 'utf8').trim(), err: String(r.stderr || '').slice(0, 200) };
    };
    const BAD = '  ✗ MadeTests.theOneThatFails: expected 1, got 2';
    const tests = (n) => { const l = []; for (let i = 0; i < n; i++) l.push(i === n - 5 ? BAD : '  ✓ MadeTests.row' + String(i).padStart(6, '0') + ' ' + 'x'.repeat(50)); return l; };
    const SDK = 'run-csh: SDK 10.0.100 (newest installed)\n';
    const whole = (r, lines, minBytes) => {
      const want = SDK + lines.join('\n') + '\n', size = Buffer.byteLength(want);
      return { pass: size > minBytes && r.out === want && r.out.includes('\n' + BAD + '\n') && r.out.endsWith('\n' + lines[lines.length - 1] + '\n') && r.code === '1',
        note: ' — got ' + Buffer.byteLength(r.out) + ' of ' + size + ' bytes, ✗ line ' + r.out.includes(BAD) + ', sum line ' + /CSH pass=/.test(r.out) + ', exit ' + r.code + (r.err ? ', stderr ' + r.err : '') };
    };

    const l1 = [...tests(4000), 'CSH pass=3999 fail=1'];
    const a1 = whole(run(l1.join('\n') + '\n'), l1, 200 * 1024);
    ok(a1.pass, A1 + a1.note);

    const l2 = [...tests(32000), 'CSH pass=31999 fail=1'];
    const a2 = whole(run(l2.join('\n') + '\n', { toFile: true }), l2, 2 * 1024 * 1024);
    ok(a2.pass, A2 + a2.note);

    const green = run('  ✓ MadeTests.one\nCSH pass=1 fail=0\n'), errors = Array.from({ length: 4000 }, (_, i) => 'Made.cs(' + i + ',1): error CS1002: ; expected ' + 'x'.repeat(30)).join('\n') + '\n', none = run(errors);
    const noSdk = run('', { noSdk: '1' }), noCore = run('', { tree: 'no-core' });
    const a3 = {
      green: green.code === '0' && green.out === SDK + '  ✓ MadeTests.one\nCSH pass=1 fail=0\n',
      noSumCode: none.code === '1',
      noSumWhole: errors.length > 200 * 1024 && none.out === SDK + errors + 'run-csh: the harness did not run (build error?)\n' + errors.slice(-2000) + '\n',
      noSdk: noSdk.code === '3' && /^run-csh: SKIPPED — no \.NET SDK on PATH .*\n$/.test(noSdk.out),
      noCore: noCore.code === '3' && noCore.out.startsWith(SDK + 'run-csh: SKIPPED — Ixian-Core not found at ') && noCore.out.endsWith('This gate is NOT passed.\n'),
    };
    ok(Object.values(a3).every(Boolean), A3 + ' — ' + JSON.stringify(a3));

    /* the run block: the lines of indent 8 and more after `run: |` of the one step of this name */
    const yml = readFileSync(join(root, '.github', 'workflows', 'redesign-ci.yml'), 'utf8').replace(/\r\n/g, '\n').split('\n');
    const NAME = '    - name: Publish failure details as annotations', first = yml.indexOf(NAME);
    const from = yml.indexOf('      run: |', first) + 1;
    let to = from;
    while (to < yml.length && (yml[to] === '' || yml[to].startsWith('        '))) to += 1;
    const block = first < 0 || from === 0 ? '' : yml.slice(from, to).map((l) => l.slice(8)).join('\n');
    const bad = Array.from({ length: 12 }, (_, i) => '  ✗ MadeTests.fails' + String(i).padStart(2, '0') + ': 100% wrong');
    const step = (outcome) => {
      const dir = mkdtempSync(join(top, 'step-')), sum = join(dir, 'summary.md');
      writeFileSync(sum, '');
      writeFileSync(join(dir, 'csh.log'), [SDK.trim(), ...bad.flatMap((b, i) => [b, '  ✓ MadeTests.passes' + i]), '  ✓ MadeTests.last', '  ✓ MadeTests.last2', '  ✓ MadeTests.last3', '  ✓ MadeTests.last4', 'CSH pass=16 fail=12', ''].join('\n'));
      const env = { ...process.env, GITHUB_STEP_SUMMARY: sum, O_CSH: outcome };
      for (const o of ['GATE_SHELLS', 'GATE_LOCALES', 'SMOKE', 'XPARSER', 'MSBUILDH', 'SIZE']) env['O_' + o] = 'success';
      const r = spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', block], { cwd: dir, encoding: 'utf8', timeout: 60000, env });
      return { status: r.status, notes: String(r.stdout || '').split('\n').filter(Boolean), summary: readFileSync(sum, 'utf8').split('\n') };
    };
    const red = step('failure'), fine = step('success');
    const a4 = {
      block: block.includes('publish csh "$O_CSH"'),
      exit: red.status === 0 && fine.status === 0,
      sumFirst: red.notes[0] === '::error title=csh (failure)::CSH pass=16 fail=12',
      named: red.notes.length === 5 && red.notes.slice(1).every((n, i) => n === '::error title=csh (failure)::' + bad[i].replace(/%/g, '%25')),
      summary: ['CSH pass=16 fail=12', ...bad].every((l) => red.summary.filter((x) => x === l).length === 1) && !red.summary.some((l) => l.includes('✓')),
      quiet: fine.notes.length === 0 && fine.summary.join('') === '',
    };
    ok(Object.values(a4).every(Boolean), A4 + ' — ' + JSON.stringify(a4));
  } finally { rmSync(top, { recursive: true, force: true }); }
}

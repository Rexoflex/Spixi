/* The CI workflow .github/workflows/redesign-ci.yml, read as text.
 * Row 1 holds the whole file by its SHA-256: after a change look at the diff, then set the new value. The other rows say which
 * parts may not change by the way: what starts the workflow, its rights, the actions of others that it runs, its secrets.
 * LIMIT: no YAML is parsed and nothing of GitHub runs. A key in quotes or in flow style is seen by row 1 alone. */
import { createHash } from 'node:crypto';

const FILE = '.github/workflows/redesign-ci.yml';
const SHA256 = '2d4ca2405be0cfc590fef0eff30f10db4cdb7a9172a576a252e16438d20fe585';
const USES = ['actions/checkout@v7', 'actions/checkout@v7', 'actions/setup-node@v7', 'actions/setup-dotnet@v6', 'actions/upload-artifact@v7', 'actions/checkout@v7', 'actions/checkout@v7', 'actions/setup-dotnet@v6'];
const ON = "on:\n  push:\n    branches: [ 'redesign/frontend' ]\n  pull_request:\n    branches: [ 'redesign/frontend' ]\n  workflow_dispatch:\n\n";
const STEPS = ['Checkout Spixi', 'Checkout Ixian-Core (pinned)', 'Setup Node', 'Setup .NET', 'List the .NET SDKs (CSH uses the newest one)', 'Install test tools (the lockfile pins every tool)',
  'Quality checks (isolation, bridge contract, gate diff; a11y report)', 'Gate - build-shells --check', 'Gate - build-locales --check', 'Smoke', 'CSH (C# harness)',
  'Size (the counter and the R2 / R5 / R6 checks)', 'Publish failure details as annotations', 'Upload the logs (on failure)'];

/** The line without its comment: a ` #` outside quotes, or the whole line. */
const live = (line) => {
  let quote = '';
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote) { if (c === quote) quote = ''; } else if (c === '"' || c === "'") quote = c; else if (c === '#' && !/\S/.test(line.slice(i - 1, i))) return line.slice(0, i).trimEnd();
  }
  return line;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function rows(text) {
  const lines = text.split('\n').map(live), code = lines.join('\n'), all = (re) => lines.filter((l) => re.test(l)).map((l) => l.trim());
  const smoke = code.slice(code.indexOf('\n  smoke:'), code.indexOf('\n  windows-build:'));
  const values = (text.match(/\$\{\{[\s\S]*?\}\}/g) || []).join('\n');   // GitHub reads these in a comment of a run block too
  return {
    '1 the whole file is the one that was looked at': createHash('sha256').update(text).digest('hex') === SHA256,
    '2 it starts on a push and a pull request of the one branch, and by hand': text.includes(ON),
    '3 its rights: read the contents, in one place': /\npermissions:\n {2}contents: read\n\n/.test(text) && all(/^\s*permissions:/).length === 1,
    '4 it runs only these actions of others': same(all(/^\s*(?:- )?uses:/).map((l) => l.replace(/^(?:- )?uses:\s*/, '')), USES),
    '5 two jobs, each only in the fork, and no checkout keeps its token': same((code.slice(code.indexOf('\njobs:')).match(/^ {2}[\w-]+:$/gm) || []), ['  smoke:', '  windows-build:'])
      && same(all(/^ {4}if:/), Array(2).fill("if: github.repository == 'Rexoflex/Spixi'")) && all(/^\s*persist-credentials: false$/).length === 4,
    '6 no secret, no token, no pull_request_target': !/\bsecrets\b|\bgithub\.token\b|GITHUB_TOKEN|pull_request_target/.test(code) && !/\bsecrets\b|github\s*(?:\.\s*token|\[)|GITHUB_TOKEN/i.test(values),
    '7 npm ci is the one install, and nothing else is fetched': all(/\bnpm\s+(?:i|ci|install)\b/).length === 1 && all(/^ {6}run: npm ci$/).length === 1 && !/\b(?:curl|wget|npx|pip3?)\b/.test(code),
    '8 no step may fail without a red job': !/continue-on-error/.test(code) && /\n {8}shell: bash\n/.test(smoke),
    '9 the steps of the smoke job, in order': same([...smoke.matchAll(/^ {4}- name: (.*)$/gm)].map((m) => m[1]), STEPS),
  };
}

export default async function ({ ok, root, readFileSync, join }) {
  const text = readFileSync(join(root, FILE), 'utf8').replace(/\r\n/g, '\n'), now = rows(text), names = Object.keys(now);
  for (const name of names) ok(now[name], 'CI ' + name);
  const swap = (from, to) => { if (!text.includes(from)) throw new Error('not in the workflow: ' + from); return text.replace(from, () => to); };
  const RUN = '        publish csh "$O_CSH"\n', echo = (x) => swap(RUN, RUN + '        ' + x + '\n');
  for (const [row, what, broken] of [
    [1, 'a container on the smoke job', swap('    runs-on: ubuntu-latest\n', '    runs-on: ubuntu-latest\n    container: someone/image\n')],
    [2, 'one more trigger', swap('  workflow_dispatch:\n', '  workflow_dispatch:\n  schedule:\n')],
    [3, 'one more right', swap('  contents: read\n', '  contents: read\n  pull-requests: write\n')],
    [3, 'rights of a job', swap('    runs-on: ubuntu-latest\n', '    runs-on: ubuntu-latest\n    permissions: write-all\n')],
    [4, 'one more action', swap('    - name: Setup Node\n', '    - uses: someone/action@v1\n    - name: Setup Node\n')],
    [5, 'a third job', text + '  extra:\n    runs-on: ubuntu-latest\n'],
    [5, 'a job outside the fork', swap("    if: github.repository == 'Rexoflex/Spixi'   # the fork only", '    # the fork only')],
    [5, 'a checkout that keeps its token', swap('        persist-credentials: false\n', '')],
    [6, 'a secret', echo('echo "${{ secrets.X }}"')],
    [6, 'a token in a comment of a run block', echo("# ${{ github['token'] }}")],
    [7, 'one more package', swap('      run: npm ci\n', '      run: npm ci left-pad\n')],
    [7, 'a download', echo('curl https://example.org')],
    [8, 'a step that may fail', swap('      id: smoke\n', '      id: smoke\n      continue-on-error: true\n')],
    [9, 'a step gone', swap('    - name: Gate - build-locales --check\n      id: gate_locales\n', '')],
  ]) {
    const red = Object.entries(rows(broken)).filter(([name, good]) => !good && (row === 1 || name !== names[0])).map(([name]) => name);
    ok(same(red, [names[row - 1]]), 'CI BREAK ' + what + ' → row ' + row + ' alone is red — ' + JSON.stringify(red));
  }
}

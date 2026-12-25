/* revfix2 — runs the REAL Spixi/Utils/SpixiContentPage.KeyCover.cs, one platform arm after the other, over the stand-ins in keycover/Fakes.cs. By hand
 * (the CSH harness has no platform arm): node scripts/pins-revfix2/keycover-run.mjs [--utils <dir>]. Exit 1 on a red row or a build error in an arm.
 * LIMIT: it proves the file's logic; that WinUI, Android and UIKit behave like the stand-ins is read in their sources and shown by the walk. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), i = process.argv.indexOf('--utils');
const utils = resolve(i > 0 ? process.argv[i + 1] : join(here, '..', '..', 'Spixi', 'Utils'));
let bad = 0;
for (const plat of ['WINDOWS', 'ANDROID', 'APPLE']) {
  const dir = mkdtempSync(join(tmpdir(), 'keycover-'));
  cpSync(join(here, 'keycover'), dir, { recursive: true });
  const r = spawnSync('dotnet', ['run', '--project', dir, '-p:Plat=' + plat, '-p:SpixiUtils=' + utils], { encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  const lines = out.split('\n').filter((l) => /RED|KEYCOVER|error|Unhandled/.test(l)).slice(0, 8);
  console.log(plat + '\n' + lines.join('\n'));
  if (r.status !== 0 || !/KEYCOVER pass=21 fail=0/.test(out)) bad++;
  rmSync(dir, { recursive: true, force: true });
}
process.exit(bad ? 1 : 0);

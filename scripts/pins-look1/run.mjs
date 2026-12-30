/* look1 — PhoneFont.cs (the app's own text) RUN over a small model of Android, by hand (it needs the .NET SDK; the pins of the smoke are a-font.mjs and b-welcome.mjs):
 *   node scripts/pins-look1/run.mjs [--root <tree>]        exit 0 = every line is ok
 * The model (phone/Model.cs) has the signatures of Mono.Android, so this is a compile check of the calls too. Four words of the file are changed for the run: the one field is not
 * private and not readonly (each case is a new life of the process), and the version of Android is the model's.
 * LIMITS: it is not Android, not the app build and not a phone: what a phone names, which file it gives and what a WebView paints are for the walk. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const root = resolve(args[0] === '--root' ? args[1] : join(here, '..', '..'));
const work = mkdtempSync(join(tmpdir(), 'look1-'));
process.on('exit', () => { try { rmSync(work, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
cpSync(join(here, 'phone'), work, { recursive: true });
mkdirSync(join(work, 'gen'));
let text = readFileSync(join(root, 'Spixi/Platforms/Android/PhoneFont.cs'), 'utf8').replace(/^\ufeff/, '');
for (const [was, now] of [['private static readonly Lazy<string> block', 'internal static Lazy<string> block'], ['OperatingSystem.IsAndroidVersionAtLeast(31)', '31 <= Phone.Sdk'], ['OperatingSystem.IsAndroidVersionAtLeast(35)', '35 <= Phone.Sdk']]) {
  if (text.split(was).length !== 2) throw new Error('not one time: ' + was);
  text = text.replace(was, now);
}
writeFileSync(join(work, 'gen', 'PhoneFont.cs'), text);
/* two times: as a test build (the log says why, the first page has the probe) and as a store build (neither) */
let good = 0;
for (const dev of ['SPIXI_DEV_COEXIST', 'STORE']) {
  const r = spawnSync('dotnet', ['run', '--project', work, '-c', 'Release', '-p:SpixiRoot=' + root, '-p:Dev=' + dev], { encoding: 'utf8', cwd: work, maxBuffer: 1 << 28 });
  console.log(dev + '\n' + [...new Set((r.stdout + r.stderr).split('\n').filter((l) => /(?:^(?:ok|RED|RESULT)\b)|(?:error)|(?:warning (?!CA1416))/.test(l)))].slice(0, 40).join('\n'));
  if (r.status === 0 && /^RESULT red=0$/m.test(r.stdout)) good++;
}
process.exitCode = good === 2 ? 0 : 1;

/* The cache of the photos (Utils.imageToDataUri), compiled and run: BY HAND, not a pin and not in the smoke; it needs the .NET SDK.
 *   node scripts/pins-onerow1/cache-run.mjs [--root <tree>]
 * The code between the first field of the cache and the end of the method is cut out of Spixi/Utils/Utils.cs and runs over real files:
 *   200 contacts walked two times in the same order (the chats, then the directory): every photo of the second walk comes from the cache · above the
 *   limit of entries the OLDEST goes and the others stay · above the limit of characters too · a file with a new time or another length is read again · a picture above the limit
 *   of characters is not kept · a marker, an
 *   address of the web, an empty text and a file that is not there pass through.
 * A hit is seen by the object: the cache gives the same string object back, a read makes a new one. */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const at = process.argv.indexOf('--root'), root = at > 0 ? process.argv[at + 1] : resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = readFileSync(join(root, 'Spixi/Utils/Utils.cs'), 'utf8').replace(/\r\n/g, '\n');
const a = src.indexOf('        private const int ImageUriCacheMax'), b = src.indexOf('        public static string amountToHumanFormatString');
if (a < 0 || b < a) { console.error('cache-run: the cache was not found in Utils.cs'); process.exit(2); }
const dir = mkdtempSync(join(tmpdir(), 'onerow1-cache-')); process.on('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
writeFileSync(join(dir, 'run.csproj'), '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net$(BundledNETCoreAppTargetFrameworkVersion)</TargetFramework><Nullable>enable</Nullable></PropertyGroup></Project>');
writeFileSync(join(dir, 'nuget.config'), '<configuration><packageSources><clear /></packageSources></configuration>');
writeFileSync(join(dir, 'Cut.cs'), 'using System; using System.Collections.Concurrent; using System.Collections.Generic; using System.IO; using System.Linq;\npublic static class Cut {\n' + src.slice(a, b) + '\n  public static int count => imageUriCache.Count; public static long chars => imageUriCache.Values.Sum(e => (long)e.uri.Length); public static int max => ImageUriCacheMax; public static long maxChars => ImageUriCacheChars;\n}\n');
writeFileSync(join(dir, 'Program.cs'), `using System; using System.IO; using System.Linq;
int fail = 0; void ok(bool c, string n) { Console.WriteLine((c ? "  ✓ " : "  ✗ ") + n); if (!c) fail++; }
string d = Path.Combine(AppContext.BaseDirectory, "photos"); Directory.CreateDirectory(d);
string make(string n, int bytes) { string p = Path.Combine(d, n + "_128.jpg"); byte[] x = new byte[bytes]; new Random(n.GetHashCode()).NextBytes(x); File.WriteAllBytes(p, x); return p; }
string uri(string p) => Cut.imageToDataUri(p);
string[] people = Enumerable.Range(0, 200).Select(i => make("p" + i, 12000)).ToArray();
string[] first = people.Select(uri).ToArray(), second = people.Select(p => uri(p + "?t=7")).ToArray();
ok(first.Zip(second, ReferenceEquals).Count(x => x) == 200, "200 contacts: the second walk reads no file (" + first.Zip(second, ReferenceEquals).Count(x => x) + " hits)");
ok(first.All(u => u.StartsWith("data:image/jpeg;base64,")), "the photo as a data URI");
Cut.dropImageUris();
string[] many = Enumerable.Range(0, Cut.max + 3).Select(i => make("m" + i, 30)).ToArray();
string[] m1 = many.Select(uri).ToArray();
ok(Cut.count == Cut.max, "at the limit of entries: " + Cut.count);
ok(ReferenceEquals(uri(many[3]), m1[3]) && ReferenceEquals(uri(many[^1]), m1[^1]) && !ReferenceEquals(uri(many[0]), m1[0]), "the oldest three went, the others stay");
Cut.dropImageUris();
string[] big = Enumerable.Range(0, 20).Select(i => make("b" + i, 480000)).ToArray();
string[] b1 = big.Select(uri).ToArray();
ok(Cut.chars <= Cut.maxChars && Cut.maxChars <= 16000000 && Cut.count >= 10 && ReferenceEquals(uri(big[^1]), b1[^1]), "at the limit of characters: " + Cut.count + " entries, " + Cut.chars);
DateTime same = File.GetLastWriteTimeUtc(big[^2]); File.WriteAllBytes(big[^2], new byte[] { 1, 2, 3 }); File.SetLastWriteTimeUtc(big[^2], same);
ok(uri(big[^2]) == "data:image/jpeg;base64,AQID", "a file with the same time and another length is read again");
int held = Cut.count; string giant = make("giant", 7000000);
ok(uri(giant).Length > Cut.maxChars && Cut.count == held, "one picture above the limit of characters pushes nothing out");
File.WriteAllBytes(big[^1], new byte[] { 1, 2, 3 }); File.SetLastWriteTimeUtc(big[^1], DateTime.UtcNow.AddSeconds(5));
ok(uri(big[^1]) == "data:image/jpeg;base64,AQID", "a file with a new time is read again");
ok(uri("") == "" && uri("img/spixiavatar.png") == "img/spixiavatar.png" && uri("https://x/y.png") == "https://x/y.png" && uri(Path.Combine(d, "gone.jpg")) == Path.Combine(d, "gone.jpg"), "what is no photo file passes through");
Console.WriteLine("CACHE " + (fail == 0 ? "OK" : "FAILED " + fail)); return fail;`);
const r = spawnSync('dotnet', ['run', '--project', dir], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 26 });
console.log((r.stdout || '') + (r.status ? r.stderr || '' : '')); process.exit(/^CACHE OK$/m.test(r.stdout || '') ? 0 : 1);

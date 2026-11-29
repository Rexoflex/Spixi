/* token-equal — do two revisions hold the same CODE TOKENS in every changed app C# file?
 *
 *   node scripts/quality/token-equal.mjs [--repo <dir>] --base <rev> --head <rev> [--rename-map <file>] [--js]
 *   node scripts/quality/token-equal.mjs --tokens <file>          (the token list of one file, for a look by hand)
 *
 * For a comment-only commit (or a rename commit with its map) this is the proof that no code token changed: each changed
 * app C# file (isAppCs of scripts/size-lib.mjs) is lexed on both sides by the C# compiler's own lexer (Roslyn, the small
 * project scripts/quality/tokeq/), comments and white space dropped, and the two token streams are compared.
 * --js adds the hand-written page scripts: every changed src/**.js / .mjs file, lexed by acorn's parser (it comes with the
 * pinned eslint), comments dropped; both sides in the base's goal (module or script); a line break before a token is part
 * of the token (automatic semicolon insertion reads it, so a JS line reflow is a difference). The rename map does not apply
 * to JS.
 *
 * The rename map (JSON): {"identifiers": {"OldName": "NewName", …}, "files": {"old/path.cs": "new/path.cs", …}}
 *   identifiers: every base identifier token whose bound name is a key is read as its value (also inside inactive #if branches,
 *     interpolation holes and #if conditions); nothing else may differ. A name inside a string literal is NOT renamed.
 *   files: the old path (deleted in head) is compared with the new path (added in head); a pairing comes only from the map
 *     (git's rename detection, -M, only labels a rename the map does not name, as a difference). A mapped C# rename that
 *     makes the name a generated-code name for the compiler (*.g.cs, *.designer.cs …) or stops it being one is a difference.
 *   The identifiers are matched by the name the compiler binds (escapes decoded, format characters and `@` removed); they
 *     must be one to one, with no chain or swap (a target that is also a key), no duplicate JSON key, and no name the
 *     language binds by pattern (GetEnumerator, Dispose, Add, Select, Deconstruct, ToString, AppendFormatted …): those
 *     are exit 2. The map also renames identifiers in #if conditions and #pragma warning lists.
 *   WHAT A MAP RUN PROVES: lexical equality modulo the map (the comparison above), nothing more. Whether every name still
 *     binds to the same declaration is proven by the compiles of every target platform (the Windows job of redesign-ci,
 *     apple-compile, the Android BUILD row), not by this tool. Two best-effort binding checks run beside it, each a
 *     difference row (exit 1): CAPTURE — a target already names something in the BASE tree; LEFTOVER — a key still names
 *     something in the HEAD tree outside the compared files (an old name left in a file that only one platform compiles).
 *     They read every .cs file of the tree (any path) in every view, every Spixi/**.xaml (by BOM, character references
 *     decoded) and the Android resource names (Spixi/Platforms/Android/Resources/: file names and the words of its
 *     .xml files); a name and its "…Attribute" form count together. A binding channel they do not read is outside the
 *     claim (see the limits).
 *   A mapped C# file rename that changes the platform folders of the path (Android, iOS, MacCatalyst, Windows) or
 *     moves it into or out of a folder the build skips (the project's own bin/ or obj/, a dot folder) is a difference: other targets would
 *     compile it. A rename does not see a build file that names the path itself (Spixi.csproj adds
 *     Platforms/iOS/iOSWebViewHandler.cs to the Mac build by name; scripts/csh/csh.csproj lists app files): the build
 *     or CSH fails loudly there. An attribute class used as `[Foo]` needs both forms in the map (FooAttribute and Foo).
 *     The XAML words include XML comments: an old name left in a XAML comment is a LEFTOVER (strict).
 *
 * Exit: 0 = every changed file of the compared kinds has equal tokens · 1 = a difference (printed as file:line of the
 * first differing token on each side), a new file, a deleted file, a rename outside the map, or a changed file that is not
 * a regular file · 2 = usage, git, build or lexer error (never a pass).
 *
 * WHAT IT PROVES: lexical equality — the compiler reads the same tokens on both sides, in every #if branch (the text of an
 * inactive branch is lexed too, so a code token changed inside `#if ANDROID` or an `#else` is a difference), with the
 * directives and their conditions as tokens, and in every configuration of the symbols the file's #if / #elif lines name
 * (each subset lexed by the compiler's preprocessor; a DIFF row names the view: [no symbols, every branch] or
 * [symbols: A B]).
 * WHAT IT DOES NOT PROVE: that a comment says a true thing; that a file outside the compared kinds did not change (they are
 * counted as "not compared"; the ones under Spixi/, every .cs and the build files are named — compiled C# outside isAppCs,
 * as Spixi/Platforms/MacCatalyst/RocksDbSharp/** and Spixi-PushService/**, is named, not compared); the files the compiler
 * reads are the CHECKED-OUT files, and this tool compares the committed blobs (a .gitattributes eol / ident / filter /
 * working-tree-encoding rule can make them differ: a changed .gitattributes is named); that a rename is safe where the
 * binding checks cannot see: a name declared OUTSIDE the repository (Ixian-Core, the framework, XAML-generated members,
 * inherited members a base type calls by name), a name bound through a file kind they do not read — a map target must be
 * a new name, and the compiles of every platform are the proof;
 * names bound by a string at run time (XAML bindings, nameof / CallerMemberName values, reflection, JSON, `dynamic`
 * members, enum / record / anonymous-type ToString output); a mapped FILE rename changes [CallerFilePath] values, the
 * metadata names of `file` types and the order of partial parts; that the compiled program is byte-equal where the
 * compiler puts source text or line numbers into it ([CallerArgumentExpression], [CallerLineNumber], #line, stack-trace
 * lines); --base equal to --head is exit 2;
 * that the Roslyn of this SDK lexes every future syntax like the compiler of another SDK (the version is printed); acorn is
 * not the WebView's JS engine (a token acorn reads differently from the engine is out of reach).
 * Every result names the compiler: the head line and the RESULT line carry the Roslyn version (and acorn's with --js);
 * --tokens writes it to stderr. The lexer is the Roslyn of the installed .NET SDK (Damir's ruling, DECISIONS 2181): two
 * machines with different SDK versions lex with different compiler versions, so a proof is quoted with its version.
 * Needs: git and a .NET 8+ SDK on the PATH (TOKEQ_DOTNET names another dotnet). The lexer is built once per source hash
 * into the user's cache folder (never into the tree) and reused. */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync, copyFileSync, realpathSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isAppCs } from '../size-lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const TOOL_DIR = join(HERE, 'tokeq');
const TOOL_FILES = ['Program.cs', 'tokeq.csproj', 'nuget.config'];
const USAGE = 'usage: node scripts/quality/token-equal.mjs [--repo <dir>] --base <rev> --head <rev> [--rename-map <file>] [--js]\n' +
  '       node scripts/quality/token-equal.mjs --tokens <file>';

class UsageError extends Error {}
class ToolError extends Error {}

export const isPageJs = (p) => p.startsWith('src/') && /\.(js|mjs)$/i.test(p);

/* one line of output must not carry a control character of the file (a path or a token text from the tree) */
const clean = (s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]|\p{Cf}/gu, (c) => { const cp = c.codePointAt(0); return cp > 0xffff ? '\\u{' + cp.toString(16).toUpperCase() + '}' : '\\u' + cp.toString(16).toUpperCase().padStart(4, '0'); });
/* a token text for a person: JSON, cut at 60 characters, and every format character (U+200D, U+202E, …: invisible or
 * reordering) written as \\uXXXX so that it shows */
const show = (t) => clean(t.length > 60 ? JSON.stringify(t.slice(0, 57) + '…') : JSON.stringify(t));

function parseArgs(argv) {
  const o = { repo: '.', base: null, head: null, map: null, js: false, tokens: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => {
      const v = argv[++i];
      if (v === undefined || v === '' || v.startsWith('--')) throw new UsageError(a + ' needs a value');
      return v;
    };
    if (a === '--repo') { o.repo = val(); o.repoGiven = true; }
    else if (a === '--base') o.base = val();
    else if (a === '--head') o.head = val();
    else if (a === '--rename-map') o.map = val();
    else if (a === '--tokens') o.tokens = val();
    else if (a === '--js') o.js = true;
    else throw new UsageError('unknown argument: ' + clean(a));
  }
  if (o.tokens !== null) {
    if (o.base || o.head || o.map || o.js || o.repoGiven) throw new UsageError('--tokens takes no other argument');
    return o;
  }
  if (!o.base || !o.head) throw new UsageError('give --base and --head');
  return o;
}

// ─────────────────────────────── git ───────────────────────────────

/* the environment of every git call: no variable that points git at another repository, index, object store or config
 * (GIT_DIR, GIT_WORK_TREE, GIT_CONFIG_PARAMETERS …), no replace refs (a local refs/replace could fake a blob) */
const GIT_ENV = (() => {
  const env = {};
  for (const [k, v] of Object.entries(process.env)) if (!/^GIT_/i.test(k)) env[k] = v;
  return { ...env, GIT_ATTR_NOSYSTEM: '1', GIT_CONFIG_NOSYSTEM: '1', GIT_NO_REPLACE_OBJECTS: '1', LC_ALL: 'C' };
})();

function git(repo, args, encoding = 'utf8') {
  const r = spawnSync('git', ['-C', repo, '-c', 'core.quotepath=false', ...args], {
    encoding, maxBuffer: 1024 * 1024 * 1024, env: GIT_ENV,
  });
  if (r.error) throw new ToolError('git: ' + r.error.message);
  if (r.status !== 0) throw new ToolError('git ' + args.slice(0, 2).join(' ') + ': ' + clean(String(r.stderr || '').trim().split('\n')[0]));
  return r.stdout;
}

function resolveRev(repo, rev) {
  if (/^-/.test(rev)) throw new UsageError('a revision cannot start with "-"');
  try { return git(repo, ['rev-parse', '--verify', '--quiet', '--end-of-options', rev + '^{commit}']).trim(); } catch (e) {
    if (/not a git repository/.test(e.message)) throw e;
    throw new ToolError('not a commit: ' + clean(rev));
  }
}

/* git diff --raw -z (with -M when `renames`): [{ status, oldMode, newMode, oldSha, newSha, path, from }] */
export function rawDiff(repo, base, head, renames) {
  // --no-relative: a diff.relative setting must not cut the diff to a subfolder. The output is read as bytes: a path that
  // is not valid UTF-8 is an error (two such paths could decode to the same text and hide one file).
  // --no-abbrev: full object ids (an abbreviated id is resolved as a ref name first, and a ref can carry that name)
  const raw = git(repo, ['diff', '--raw', '-z', '--no-abbrev', '--no-relative', renames ? '-M' : '--no-renames', '--no-color', '--no-ext-diff', '--no-textconv', '--ignore-submodules=none', base, head, '--'], 'buffer');
  let out;
  try { out = new TextDecoder('utf-8', { fatal: true }).decode(raw); } catch { throw new ToolError('git diff: a changed path is not valid UTF-8'); }
  const parts = out.split('\0');
  const list = [];
  for (let i = 0; i < parts.length - 1;) {
    const meta = parts[i++];
    const m = /^:(\d{6}) (\d{6}) ([0-9a-f]{40}(?:[0-9a-f]{24})?) ([0-9a-f]{40}(?:[0-9a-f]{24})?) ([A-Z])(\d*)$/.exec(meta);
    if (!m) throw new ToolError('git diff --raw: a line this tool cannot read: ' + clean(meta));
    const status = m[5];
    const e = { status, oldMode: m[1], newMode: m[2], oldSha: m[3], newSha: m[4] };
    if (status === 'R' || status === 'C') { e.from = parts[i++]; e.path = parts[i++]; } else e.path = parts[i++];
    if (e.path === undefined || (e.from === undefined && (status === 'R' || status === 'C'))) throw new ToolError('git diff --raw: a cut line');
    list.push(e);
  }
  const seen = new Set();
  for (const e of list) { if (seen.has(e.path)) throw new ToolError('git diff: a path is listed twice: ' + clean(e.path)); seen.add(e.path); }
  return list;
}

// ─────────────────────────────── the map ───────────────────────────────

function readMap(file) {
  let m;
  try { m = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { throw new UsageError('--rename-map: ' + clean(e.message)); }
  if (!m || typeof m !== 'object' || Array.isArray(m)) throw new UsageError('--rename-map: not a JSON object');
  for (const k of Object.keys(m)) if (k !== 'identifiers' && k !== 'files') throw new UsageError('--rename-map: unknown key ' + clean(k));
  const files = m.files === undefined ? {} : m.files;
  if (!files || typeof files !== 'object' || Array.isArray(files)) throw new UsageError('--rename-map: "files" is not an object');
  const targets = new Set();
  for (const [from, to] of Object.entries(files)) {
    if (typeof to !== 'string' || !to || !from || from === to) throw new UsageError('--rename-map: a bad file entry ' + clean(from));
    if (targets.has(to)) throw new UsageError('--rename-map: two files map to ' + clean(to));
    targets.add(to);
  }
  if (m.identifiers !== undefined && (typeof m.identifiers !== 'object' || m.identifiers === null || Array.isArray(m.identifiers))) throw new UsageError('--rename-map: "identifiers" is not an object');
  const identifiers = m.identifiers === undefined ? {} : m.identifiers;
  return { files, identifiers, path: resolve(file) };
}

// ─────────────────────────────── the C# lexer ───────────────────────────────

const dotnet = () => process.env.TOKEQ_DOTNET || 'dotnet';
const DOTNET_ENV = () => ({ ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1', DOTNET_SKIP_FIRST_TIME_EXPERIENCE: '1', DOTNET_GENERATE_ASPNET_CERTIFICATE: 'false' });

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1024 * 1024 * 1024, env: DOTNET_ENV(), ...opts });
  if (r.error) throw new ToolError(cmd + ': ' + r.error.message);
  return r;
}

/* the built lexer: <user cache>/spixi-tokeq/<hash of the sources and the SDK version>/out/tokeq.dll; built once, reused.
 * The user's own cache folder (XDG_CACHE_HOME or ~/.cache), not the shared temp folder: another user of the machine cannot
 * put a dll there under the expected name. */
export function buildLexer() {
  const cache = join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'spixi-tokeq');
  mkdirSync(cache, { recursive: true, mode: 0o700 });
  if (process.platform !== 'win32') {
    // the cache must be ours and closed to others (XDG_CACHE_HOME may point anywhere); else a foreign dll could run here
    const st = lstatSync(cache);
    if (!st.isDirectory() || (typeof process.getuid === 'function' && st.uid !== process.getuid()) || (st.mode & 0o022) !== 0)
      throw new ToolError('the lexer cache ' + cache + ' is not a folder of this user closed to others (mode ' + (st.mode & 0o777).toString(8) + ')');
  }
  // the SDK version as the build sees it (the build runs below the cache folder, so a global.json of the caller's
  // folder does not count)
  const v = run(dotnet(), ['--version'], { cwd: cache });
  if (v.status !== 0) throw new ToolError('dotnet --version: ' + clean(String(v.stderr || v.stdout).trim()));
  const h = createHash('sha256').update(v.stdout.trim());
  for (const f of TOOL_FILES) h.update('\0' + f + '\0').update(readFileSync(join(TOOL_DIR, f)));
  const dir = join(cache, h.digest('hex').slice(0, 16));
  const dll = join(dir, 'out', 'tokeq.dll');
  if (existsSync(dll)) return dll;
  if (existsSync(dir) && !existsSync(dll)) rmSync(dir, { recursive: true, force: true });   // a broken entry of our own cache: build again
  if (existsSync(dll)) return dll;   // another run finished it meanwhile
  const work = mkdtempSync(dir + '.build-');
  try {
    for (const f of TOOL_FILES) copyFileSync(join(TOOL_DIR, f), join(work, f));
    const b = run(dotnet(), ['build', join(work, 'tokeq.csproj'), '-c', 'Release', '-o', join(work, 'out'), '--nologo', '-v', 'quiet'], { cwd: work });
    if (b.status !== 0 || !existsSync(join(work, 'out', 'tokeq.dll'))) throw new ToolError('the lexer build failed: ' + clean((b.stdout + b.stderr).trim().split('\n').filter((l) => /error/i.test(l)).slice(0, 3).join(' | ') || 'exit ' + b.status));
    try { renameSync(work, dir); } catch { if (!existsSync(dll)) throw new ToolError('the lexer build could not be moved to ' + dir); }
  } finally {
    if (existsSync(work)) rmSync(work, { recursive: true, force: true });
  }
  return dll;
}

function lexer(dll, args) {
  const r = run(dotnet(), [dll, ...args]);
  if (r.status !== 0) throw new ToolError('the lexer: ' + clean(String(r.stderr || '').trim().split('\n')[0] || 'exit ' + r.status));
  return r.stdout;
}

// ─────────────────────────────── the JS lexer ───────────────────────────────

let acornMod = null;
async function acorn() {
  if (acornMod) return acornMod;
  // only the tool's own install (never the node_modules of the repository under check)
  const p = join(HERE, '..', '..', 'node_modules', 'acorn', 'dist', 'acorn.mjs');
  if (!existsSync(p)) throw new ToolError('acorn is not installed (run npm ci)');
  acornMod = await import(pathToFileURL(p).href);
  return acornMod;
}

/* The tokens of a page script, by acorn's parser (it drives the tokenizer, so a regex and a division are told apart by the
 * grammar). `goal` = 'module' or 'script'; null = the goal of the file: module for .mjs, else module if it parses as one,
 * else script. Both sides of a pair use the BASE's goal (an HTML-like comment `<!--` is a comment only in a script). A
 * token's kind (but the first one's) ends in "+nl" when a line terminator stands before it (in white space or inside a comment): automatic
 * semicolon insertion reads that (`return /* … ⏎ … *\/ x` returns undefined). → { goal, toks } */
export function jsTokens(ac, text, goal, path = '') {
  const body = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const goals = goal ? [goal] : /\.mjs$/i.test(path) ? ['module'] : ['module', 'script'];
  let last;
  for (const sourceType of goals) {
    try {
      const toks = [];
      let prevEnd = 0;
      ac.parse(body, { ecmaVersion: 'latest', sourceType, allowHashBang: true, locations: true, allowReturnOutsideFunction: sourceType === 'script',
        onToken: (t) => {
          // (the first token has no token before it: no semicolon can be inserted there, so a header comment is free)
          const nl = toks.length > 0 && /[\n\r\u2028\u2029]/.test(body.slice(prevEnd, t.start));
          prevEnd = t.end;
          if (t.type.label !== 'eof') toks.push({ kind: t.type.label + (nl ? '+nl' : ''), text: body.slice(t.start, t.end), line: t.loc.start.line });
        } });
      return { goal: sourceType, toks };
    } catch (e) { last = e; }
  }
  if (goal) return { goal, toks: null, error: clean(last && last.message) };
  throw new ToolError('acorn cannot read the file: ' + clean(last && last.message));
}

function firstDiff(b, h) {
  let i = 0;
  while (i < b.length && i < h.length && b[i].kind === h[i].kind && b[i].text === h[i].text) i++;
  if (i === b.length && i === h.length) return null;
  return { index: i, base: b[i] || null, head: h[i] || null };
}

// ─────────────────────────────── the check ───────────────────────────────

const REGULAR = new Set(['100644', '100755']);

/* a text file by its BOM (UTF-8, UTF-16 LE / BE; none = UTF-8), strictly: a bad byte, a NUL character or a UTF-32 BOM
 * is an error (exit 2), never a skipped file */
export function decodeText(buf, path) {
  try {
    if ((buf[0] === 0xff && buf[1] === 0xfe && buf[2] === 0 && buf[3] === 0) || (buf[0] === 0 && buf[1] === 0 && buf[2] === 0xfe && buf[3] === 0xff)) throw new Error('a UTF-32 byte order mark');
    let t;
    if (buf[0] === 0xff && buf[1] === 0xfe) t = new TextDecoder('utf-16le', { fatal: true }).decode(buf.subarray(2));
    else if (buf[0] === 0xfe && buf[1] === 0xff) t = new TextDecoder('utf-16be', { fatal: true }).decode(buf.subarray(2));
    else t = new TextDecoder('utf-8', { fatal: true }).decode(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf ? buf.subarray(3) : buf);
    if (t.includes('\0')) throw new Error('a NUL character');
    return t;
  } catch (e) { throw new ToolError(clean(path) + ' is not text this tool can read (' + clean(e.message) + ')'); }
}

/* the platform folder parts of a path (Spixi.csproj compiles **\\Android\\**, **\\iOS\\**, **\\MacCatalyst\\**, **\\Windows\\**
 * only for their own target), any letter case, sorted */
export const platformParts = (p) => [...new Set(p.toLowerCase().split('/').slice(0, -1).filter((x) => ['android', 'ios', 'maccatalyst', 'windows', 'tizen'].includes(x)))].sort().join(',');

/* a folder of the path that the SDK's default globs skip: the project's OWN bin/ and obj/ (BaseOutputPath,
 * BaseIntermediateOutputPath: the first folder under the project folder, here the first folder of the repository such as
 * Spixi/ — a nested Spixi/Sub/bin/ IS compiled), any letter case, and a folder whose name starts with a dot, at any depth */
export const skippedFolder = (p) => {
  const dirs = p.split('/').slice(0, -1);
  return (dirs.length >= 2 && /^(bin|obj)$/i.test(dirs[1])) || dirs.some((x) => x.startsWith('.'));
};

/* the file names the C# compiler treats as generated code (GeneratedCodeUtilities.IsGeneratedCodeFile: nullable context
 * off): TemporaryGeneratedFile_* and *.designer.cs, *.generated.cs, *.g.cs, *.g.i.cs, any letter case */
export const generatedName = (p) => {
  const f = p.split('/').pop().toLowerCase();
  return f.startsWith('temporarygeneratedfile_') || /\.(designer|generated|g|g\.i)\.cs$/.test(f);
};

/** → { base, head, roslyn, acorn, rows: [{ path, from?, kind, verdict, text | diff }], notCompared, otherSpixi, notes, pass } ; throws on errors */
export async function runCheck({ repo: repoArg, base, head, map: mapFile, js }) {
  // git runs in --repo itself (not in a top level that a core.worktree setting could point elsewhere); --no-relative keeps
  // a diff.relative setting from cutting the diff to that folder
  const repo = repoArg;
  try { git(repo, ['rev-parse', '--git-dir']); } catch (e) { throw new ToolError('--repo: not a git repository: ' + clean(repoArg)); }
  const baseSha = resolveRev(repo, base);
  const headSha = resolveRev(repo, head);
  if (baseSha === headSha) throw new ToolError('--base and --head are the same commit (' + baseSha.slice(0, 12) + '): nothing would be checked');
  const map = mapFile ? readMap(mapFile) : { files: {}, identifiers: {}, path: null };
  // The verdicts come from a diff WITHOUT rename detection: a path pair is compared only when the map names it (base
  // path deleted, head path added). git's rename detection (-M) only labels a new file that git sees as a rename the map
  // does not name.
  const diff = rawDiff(repo, baseSha, headSha, false);
  const gitRenamedFrom = new Map();   // head path → base path, as git -M sees it
  for (const e of rawDiff(repo, baseSha, headSha, true)) if (e.status === 'R') gitRenamedFrom.set(e.path, e.from);
  const kindOf = (p) => (isAppCs(p) ? 'cs' : js && isPageJs(p) ? 'js' : null);
  const rows = [];
  const pairs = [];   // { path, from, kind, oldSha, newSha }
  const notes = [];
  let notCompared = 0;
  const otherSpixi = [];   // changed files under Spixi/ that are not compared (a .csproj, .xaml, resource …): a look by hand
  // named for a look by hand: every changed file under Spixi/ (any letter case: a case-insensitive checkout compiles
  // spixi/X.cs too) and every .cs file that is not compared
  // and every file that changes how the compiler reads the tree: .gitattributes (eol, ident, filters, encoding at checkout),
  // .editorconfig, Directory.Build.* / Directory.Packages.props, *.csproj / *.props / *.targets, nuget.config, global.json
  const BUILD_FILE = /(^|\/)(\.gitattributes|\.editorconfig|\.globalconfig|directory\.build\.[a-z]+|directory\.packages\.props|nuget\.config|global\.json)$|\.(csproj|props|targets|shproj|projitems|nupkg)$/i;
  const skip = (...paths) => { notCompared++; for (const p of paths) if ((/^spixi\//i.test(p) || /\.cs$/i.test(p) || BUILD_FILE.test(p)) && !otherSpixi.includes(p)) otherSpixi.push(p); };
  const addRow = (r) => rows.push(r);
  const REG = (mode) => REGULAR.has(mode);
  const gone = new Map(); const added = new Map();
  for (const e of diff) { if (e.status === 'D') gone.set(e.path, e); else if (e.status === 'A') added.set(e.path, e); }
  const consumed = new Set();
  for (const [from, to] of Object.entries(map.files)) {
    if (!gone.has(from) || !added.has(to)) { notes.push('the map entry ' + from + ' → ' + to + ' is not a deletion and an addition between these revisions'); continue; }
    consumed.add(from); consumed.add(to);
    const d = gone.get(from); const a = added.get(to);
    const k = kindOf(to) || kindOf(from);
    if (!k) { skip(from, to); continue; }
    if (kindOf(to) !== kindOf(from)) { addRow({ path: to, from, kind: k, verdict: 'RENAME', text: 'the map renames it to another kind of file' }); continue; }
    if (k === 'js' && /\.mjs$/i.test(from) !== /\.mjs$/i.test(to)) { addRow({ path: to, from, kind: k, verdict: 'RENAME', text: 'a .js / .mjs rename changes how the file is loaded' }); continue; }
    if (!REG(d.oldMode) || !REG(a.newMode)) { addRow({ path: to, from, kind: k, verdict: 'MODE', text: 'not a regular file on one side' }); continue; }
    if (k === 'cs' && skippedFolder(from) !== skippedFolder(to)) { addRow({ path: to, from, kind: k, verdict: 'RENAME', text: 'the move goes ' + (skippedFolder(to) ? 'into' : 'out of') + ' a folder the build skips (bin, obj or a dot folder)' }); continue; }
    if (k === 'cs' && platformParts(from) !== platformParts(to)) { addRow({ path: to, from, kind: k, verdict: 'RENAME', text: 'the move changes the platform folders (' + (platformParts(from) || 'none') + ' → ' + (platformParts(to) || 'none') + '), so other targets compile it' }); continue; }
    if (k === 'cs' && generatedName(from) !== generatedName(to)) { addRow({ path: to, from, kind: k, verdict: 'RENAME', text: 'the new name ' + (generatedName(to) ? 'marks' : 'no longer marks') + ' the file as generated code for the compiler' }); continue; }
    pairs.push({ path: to, from, kind: k, oldSha: d.oldSha, newSha: a.newSha });
  }
  const renamedTo = new Map([...gitRenamedFrom].map(([to, from]) => [from, to]));
  for (const e of diff) {
    if (consumed.has(e.path)) continue;
    const kind = kindOf(e.path);
    if (!kind) { skip(e.path); continue; }
    if (e.status === 'A') {
      const from = gitRenamedFrom.get(e.path);
      if (from !== undefined && !consumed.has(from)) addRow({ path: e.path, from, kind, verdict: 'RENAME', text: 'renamed from ' + from + ' outside the map' });
      else addRow({ path: e.path, kind, verdict: 'NEW', text: 'a new file' });
      continue;
    }
    if (e.status === 'D') {
      const to = renamedTo.get(e.path);
      if (to !== undefined && !consumed.has(to) && kindOf(to)) continue;   // reported once, as the RENAME row of its new path
      addRow({ path: e.path, kind, verdict: 'GONE', text: 'a deleted file' });
      continue;
    }
    if (e.status !== 'M' && e.status !== 'T') { addRow({ path: e.path, kind, verdict: 'MODE', text: 'git status ' + e.status }); continue; }
    if (!REG(e.oldMode) || !REG(e.newMode)) { addRow({ path: e.path, kind, verdict: 'MODE', text: 'not a regular file on one side' }); continue; }
    pairs.push({ path: e.path, from: e.path, kind, oldSha: e.oldSha, newSha: e.newSha });
  }

  let roslyn = null; let acornVer = null;
  const cs = pairs.filter((p) => p.kind === 'cs');
  const jsPairs = pairs.filter((p) => p.kind === 'js');
  const tmp = mkdtempSync(join(tmpdir(), 'token-equal-'));
  try {
    const dll = buildLexer();
    roslyn = lexer(dll, ['version']).trim().split(' ')[1] || '?';
    if (map.path) lexer(dll, ['checkmap', map.path]);   // the identifiers are checked even when no C# file changed
    const keys = Object.keys(map.identifiers);
    const targets = Object.values(map.identifiers);
    if (targets.length) {
      // The binding checks of a rename (best effort: the compiles of every platform are the proof, DECISIONS 2183):
      // CAPTURE  a target of the map already names something in the BASE tree (the rename would merge two names);
      // LEFTOVER a key still names something in the HEAD tree (an old name left behind, e.g. in a file that only one
      //          platform compiles).
      // Read: every .cs file of the tree, any path (the app, the vendored RocksDbSharp, Spixi-PushService), every view; the
      // words of every Spixi/**.xaml (x:Name, bindings, handlers; decoded by BOM, XML character references decoded); the
      // Android resource names (file names under Spixi/Platforms/Android/Resources/ and the words of its .xml files —
      // they become members of the generated Resource class). A name and its "…Attribute" form count together.
      const scan = (sha, names, side, verdict, skipPaths) => {
        let listing;
        try { listing = new TextDecoder('utf-8', { fatal: true }).decode(git(repo, ['ls-tree', '-r', '-z', '--full-tree', sha], 'buffer')); } catch (e) { if (e instanceof ToolError) throw e; throw new ToolError('git ls-tree: a path of the ' + side + ' tree is not valid UTF-8'); }
        const tree = listing.split('\0').filter(Boolean)
          .map((l) => { const m = /^(\d{6}) (\w+) ([0-9a-f]{40}(?:[0-9a-f]{24})?)\t([\s\S]*)$/.exec(l); if (!m) throw new ToolError('git ls-tree: a line this tool cannot read'); return { mode: m[1], type: m[2], sha: m[3], path: m[4] }; })
          .filter((e) => e.type === 'blob' && !skipPaths.has(e.path));
        const forms = new Map();   // a spelled form → the map's name
        for (const n of names) { forms.set(n, n); forms.set(n + 'Attribute', n); if (/Attribute$/.test(n) && n.length > 9) forms.set(n.slice(0, -9), n); }
        const wordRe = new RegExp('(^|[^A-Za-z0-9_])(' + [...forms.keys()].join('|') + ')(?![A-Za-z0-9_])');
        const what = verdict === 'CAPTURE' ? "the map's target " : "the map's old name ";
        const list = [];
        tree.forEach((e, i) => {
          const isCs = /\.cs$/i.test(e.path);
          const isXaml = /^spixi\/[\s\S]*\.xaml$/i.test(e.path);   // [\s\S]: a path may hold a line-break character
          const isRes = /^spixi\/platforms\/android\/resources\//i.test(e.path);
          // a symbolic link anywhere under Spixi/ (also a folder link above a channel, e.g. Spixi/Platforms/Android/Resources
          // or Spixi/Views): what it points to is compiled from another path and cannot be read here
          if (e.mode === '120000' && /^spixi\//i.test(e.path)) { addRow({ path: e.path, kind: 'map', verdict, text: 'a symbolic link: the ' + side + ' file it points to cannot be read here' }); return; }
          if (!isCs && !isXaml && !isRes) return;
          // a symbolic link in any channel: what it points to cannot be read from the tree here
          if (e.mode === '120000') { addRow({ path: e.path, kind: 'map', verdict, text: 'a symbolic link: the ' + side + ' file it points to cannot be read here' }); return; }
          if (isRes) {
            const stem = e.path.split('/').pop().replace(/\..*$/, '');
            if (forms.has(stem)) { addRow({ path: e.path, kind: 'map', verdict, text: what + forms.get(stem) + ' is the name of this Android resource' }); return; }
            if (!isCs && !isXaml && !/\.xml$/i.test(e.path)) return;   // a .cs, .xaml or .xml in the folder is read below
          }
          if (isCs) { const f = join(tmp, side + i + '.cs'); writeFileSync(f, git(repo, ['cat-file', 'blob', e.sha], 'buffer')); list.push({ id: String(i), file: f, path: e.path }); return; }
          const text = decodeText(git(repo, ['cat-file', 'blob', e.sha], 'buffer'), e.path).replace(/&#x([0-9a-f]+);|&#(\d+);/gi, (m0, h, d) => String.fromCodePoint(parseInt(h || d, h ? 16 : 10)));
          const lines = text.split(/\r\n|\r|\n/);
          for (let n = 0; n < lines.length; n++) { const m = wordRe.exec(lines[n]); if (m) { addRow({ path: e.path, kind: 'map', verdict, text: what + forms.get(m[2]) + (verdict === 'CAPTURE' ? ' already stands' : ' still stands') + ' here at line ' + (n + 1) }); break; } }
        });
        if (!list.length) return;
        const lf = join(tmp, side + '-capture.jsonl');
        writeFileSync(lf, list.map((x) => JSON.stringify({ id: x.id, file: x.file })).join('\n') + '\n');
        const byId = new Map(list.map((x) => [x.id, x.path]));
        for (const l of lexer(dll, ['capture', map.path, lf, ...(verdict === 'LEFTOVER' ? ['--keys'] : [])]).split('\n').filter(Boolean)) {
          const r = JSON.parse(l);
          if (!byId.has(r.id)) throw new ToolError('the lexer answered for an unknown file');
          addRow({ path: byId.get(r.id), kind: 'map', verdict, text: what + r.name + (verdict === 'CAPTURE' ? ' already names something' : ' still names something') + ' here at line ' + r.line });
        }
      };
      scan(baseSha, targets, 'base', 'CAPTURE', new Set());
      // the compared head files too: after a complete rename they hold no key token (the comparison would differ), so a
      // key form the comparison does not map (`[Foo]` for a key FooAttribute) is still found
      scan(headSha, keys, 'head', 'LEFTOVER', new Set());
    }
    if (cs.length) {
      const lines = [];
      cs.forEach((p, i) => {
        const b = join(tmp, i + '.base'); const h = join(tmp, i + '.head');
        writeFileSync(b, git(repo, ['cat-file', 'blob', p.oldSha], 'buffer'));
        writeFileSync(h, git(repo, ['cat-file', 'blob', p.newSha], 'buffer'));
        lines.push(JSON.stringify({ id: String(i), base: b, head: h }));
      });
      const manifest = join(tmp, 'manifest.jsonl');
      writeFileSync(manifest, lines.join('\n') + '\n');
      const out = lexer(dll, ['compare', manifest, ...(map.path ? ['--map', map.path] : [])]);
      const res = out.split('\n').filter(Boolean).map((l) => JSON.parse(l));
      if (res.length !== cs.length) throw new ToolError('the lexer answered ' + res.length + ' of ' + cs.length + ' files');
      res.forEach((r, i) => {
        if (r.id !== String(i)) throw new ToolError('the lexer answered out of order');
        const p = cs[i];
        if (r.equal === true) addRow({ path: p.path, from: p.from, kind: 'cs', verdict: 'EQUAL', text: r.count + ' tokens' });
        else if (r.equal === false) addRow({ path: p.path, from: p.from, kind: 'cs', verdict: 'DIFF', diff: { base: r.base, head: r.head, view: r.view } });
        else throw new ToolError('the lexer gave no verdict for ' + p.path);
      });
    }
    if (jsPairs.length) {
      const ac = await acorn();
      acornVer = ac.version;
      for (const p of jsPairs) {
        const dec = new TextDecoder('utf-8', { fatal: true });
        let bt, ht;
        try { bt = dec.decode(git(repo, ['cat-file', 'blob', p.oldSha], 'buffer')); ht = dec.decode(git(repo, ['cat-file', 'blob', p.newSha], 'buffer')); } catch (e) { if (e instanceof ToolError) throw e; throw new ToolError(p.path + ' is not valid UTF-8'); }
        // every goal the base parses in (a classic script may also parse as a module, and the two read `<!--` differently);
        // the head must parse in each of them and give the same tokens in each
        const goals = (/\.mjs$/i.test(p.from) ? ['module'] : ['module', 'script']).map((g) => jsTokens(ac, bt, g, p.from)).filter((x) => x.toks !== null);
        if (!goals.length) throw new ToolError('acorn cannot read ' + p.from + ' in the base');
        let row = null;
        for (const b of goals) {
          const h = jsTokens(ac, ht, b.goal, p.path);
          if (h.toks === null) { row = { path: p.path, from: p.from, kind: 'js', verdict: 'DIFF', diff: { base: null, head: null, view: 'the head does not parse as a ' + b.goal + ': ' + h.error, noTokens: true } }; break; }
          const d = firstDiff(b.toks, h.toks);
          if (d !== null) { row = { path: p.path, from: p.from, kind: 'js', verdict: 'DIFF', diff: { base: d.base, head: d.head, view: b.goal } }; break; }
        }
        addRow(row || { path: p.path, from: p.from, kind: 'js', verdict: 'EQUAL', text: 'tokens equal (' + goals.map((g) => g.goal).join(', ') + ')' });
      }
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  rows.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const pass = rows.every((r) => r.verdict === 'EQUAL');
  otherSpixi.sort();
  return { base: baseSha, head: headSha, roslyn, acorn: acornVer, rows, notCompared, otherSpixi, notes, pass };
}

export function textReport(res, mapFile) {
  const out = [];
  out.push('token-equal: base ' + res.base.slice(0, 12) + ' · head ' + res.head.slice(0, 12) + ' · C# lexer Roslyn ' + res.roslyn +
    (res.acorn ? ' · JS lexer acorn ' + res.acorn : '') + ' · map ' + (mapFile ? clean(mapFile) : 'none'));
  const at = (side, p, t) => (t ? clean(p) + ':' + t.line + ' ' + show(t.text) + ' (' + t.kind + ')' : clean(p) + ': end of file');
  for (const r of res.rows) {
    const name = clean(r.from && r.from !== r.path ? r.from + ' → ' + r.path : r.path);
    if (r.verdict === 'DIFF' && r.diff.noTokens) out.push('DIFF   ' + name + ' [' + clean(r.diff.view) + ']');
    else if (r.verdict === 'DIFF') out.push('DIFF   ' + name + (r.diff.view ? ' [' + clean(r.diff.view) + ']' : '') + ' · base ' + at('base', r.from || r.path, r.diff.base) + ' · head ' + at('head', r.path, r.diff.head));
    else out.push(r.verdict.padEnd(6) + ' ' + name + ' (' + clean(r.text) + ')');
  }
  for (const n of res.notes) out.push('note: ' + clean(n));
  out.push('not compared: ' + res.notCompared + ' changed file' + (res.notCompared === 1 ? '' : 's') + ' of other kinds' +
    (res.otherSpixi.length ? ' (under Spixi/, C# or build files, look at them by hand: ' + res.otherSpixi.slice(0, 5).map(clean).join(', ') + (res.otherSpixi.length > 5 ? ', … ' + (res.otherSpixi.length - 5) + ' more' : '') + ')' : ''));
  const bad = res.rows.filter((r) => r.verdict !== 'EQUAL').length;
  // the compiler version is part of every result (Damir's ruling: the Roslyn of the installed SDK is the lexer)
  out.push((res.pass ? 'RESULT EQUAL (' + res.rows.length + ' file' + (res.rows.length === 1 ? '' : 's') + ' compared)' : 'RESULT DIFFERENT (' + bad + ' of ' + res.rows.length + ' files)') +
    ' · Roslyn ' + res.roslyn + (res.acorn ? ' · acorn ' + res.acorn : ''));
  return out.join('\n') + '\n';
}

/** The command line; returns the exit code. */
export async function main(argv) {
  let o;
  try { o = parseArgs(argv); } catch (e) { process.stderr.write('token-equal: ' + e.message + '\n' + USAGE + '\n'); return 2; }
  try {
    if (o.tokens !== null) {
      const dll = buildLexer();
      const ver = lexer(dll, ['version']).trim().split(' ')[1] || '?';   // also the byte check of the compiler copies
      process.stdout.write(lexer(dll, ['tokens', resolve(o.tokens)]));
      process.stderr.write('token-equal: the tokens of Roslyn ' + clean(ver) + '\n');   // the token list stays on stdout
      return 0;
    }
    const res = await runCheck({ repo: o.repo, base: o.base, head: o.head, map: o.map, js: o.js });
    process.stdout.write(textReport(res, o.map));
    return res.pass ? 0 : 1;
  } catch (e) {
    process.stderr.write('token-equal: ERROR ' + clean(e && e.message ? e.message : String(e)) + '\n');
    return 2;
  }
}

function invokedDirectly() {
  try { return Boolean(process.argv[1]) && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]); } catch { return false; }
}

if (invokedDirectly()) process.exitCode = await main(process.argv.slice(2));

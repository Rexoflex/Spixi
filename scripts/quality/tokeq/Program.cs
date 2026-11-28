// tokeq — the C# lexer of scripts/quality/token-equal.mjs (Roslyn: the compiler's own lexer).
//
// WHAT IT GIVES: the code-token stream of a C# file: every token the compiler's lexer reads, in source order, with
// comments and white space dropped. The preprocessor does NOT hide code from it:
//   * directives (#if, #elif, #else, #endif, #define, #region, #pragma, #nullable, #error, …) are kept as tokens, with
//     their conditions and message text;
//   * the text of every INACTIVE branch (disabled text: with no symbol defined, every #if ANDROID / IOS / MACCATALYST /
//     WINDOWS / SPIXI_DEV_COEXIST branch and every #else of a negated test) is lexed again as C# and its tokens are kept;
//   * and the file is lexed once more for every subset of the symbols its #if / #elif conditions name (to a fixed point),
//     each by the compiler's own preprocessor: a string or a comment that runs past a directive line in one configuration
//     (a verbatim string opened in an #if ANDROID branch, say) is read as that configuration reads it. A pair is equal
//     only when every view is equal; the first view that differs is reported;
//   * an interpolated string is split into its parts by the compiler's parser, so the code inside a hole is tokens (a
//     rename map can reach it) and a "/*" in a format clause stays text;
//   * documentation comments (///, /** */) are comments: dropped.
// A token is its kind and its exact text (a Unicode format character inside an identifier is in the text; an escape
// such as A is not decoded).
//
// WHAT IT DOES NOT PROVE: that the code means the same (only that the compiler reads the same tokens); that a comment
// says a true thing; that a file which is not compared did not change (token-equal.mjs chooses the files).
//
// usage:
//   tokeq version                                   → one line: the Roslyn version and the SDK compiler folder (the loaded
//                                                     copies are checked byte for byte against it)
//   tokeq tokens <file>                             → one line per token: <line>\t<kind>\t<text as JSON>
//   tokeq checkmap <map.json>                       → nothing; exit 2 when the map is not valid
//   tokeq compare <manifest.jsonl> [--map <map.json>] → one JSON line per manifest line:
//        {"id":…,"equal":true,"count":n} or
//        {"id":…,"equal":false,"view":"<no symbols, every branch | symbols: A B>","index":i,"base":{"line","kind","text"}|null,"head":{…}|null}
//      a manifest line: {"id":"…","base":"<file>","head":"<file>"}; the map: {"identifiers":{"Old":"New"},"files":{…}}
//      (this tool reads only "identifiers": every base identifier token whose text is a key becomes its value).
// exit: 0 = the command ran (equality is in the output) · 2 = a usage, file, encoding or map error (nothing is a pass).
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.Text;

internal sealed record Tok(string Kind, string Text, int Line);

internal sealed class TokeqError : Exception { public TokeqError(string m) : base(m) { } }

// One lexing pass. View 0 (Symbols = null): no symbol defined, the text of every inactive branch lexed again. A symbol view
// (Symbols = a set): exactly the compiler's view of the file with those symbols defined; inactive text is not code there
// and is dropped (view 0 holds it).
internal sealed class Pass
{
    private const int MaxDepth = 64;
    private readonly CSharpParseOptions options;
    private readonly bool relex;
    private readonly SourceText src;
    internal readonly List<Tok> List = new List<Tok>();
    internal readonly SortedSet<string> ConditionSymbols = new SortedSet<string>(StringComparer.Ordinal);

    private static readonly CSharpParseOptions Base = new CSharpParseOptions(
        LanguageVersion.Preview, DocumentationMode.Parse, SourceCodeKind.Regular, preprocessorSymbols: null);

    internal Pass(string text, IEnumerable<string>? symbols)
    {
        options = symbols == null ? Base : Base.WithPreprocessorSymbols(symbols);
        relex = symbols == null;
        src = SourceText.From(text);
        Fragment(text, 0, 0);
    }

    // Lexes `fragment`, whose first character sits at `absStart` in the whole file.
    private void Fragment(string fragment, int absStart, int depth)
    {
        if (depth > MaxDepth) throw new TokeqError("nesting deeper than " + MaxDepth);
        var toks = SyntaxFactory.ParseTokens(fragment, 0, absStart, options).ToList();
        for (int i = 0; i < toks.Count; i++)
            Token(toks[i], 0, List, depth, i + 1 < toks.Count && Glued(toks[i], toks[i + 1]));
    }

    // The lexer gives `>>`, `>>=`, `>>>`, `?.`, `?[` and `..` as single-character tokens; the parser joins two of them only
    // when no trivia stands between them (`x >> 2` is a shift, `x > > 2` is not; `List<List<int>>` and `List<List<int> >`
    // are the same). So for these pairs "nothing between" is part of the code: the first token's kind gets "+glued".
    private static bool Glued(SyntaxToken a, SyntaxToken b)
    {
        if (a.HasTrailingTrivia || b.HasLeadingTrivia) return false;
        var x = a.Kind(); var y = b.Kind();
        return (x == SyntaxKind.GreaterThanToken && (y == SyntaxKind.GreaterThanToken || y == SyntaxKind.GreaterThanEqualsToken))
            || (x == SyntaxKind.QuestionToken && (y == SyntaxKind.DotToken || y == SyntaxKind.OpenBracketToken))
            || (x == SyntaxKind.DotToken && y == SyntaxKind.DotToken);
    }

    // One token with its trivia. `shift` is added to positions (a token of a re-parsed interpolated string starts at 0).
    private void Token(SyntaxToken t, int shift, List<Tok> list, int depth, bool glued = false)
    {
        foreach (var tr in t.LeadingTrivia) Trivia(tr, shift, list, depth);
        if (!t.IsKind(SyntaxKind.EndOfFileToken))
        {
            if (t.IsKind(SyntaxKind.InterpolatedStringToken) && Interpolated(t, shift, list, depth)) { }
            else list.Add(new Tok(t.Kind().ToString() + (glued ? "+glued" : ""), t.Text, Line(t.SpanStart + shift)));
        }
        foreach (var tr in t.TrailingTrivia) Trivia(tr, shift, list, depth);
    }

    private void Trivia(SyntaxTrivia tr, int shift, List<Tok> list, int depth)
    {
        switch (tr.Kind())
        {
            case SyntaxKind.WhitespaceTrivia:
            case SyntaxKind.EndOfLineTrivia:
            case SyntaxKind.SingleLineCommentTrivia:
            case SyntaxKind.MultiLineCommentTrivia:
            case SyntaxKind.SingleLineDocumentationCommentTrivia:
            case SyntaxKind.MultiLineDocumentationCommentTrivia:
            case SyntaxKind.DocumentationCommentExteriorTrivia:
                return;
            case SyntaxKind.DisabledTextTrivia:
                if (shift != 0) throw new TokeqError("disabled text inside a re-parsed token at line " + Line(tr.SpanStart + shift));
                if (relex) Fragment(tr.ToFullString(), tr.SpanStart, depth + 1);
                return;
        }
        if (tr.HasStructure)
        {
            // a directive or skipped tokens: its tokens, with their own trivia handled the same way (a comment after
            // `#if X` is dropped; the condition is kept). The symbols of #if / #elif conditions are collected: they
            // choose the symbol views.
            var st = tr.GetStructure()!;
            ExpressionSyntaxCollect(st);
            foreach (var t in st.DescendantTokens(descendIntoTrivia: false))
                Token(t, shift, list, depth);
            return;
        }
        // any other trivia (a #region / #error message, a conflict marker, a kind this tool does not know): kept as a
        // token, so a change in it is a difference — never silently dropped
        list.Add(new Tok(tr.Kind().ToString(), tr.ToFullString(), Line(tr.SpanStart + shift)));
    }

    private void ExpressionSyntaxCollect(SyntaxNode st)
    {
        SyntaxNode? cond = st switch
        {
            Microsoft.CodeAnalysis.CSharp.Syntax.IfDirectiveTriviaSyntax i => i.Condition,
            Microsoft.CodeAnalysis.CSharp.Syntax.ElifDirectiveTriviaSyntax e => e.Condition,
            _ => null,
        };
        if (cond == null) return;
        foreach (var t in cond.DescendantTokens())
            if (t.IsKind(SyntaxKind.IdentifierToken)) ConditionSymbols.Add(t.ValueText);
    }

    // Splits an interpolated string (also a raw one) with the compiler's parser. False = it did not parse cleanly as one
    // expression of exactly this text: the caller then keeps the whole string as one token (stricter, never weaker).
    private bool Interpolated(SyntaxToken t, int shift, List<Tok> list, int depth)
    {
        var expr = SyntaxFactory.ParseExpression(t.Text, 0, options, consumeFullText: true);
        if (expr.FullSpan.Length != t.Text.Length || expr.ContainsDiagnostics || expr.ContainsDirectives) return false;
        int at = t.SpanStart + shift;
        var parts = new List<Tok>();
        foreach (var inner in expr.DescendantTokens(descendIntoTrivia: false))
        {
            if (inner.IsKind(SyntaxKind.InterpolatedStringToken)) return false;
            Token(inner, at, parts, depth + 1);
        }
        list.AddRange(parts);
        return true;
    }

    private int Line(int pos) => src.Lines.GetLineFromPosition(Math.Min(Math.Max(pos, 0), src.Length)).LineNumber + 1;
}

internal static class Lexer
{
    // At most this many distinct condition symbols in one file pair: the views are every subset (2^n). More is an error
    // (exit 2), never a partial check. The app files name at most 5 (SpixiContentPage.cs, App.xaml.cs, SpixiLocalization.cs; e3d69266).
    internal const int MaxSymbols = 10;

    internal static List<Tok> Lex(string text) => new Pass(text, null).List;

    // The views of a pair of texts: view 0, then one view per subset of the condition symbols of both texts (the symbols
    // seen in every view, to a fixed point: a directive that only one view can see adds its symbols). The compiler's own
    // preprocessor decides each view, so a string or comment that runs past a directive line in one configuration is
    // read as that configuration reads it.
    internal static (string Name, List<Tok> Base, List<Tok> Head)? FirstDifferentView(string b, string h, Func<Tok, Tok> map, out int count)
    {
        var b0 = new Pass(b, null); var h0 = new Pass(h, null);
        var bl = b0.List.Select(map).ToList();
        count = bl.Count;
        if (!Same(bl, h0.List)) return ("no symbols, every branch", bl, h0.List);
        var syms = new SortedSet<string>(b0.ConditionSymbols, StringComparer.Ordinal);
        syms.UnionWith(h0.ConditionSymbols);
        var done = new HashSet<string>(StringComparer.Ordinal);
        while (true)
        {
            if (syms.Count > MaxSymbols) throw new TokeqError("more than " + MaxSymbols + " condition symbols: " + string.Join(" ", syms));
            var arr = syms.ToArray();
            bool grew = false;
            for (int mask = 0; mask < (1 << arr.Length); mask++)
            {
                var set = Enumerable.Range(0, arr.Length).Where(i => (mask & (1 << i)) != 0).Select(i => arr[i]).ToArray();
                string name = set.Length == 0 ? "no symbols" : string.Join(" ", set);
                if (!done.Add(name)) continue;
                var bp = new Pass(b, set); var hp = new Pass(h, set);
                var bv = bp.List.Select(map).ToList();
                if (!Same(bv, hp.List)) return ("symbols: " + name, bv, hp.List);
                int before = syms.Count;
                syms.UnionWith(bp.ConditionSymbols); syms.UnionWith(hp.ConditionSymbols);
                if (syms.Count != before) { grew = true; break; }
            }
            if (!grew) return null;
        }
    }

    internal static bool Same(List<Tok> a, List<Tok> b)
    {
        if (a.Count != b.Count) return false;
        for (int i = 0; i < a.Count; i++) if (a[i].Kind != b[i].Kind || a[i].Text != b[i].Text) return false;
        return true;
    }
}

internal static class Program
{
    private static int Main(string[] args)
    {
        try
        {
            if (args.Length == 1 && args[0] == "version") return Version();
            if (args.Length == 2 && args[0] == "tokens") return Tokens(args[1]);
            if (args.Length == 2 && args[0] == "checkmap") { ReadMap(args[1]); return 0; }
            if (args.Length >= 2 && args[0] == "compare")
            {
                string? map = null;
                if (args.Length == 4 && args[2] == "--map") map = args[3];
                else if (args.Length != 2) return Usage();
                return Compare(args[1], map);
            }
            return Usage();
        }
        catch (TokeqError e) { Console.Error.WriteLine("tokeq: " + e.Message); return 2; }
        catch (Exception e) { Console.Error.WriteLine("tokeq: " + e.GetType().Name + ": " + e.Message); return 2; }
    }

    // JSON text that a person can read (quotes and non-ASCII letters as they are); control characters stay escaped.
    private static readonly JsonSerializerOptions Readable = new JsonSerializerOptions { Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping };

    private static int Usage()
    {
        Console.Error.WriteLine("usage: tokeq version | tokeq tokens <file> | tokeq checkmap <map.json> | tokeq compare <manifest.jsonl> [--map <map.json>]");
        return 2;
    }

    // The Roslyn version and the SDK compiler folder it was built against. The two assemblies this process loaded must be
    // byte copies of the ones in that folder (the build copies them beside tokeq.dll); else exit 2.
    private static int Version()
    {
        var asm = typeof(SyntaxFactory).Assembly;
        var info = asm.GetCustomAttributes(typeof(System.Reflection.AssemblyInformationalVersionAttribute), false)
            .OfType<System.Reflection.AssemblyInformationalVersionAttribute>().FirstOrDefault()?.InformationalVersion ?? "?";
        int plus = info.IndexOf('+');
        string? dir = typeof(Program).Assembly.GetCustomAttributes(typeof(System.Reflection.AssemblyMetadataAttribute), false)
            .OfType<System.Reflection.AssemblyMetadataAttribute>().FirstOrDefault(a => a.Key == "RoslynDir")?.Value;
        if (string.IsNullOrEmpty(dir)) throw new TokeqError("the build did not record the SDK compiler folder");
        foreach (var a in new[] { asm, typeof(SyntaxNode).Assembly })
        {
            string sdkCopy = Path.Combine(dir, Path.GetFileName(a.Location));
            if (!File.Exists(sdkCopy)) throw new TokeqError("the SDK compiler folder has no " + Path.GetFileName(a.Location) + " (" + dir + ")");
            if (!File.ReadAllBytes(sdkCopy).AsSpan().SequenceEqual(File.ReadAllBytes(a.Location)))
                throw new TokeqError(Path.GetFileName(a.Location) + " is not the SDK's own copy (" + dir + ")");
        }
        Console.WriteLine("roslyn " + (plus > 0 ? info.Substring(0, plus) : info) + " " + Path.GetFullPath(dir).TrimEnd('/', '\\'));
        return 0;
    }

    private static int Tokens(string file)
    {
        var o = new StringBuilder();
        foreach (var t in Lexer.Lex(Read(file)))
            o.Append(t.Line).Append('\t').Append(t.Kind).Append('\t').Append(JsonSerializer.Serialize(t.Text, Readable)).Append('\n');
        Console.Out.Write(o.ToString());
        return 0;
    }

    private static int Compare(string manifest, string? mapFile)
    {
        var map = mapFile == null ? new Dictionary<string, string>() : ReadMap(mapFile);
        var o = new StringBuilder();
        int n = 0;
        foreach (var raw in File.ReadAllLines(manifest, new UTF8Encoding(false, true)))
        {
            if (raw.Length == 0) continue;
            n++;
            using var doc = JsonDocument.Parse(raw);
            var root = doc.RootElement;
            string id = Str(root, "id"), bFile = Str(root, "base"), hFile = Str(root, "head");
            var view = Lexer.FirstDifferentView(Read(bFile), Read(hFile), t => Rename(t, map), out int count);
            var w = new Dictionary<string, object?> { ["id"] = id };
            if (view == null) { w["equal"] = true; w["count"] = count; }
            else
            {
                var (vname, b, h) = view.Value;
                int i = 0;
                while (i < b.Count && i < h.Count && b[i].Kind == h[i].Kind && b[i].Text == h[i].Text) i++;
                w["equal"] = false; w["index"] = i; w["view"] = vname;
                w["base"] = i < b.Count ? new { line = b[i].Line, kind = b[i].Kind, text = b[i].Text } : null;
                w["head"] = i < h.Count ? new { line = h[i].Line, kind = h[i].Kind, text = h[i].Text } : null;
            }
            o.Append(JsonSerializer.Serialize(w)).Append('\n');
        }
        if (n == 0) throw new TokeqError("the manifest is empty");
        Console.Out.Write(o.ToString());
        return 0;
    }

    private static Tok Rename(Tok t, Dictionary<string, string> map)
    {
        if (t.Kind != nameof(SyntaxKind.IdentifierToken) || map.Count == 0) return t;
        if (map.TryGetValue(t.Text, out var to)) return t with { Text = to };
        if (t.Text.StartsWith('@') && map.TryGetValue(t.Text.Substring(1), out var to2)) return t with { Text = "@" + to2 };
        return t;
    }

    private static Dictionary<string, string> ReadMap(string file)
    {
        using var doc = JsonDocument.Parse(Read(file));
        var root = doc.RootElement;
        if (root.ValueKind != JsonValueKind.Object) throw new TokeqError("the map is not a JSON object");
        var map = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (var p in root.EnumerateObject())
        {
            if (p.Name == "files") continue;   // token-equal.mjs checks and uses the file renames
            if (p.Name != "identifiers") throw new TokeqError("the map has an unknown key: " + p.Name);
            if (p.Value.ValueKind != JsonValueKind.Object) throw new TokeqError("map.identifiers is not an object");
            foreach (var e in p.Value.EnumerateObject())
            {
                if (e.Value.ValueKind != JsonValueKind.String) throw new TokeqError("map.identifiers." + e.Name + " is not a string");
                string to = e.Value.GetString()!;
                if (!Ident(e.Name) || !Ident(to)) throw new TokeqError("map.identifiers: not a plain C# identifier: " + e.Name + " → " + to);
                if (e.Name == to) throw new TokeqError("map.identifiers: " + e.Name + " maps to itself");
                if (map.ContainsKey(e.Name)) throw new TokeqError("map.identifiers: " + e.Name + " is given twice");
                map[e.Name] = to;
            }
        }
        return map;
    }

    // Names with a meaning of their own that SyntaxFacts does not list as contextual keywords.
    private static readonly HashSet<string> Reserved = new HashSet<string>(StringComparer.Ordinal) { "value", "dynamic", "args", "_" };

    // A plain identifier: valid, not a keyword (reserved or contextual: `var`, `value`, `nameof` …), ASCII letters, digits and '_' only (a rename map holds type and
    // member names; a format character or an escape in a map entry would make two different names look the same).
    private static bool Ident(string s) =>
        s.Length > 0 && SyntaxFacts.IsValidIdentifier(s) && SyntaxFacts.GetKeywordKind(s) == SyntaxKind.None
        && SyntaxFacts.GetContextualKeywordKind(s) == SyntaxKind.None && !Reserved.Contains(s)
        && s.All(c => c < 128 && (char.IsLetterOrDigit(c) || c == '_'));

    private static string Str(JsonElement e, string name)
    {
        if (!e.TryGetProperty(name, out var v) || v.ValueKind != JsonValueKind.String) throw new TokeqError("manifest line without \"" + name + "\"");
        return v.GetString()!;
    }

    // Strict decoding: a byte that is not valid in the file's encoding is an error, never a replacement character (two
    // different bad bytes would otherwise read the same). BOM: UTF-8, UTF-16 LE / BE; no BOM = UTF-8. The BOM itself is
    // not a token.
    internal static string Read(string file)
    {
        byte[] b;
        try { b = File.ReadAllBytes(file); } catch (Exception e) { throw new TokeqError("cannot read " + file + ": " + e.Message); }
        try
        {
            if (b.Length >= 3 && b[0] == 0xEF && b[1] == 0xBB && b[2] == 0xBF) return new UTF8Encoding(false, true).GetString(b, 3, b.Length - 3);
            if (b.Length >= 2 && b[0] == 0xFF && b[1] == 0xFE) return new UnicodeEncoding(false, false, true).GetString(b, 2, b.Length - 2);
            if (b.Length >= 2 && b[0] == 0xFE && b[1] == 0xFF) return new UnicodeEncoding(true, false, true).GetString(b, 2, b.Length - 2);
            return new UTF8Encoding(false, true).GetString(b);
        }
        catch (DecoderFallbackException) { throw new TokeqError(file + " is not valid text in its encoding"); }
    }
}

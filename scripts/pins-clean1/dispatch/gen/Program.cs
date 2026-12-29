// gen <old file> <new file> <class name> <out dir> [<file with text constants> …] [--words <rule file that the run compiles as it is> …]
// Writes Old.cs and New.cs (the REAL onNavigating of each side; the work of each word replaced by a call that records its number), Words.cs (every
// text of the tests of both sides), Consts.cs, and bodies.txt (the work of each word, before against now, by the compiler's tokens; and every other
// member of the class).
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;

static class Gen
{
    const string Method = "onNavigating", Cancel = "e . Cancel = true ; ";
    static string Toks(IEnumerable<SyntaxToken> t) => string.Join(" ", t.Select(x => x.Text));
    static string Toks(SyntaxNode n) => Toks(n.DescendantTokens());
    static string Inner(BlockSyntax b) => Toks(b.DescendantTokens().Skip(1).SkipLast(1));

    sealed class Side
    {
        public ClassDeclarationSyntax cls = null!; public MethodDeclarationSyntax nav = null!;
        public List<(ExpressionSyntax test, BlockSyntax body)> chain = new();   // the last one is the tail (the page's own file: load): it is never replaced
    }

    static Side Read(string path, string name)
    {
        SyntaxNode root = CSharpSyntaxTree.ParseText(File.ReadAllText(path), new CSharpParseOptions(LanguageVersion.Preview)).GetRoot();
        var s = new Side { cls = root.DescendantNodes().OfType<ClassDeclarationSyntax>().Single(c => c.Identifier.Text == name) };
        s.nav = s.cls.Members.OfType<MethodDeclarationSyntax>().Single(m => m.Identifier.Text == Method);
        // the chain: the last statement of the method's own block that is an `if` with an else
        IfStatementSyntax at = s.nav.Body!.Statements.OfType<IfStatementSyntax>().LastOrDefault(i => i.Else != null) ?? throw new Exception("no else-if chain in " + Method);
        for (IfStatementSyntax? i = at; i != null; i = i.Else?.Statement as IfStatementSyntax)
        {
            if (i.Statement is not BlockSyntax b) throw new Exception("a branch without braces");
            s.chain.Add((i.Condition, b));
            if (i.Else != null && i.Else.Statement is not IfStatementSyntax) throw new Exception("the chain ends with a plain else");
        }
        return s;
    }

    static MethodDeclarationSyntax With(Side s, Func<int, string> body) { int k = 0; return s.nav.ReplaceNodes(s.chain.SkipLast(1).Select(c => (SyntaxNode)c.body), (o, _) => SyntaxFactory.ParseStatement(body(k++))); }

    static int Main(string[] a)
    {
        Side old = Read(a[0], a[2]), now = Read(a[1], a[2]); string dir = a[3]; Directory.CreateDirectory(dir);
        string usings = "using System; using System.Collections.Generic; using System.Web; using SPIXI;\n";
        File.WriteAllText(Path.Combine(dir, "Old.cs"), usings + "namespace OldSide { public partial class " + a[2] + " {\n" + With(old, n => "{ __rec(" + n + "); }").ToFullString() + "\n} }\n");
        File.WriteAllText(Path.Combine(dir, "New.cs"), usings + "namespace NewSide { public partial class " + a[2] + " {\n" + With(now, n => "{ __rec(" + n + "); }").ToFullString() + "\n} }\n");
        var words = new SortedSet<string>(StringComparer.Ordinal);
        foreach (Side s in new[] { old, now })
            foreach (var c in s.chain)
                foreach (var lit in c.test.DescendantNodes().OfType<LiteralExpressionSyntax>().Where(l => l.IsKind(SyntaxKind.StringLiteralExpression))) words.Add(lit.ToString());
        // a test can name a text constant of a real rule file (S17Rules.TopSurfacePrefix) or call its method (S17Rules.isDoneVerb): its texts are words too
        foreach (string real in a.SkipWhile(x => x != "--words").Skip(1))
            foreach (FieldDeclarationSyntax f in CSharpSyntaxTree.ParseText(File.ReadAllText(real)).GetRoot().DescendantNodes().OfType<FieldDeclarationSyntax>().Where(f => f.Modifiers.Any(SyntaxKind.ConstKeyword) && f.Declaration.Type.ToString() == "string"))
                foreach (var v in f.Declaration.Variables) if (v.Initializer?.Value is LiteralExpressionSyntax lit && lit.IsKind(SyntaxKind.StringLiteralExpression)) words.Add(lit.ToString());
        File.WriteAllText(Path.Combine(dir, "Words.cs"), "using SPIXI;\npublic static class Words { public static readonly string[] All = { " + string.Join(", ", words) + " }; public const int OldCount = " + (old.chain.Count - 1) + ", NewCount = " + (now.chain.Count - 1) + "; }\n"
            + "namespace OldSide { public partial class " + a[2] + " : PageStub { } }\nnamespace NewSide { public partial class " + a[2] + " : PageStub { } }\n"
            + "public static class Sides { public static PageStub Old() => new OldSide." + a[2] + "(); public static PageStub New() => new NewSide." + a[2] + "(); }\n");
        // the text constants of the other files that a test can name: copied with their values, so that the run needs only the values
        var consts = new StringBuilder("namespace SPIXI {\n");
        foreach (string extra in a.Skip(4).TakeWhile(x => x != "--words"))
            foreach (ClassDeclarationSyntax c in CSharpSyntaxTree.ParseText(File.ReadAllText(extra)).GetRoot().DescendantNodes().OfType<ClassDeclarationSyntax>())
            {
                var fields = c.Members.OfType<FieldDeclarationSyntax>().Where(f => f.Modifiers.Any(SyntaxKind.ConstKeyword) && f.Modifiers.Any(SyntaxKind.PublicKeyword) && f.Declaration.Type.ToString() == "string"
                    && f.Declaration.Variables.All(v => v.Initializer?.Value is LiteralExpressionSyntax)).ToList();
                if (fields.Count > 0) consts.AppendLine("public static class " + c.Identifier.Text + " { " + string.Join(" ", fields.Select(f => f.ToString())) + " }");
            }
        consts.AppendLine("}");
        File.WriteAllText(Path.Combine(dir, "Consts.cs"), consts.ToString());

        var sb = new StringBuilder(); int bad = 0;
        sb.AppendLine("## the work of each word: the branch of before against the branch of now (compiler tokens; comments and white space do not count)");
        if (old.chain.Count != now.chain.Count) { sb.AppendLine("NOT EQUAL: " + old.chain.Count + " branches before, " + now.chain.Count + " now"); bad++; }
        var methods = now.cls.Members.OfType<MethodDeclarationSyntax>().ToDictionary(m => m.Identifier.Text + "/" + m.ParameterList.Parameters.Count);
        var was = old.cls.Members.Where(m => m != old.nav).ToDictionary(Key, m => Toks(m)); var used = new HashSet<string>(); var leaves = new List<string>();
        for (int i = 0; i < Math.Min(old.chain.Count, now.chain.Count); i++)
        {
            var (test, body) = old.chain[i]; var (test2, body2) = now.chain[i]; string before = Inner(body), verdict;
            if (Toks(test) != Toks(test2)) verdict = "NOT EQUAL: the test is `" + test2 + "` now";
            else if (Inner(body2) == before) verdict = "EQUAL (in place)";
            else if (i < old.chain.Count - 1 && body2.Statements.Count == 1 && body2.Statements[0] is ExpressionStatementSyntax es && es.Expression is InvocationExpressionSyntax inv && inv.Expression is IdentifierNameSyntax id
                && inv.ArgumentList.Arguments.Count <= 1 && inv.ArgumentList.Arguments.All(x => x.NameColon == null && x.RefKindKeyword.IsKind(SyntaxKind.None))
                && methods.TryGetValue(id.Identifier.Text + "/" + inv.ArgumentList.Arguments.Count, out var m) && m.Body != null
                && !was.ContainsKey("method " + id.Identifier.Text + "/" + inv.ArgumentList.Arguments.Count) && m.ReturnType.ToString() == "void" && !m.Modifiers.Any(SyntaxKind.AsyncKeyword) && m.AttributeLists.Count == 0
                && m.ParameterList.Parameters.All(p => p.Type!.ToString() == "string" && p.Modifiers.Count == 0 && p.Default == null))
            {
                string key = id.Identifier.Text + "/" + inv.ArgumentList.Arguments.Count, after = Inner(m.Body), note = "";
                BlockSyntax was2 = body;
                // (1) the argument: `current_url` itself, or the first statement of before `string <name> = <the argument>;`, which is the parameter now
                if (inv.ArgumentList.Arguments.Count == 1 && !(inv.ArgumentList.Arguments[0].ToString() == "current_url" && m.ParameterList.Parameters[0].Identifier.Text == "current_url"))
                {
                    string name = m.ParameterList.Parameters[0].Identifier.Text, arg = Toks(inv.ArgumentList.Arguments[0].Expression);
                    StatementSyntax? first = was2.Statements.FirstOrDefault(); bool inTry = false;
                    // the cut stood as the first statement INSIDE a try and is evaluated outside it now: passed only where it cannot throw, that is
                    // `current_url.Substring("<word>".Length)` (with or without `.Trim()`) behind the test `current_url.StartsWith("<word>", StringComparison.Ordinal)`
                    if (first is TryStatementSyntax t)
                    {
                        first = t.Block.Statements.FirstOrDefault(); inTry = true;
                        var lit = test.DescendantNodes().OfType<LiteralExpressionSyntax>().Where(l => l.IsKind(SyntaxKind.StringLiteralExpression)).Select(l => l.ToString()).ToList();
                        string cut = lit.Count == 1 ? "current_url . Substring ( " + lit[0] + " . Length )" : "?";
                        if (lit.Count != 1 || Toks(test) != "current_url . StartsWith ( " + lit[0] + " , StringComparison . Ordinal )" || (arg != cut && arg != cut + " . Trim ( )")) first = null;
                    }
                    if (first is LocalDeclarationStatementSyntax d && d.Modifiers.Count == 0 && d.Declaration.Type.ToString() == "string" && d.Declaration.Variables.Count == 1 && d.Declaration.Variables[0].Identifier.Text == name
                        && d.Declaration.Variables[0].Initializer != null && Toks(d.Declaration.Variables[0].Initializer!.Value) == arg && body.DescendantTokens().Count(x => x.Text == "current_url") == arg.Split(' ').Count(x => x == "current_url"))
                    {
                        was2 = was2.RemoveNode(d, SyntaxRemoveOptions.KeepNoTrivia)!;
                        note = " — `string " + name + " = …;`, the first statement of before" + (inTry ? " (it stood inside a try: it cannot throw, the test is the ordinal start of the same word)" : "") + ", is the argument now";
                    }
                    else note = "!";
                }
                // (2) `e.Cancel = true;` as a whole statement directly before a `return;` of the branch: the method has no `e`
                var cancels = was2.DescendantNodes().OfType<ExpressionStatementSyntax>().Where(x => Toks(x) + " " == Cancel && x.Parent is BlockSyntax pb
                    && pb.Statements.IndexOf(x) + 1 < pb.Statements.Count && pb.Statements[pb.Statements.IndexOf(x) + 1] is ReturnStatementSyntax r && r.Expression == null).ToList();
                if (cancels.Count > 0) { was2 = was2.RemoveNodes(cancels, SyntaxRemoveOptions.KeepNoTrivia)!; note += " — but for " + cancels.Count + " x `e.Cancel = true;` directly before a return"; }
                bool returns = m.Body.DescendantNodes(n => !(n is AnonymousFunctionExpressionSyntax || n is LocalFunctionStatementSyntax)).OfType<ReturnStatementSyntax>().Any();
                if (returns) { leaves.Add(id.Identifier.Text); }
                verdict = !used.Add(key) ? "NOT EQUAL: " + id.Identifier.Text + " is the method of an earlier word too"
                    : note != "!" && after == Inner(was2) ? "EQUAL (" + id.Identifier.Text + ")" + note : "NOT EQUAL (" + id.Identifier.Text + ")";
            }
            else verdict = "NOT EQUAL (the branch is not the work of before, and not one call of a new void method of the page with one text argument or none)";
            if (verdict.StartsWith("NOT")) bad++;
            sb.AppendLine($"{i:00} {test}  |  {verdict}");
        }
        // a `return;` of a branch left the whole method before; now it leaves only the work of the word, and what stands behind the chain runs
        sb.AppendLine("## behind the chain");
        {
            var top = now.nav.Body!.Statements; int at = top.IndexOf(top.OfType<IfStatementSyntax>().Last(x => x.Else != null));
            string behind = Toks(top.Skip(at + 1).SelectMany(x => x.DescendantTokens()));
            BlockSyntax tail = now.chain[^1].body;
            bool onlyTailClears = now.nav.DescendantNodes().OfType<AssignmentExpressionSyntax>().Where(x => Toks(x.Left) == "e . Cancel" && Toks(x.Right) != "true").All(x => tail.Span.Contains(x.Span));
            bool noOtherE = now.nav.DescendantNodes().OfType<IdentifierNameSyntax>().Where(x => x.Identifier.Text == "e" && !tail.Span.Contains(x.Span)).All(x => x.Parent is MemberAccessExpressionSyntax ma && (ma.Name.Identifier.Text == "Url" || (ma.Name.Identifier.Text == "Cancel" && ma.Parent is AssignmentExpressionSyntax asg && asg.Left == ma && Toks(asg.Right) == "true")));
            bool fine = leaves.Count == 0 || ((behind == "" || behind + " " == Cancel) && onlyTailClears && noOtherE && Toks(top[1]) + " " == Cancel);
            sb.AppendLine((leaves.Count == 0 ? "no moved work has a `return`" : "a `return` in " + string.Join(", ", leaves) + " now goes on to: `" + behind + "`") + (fine ? (leaves.Count == 0 ? "" : " — the same: Cancel is set true as the 2nd statement, `e` is used for nothing else but e.Url, and only the tail (never replaced) sets it false") : " — NOT PROVED THE SAME"));
            if (!fine) bad++;
        }
        sb.AppendLine("## " + Method + " around the work of the words");
        if (Toks(With(old, n => "{ }")) != Toks(With(now, n => "{ }"))) { sb.AppendLine("CHANGED: a token of " + Method + " outside the work of a word"); bad++; } else sb.AppendLine("the same tokens (head, tests, tail)");
        sb.AppendLine("## every other member of the class");
        var isNow = now.cls.Members.Where(m => m != now.nav).ToDictionary(Key, m => Toks(m));
        int same = 0;
        foreach (var kv in was) { if (!isNow.TryGetValue(kv.Key, out string? t)) { sb.AppendLine("GONE: " + kv.Key); bad++; } else if (t != kv.Value) { sb.AppendLine("CHANGED: " + kv.Key); bad++; } else same++; }
        sb.AppendLine(same + " members with the same tokens as before");
        foreach (var kv in isNow.Where(k => !was.ContainsKey(k.Key)))
        {
            bool ok = kv.Key.StartsWith("method ") && used.Contains(kv.Key.Substring(7));
            sb.AppendLine((ok ? "NEW, the work of a word: " : "NEW AND NOT THE WORK OF A WORD: ") + kv.Key); if (!ok) bad++;
        }
        if (Toks(old.cls.WithMembers(default)) != Toks(now.cls.WithMembers(default))) { sb.AppendLine("CHANGED: the head of the class"); bad++; }
        string outer(Side s) => Toks(s.cls.SyntaxTree.GetRoot().DescendantTokens().Where(t => !s.cls.Span.Contains(t.Span)));
        if (outer(old) != outer(now)) { sb.AppendLine("CHANGED: the file outside the class"); bad++; } else sb.AppendLine("the file outside the class: the same tokens");
        // no symbol is defined in this parse, so the code under an #if is text to it: that text (as tokens) and every directive, in their order
        string dark(Side s) => string.Join(" | ", s.cls.SyntaxTree.GetRoot().DescendantTrivia(descendIntoTrivia: true).Where(t => t.IsKind(SyntaxKind.DisabledTextTrivia) || t.IsDirective)
            .Select(t => t.IsDirective ? Toks(t.GetStructure()!.DescendantTokens()) : Toks(SyntaxFactory.ParseTokens(t.ToFullString()).Where(x => !x.IsKind(SyntaxKind.EndOfFileToken)))));
        if (dark(old) != dark(now)) { sb.AppendLine("CHANGED: a token under an #if, or a directive"); bad++; } else sb.AppendLine("the code under an #if, and the directives: the same tokens");
        sb.AppendLine(bad == 0 ? "BODIES EQUAL" : "BODIES NOT EQUAL (" + bad + ")");
        File.WriteAllText(Path.Combine(dir, "bodies.txt"), sb.ToString());
        Console.Write(sb.ToString());
        return bad == 0 ? 0 : 1;
    }

    static string Key(MemberDeclarationSyntax m) => m switch { MethodDeclarationSyntax x => "method " + x.Identifier.Text + "/" + x.ParameterList.Parameters.Count, FieldDeclarationSyntax f => "field " + string.Join(",", f.Declaration.Variables.Select(v => v.Identifier.Text)),
        ConstructorDeclarationSyntax c => "constructor/" + c.ParameterList.Parameters.Count, BaseTypeDeclarationSyntax t => "type " + t.Identifier.Text, _ => m.Kind() + " " + m.ToString().Split('\n')[0] };
}

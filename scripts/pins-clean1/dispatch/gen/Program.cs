// gen <old file> <new file> <class name> <out dir> [<file with text constants> …]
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
        File.WriteAllText(Path.Combine(dir, "Words.cs"), "using SPIXI;\npublic static class Words { public static readonly string[] All = { " + string.Join(", ", words) + " }; public const int OldCount = " + (old.chain.Count - 1) + ", NewCount = " + (now.chain.Count - 1) + "; }\n");
        // the text constants of the other files that a test can name: copied with their values, so that the run needs only the values
        var consts = new StringBuilder("namespace SPIXI {\n");
        foreach (string extra in a.Skip(4))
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
        var was = old.cls.Members.Where(m => m != old.nav).ToDictionary(Key, m => Toks(m)); var used = new HashSet<string>();
        for (int i = 0; i < Math.Min(old.chain.Count, now.chain.Count); i++)
        {
            var (test, body) = old.chain[i]; var (test2, body2) = now.chain[i]; string before = Inner(body), verdict;
            if (Toks(test) != Toks(test2)) verdict = "NOT EQUAL: the test is `" + test2 + "` now";
            else if (Inner(body2) == before) verdict = "EQUAL (in place)";
            else if (i < old.chain.Count - 1 && body2.Statements.Count == 1 && body2.Statements[0] is ExpressionStatementSyntax es && es.Expression is InvocationExpressionSyntax inv && inv.Expression is IdentifierNameSyntax id
                && inv.ArgumentList.Arguments.All(x => x.ToString() == "current_url") && methods.TryGetValue(id.Identifier.Text + "/" + inv.ArgumentList.Arguments.Count, out var m) && m.Body != null
                && !was.ContainsKey("method " + id.Identifier.Text + "/" + inv.ArgumentList.Arguments.Count) && m.ReturnType.ToString() == "void" && !m.Modifiers.Any(SyntaxKind.AsyncKeyword)
                && m.ParameterList.Parameters.All(p => p.Identifier.Text == "current_url" && p.Type!.ToString() == "string" && p.Modifiers.Count == 0))
            {
                string key = id.Identifier.Text + "/" + inv.ArgumentList.Arguments.Count, after = Inner(m.Body);
                int cancels = (before.Length - before.Replace(Cancel, "").Length) / Cancel.Length;
                verdict = !used.Add(key) ? "NOT EQUAL: " + id.Identifier.Text + " is the method of an earlier word too"
                    : after == before ? "EQUAL (" + id.Identifier.Text + ")" : after == before.Replace(Cancel, "") ? "EQUAL (" + id.Identifier.Text + ") but for " + cancels + " x `e.Cancel = true;` before a return" : "NOT EQUAL (" + id.Identifier.Text + ")";
            }
            else verdict = "NOT EQUAL (the branch is not the work of before, and not one call of a new void method of the page with the argument current_url or none)";
            if (verdict.StartsWith("NOT")) bad++;
            sb.AppendLine($"{i:00} {test}  |  {verdict}");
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
        sb.AppendLine(bad == 0 ? "BODIES EQUAL" : "BODIES NOT EQUAL (" + bad + ")");
        File.WriteAllText(Path.Combine(dir, "bodies.txt"), sb.ToString());
        Console.Write(sb.ToString());
        return bad == 0 ? 0 : 1;
    }

    static string Key(MemberDeclarationSyntax m) => m switch { MethodDeclarationSyntax x => "method " + x.Identifier.Text + "/" + x.ParameterList.Parameters.Count, FieldDeclarationSyntax f => "field " + string.Join(",", f.Declaration.Variables.Select(v => v.Identifier.Text)),
        ConstructorDeclarationSyntax c => "constructor/" + c.ParameterList.Parameters.Count, BaseTypeDeclarationSyntax t => "type " + t.Identifier.Text, _ => m.Kind() + " " + m.ToString().Split('\n')[0] };
}

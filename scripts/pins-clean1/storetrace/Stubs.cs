using System;
using System.Collections.Generic;
namespace IXICore.Meta { public static class Logging { public static List<string> lines = new List<string>();
  static void add(string level, string f, object[] a) { string m = a.Length > 0 ? string.Format(f, a) : f; lock (lines) { lines.Add(level + " " + m); } }
  public static void info(string f, params object[] a) => add("info", f, a); public static void warn(string f, params object[] a) => add("warn", f, a); public static void error(string f, params object[] a) => add("error", f, a); } }
namespace Microsoft.Maui.Storage { public class Preferences { public static Preferences Default = new Preferences(); public Dictionary<string, string> d = new Dictionary<string, string>();
  public bool failGet, failSet, failRemove; public List<string> calls = new List<string>();
  public string Get(string k, string def) { calls.Add("Get " + k); if (failGet) throw new InvalidOperationException("get"); return d.TryGetValue(k, out var v) ? v : def; }
  public void Set(string k, string v) { calls.Add("Set " + k + " = " + v); if (failSet) throw new InvalidOperationException("set"); d[k] = v; }
  public void Remove(string k) { calls.Add("Remove " + k); if (failRemove) throw new UnauthorizedAccessException("remove"); d.Remove(k); } } }
namespace SPIXI.Meta { public class Config { public static string spixiUserFolder = ""; } }

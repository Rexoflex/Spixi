// What the REAL Spixi/Pages/Chat/SingleChatPage.Photos.cs touches of the platforms and of the rest of the page.
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Spixi
{
    /** A platform that answers as the test says; `took` = the files it was given. */
    public static class SFileOperations
    {
        public static List<string> took = new List<string>();
        public static Func<string> one = () => "ok";
        public static Func<int, (int done, int failed)> many = n => (n, 0);
        public static Task<string> savePhoto(string path, string name) { took.Add("save " + path + " " + name); return Task.FromResult(one()); }
        public static Task<(int done, int failed)> savePhotos(List<(string path, string name)> files) => all("all", files);
        public static Task<(int done, int failed)> sharePhotos(List<(string path, string name)> files) => all("share", files);
        private static Task<(int done, int failed)> all(string what, List<(string path, string name)> files) { took.Add(what + " " + string.Join(" ", files.ConvertAll(f => f.name))); return Task.FromResult(many(files.Count)); }
    }
}

namespace SPIXI
{
    /** The file of a message, "" in the name = gone from the device. */
    public static partial class SharedItems { public static HashSet<string> gone = new HashSet<string>(); public static string? localPathOf(IXICore.Streaming.FriendMessage m) { parseFileHeader(m.message, out string n, out _); return gone.Contains(n) ? null : "/own/" + n; } }
    public partial class SingleChatPage { internal bool photos(string url) => onPhotosVerb(url); internal void savePhoto(string tail) => onSavePhoto(tail); }
}

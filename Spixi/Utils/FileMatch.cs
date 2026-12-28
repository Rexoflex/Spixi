using IXICore;
using IXICore.Streaming;
using SPIXI.Meta;
using System;
using System.IO;

namespace SPIXI
{
    /** ★ #1106/#1107 (#46 r4 R4-1/R4-4, r5 R5-2): which file a file message wrote — pure rules, executed by
     *  Spixi-UnitTests/FileMatchTests.cs. */
    public static class FileMatch
    {
        /** "uid:name[:size]" (the fileHeader message, SingleChatPage's own split). */
        public static bool parseFileHeader(string? msg, out string name, out ulong size)
        {
            name = "";
            size = 0;
            if (string.IsNullOrEmpty(msg))
            {
                return false;
            }
            string[] split = msg.Split(new string[] { ":" }, StringSplitOptions.None);
            if (split.Length < 2 || split[1].Length == 0)
            {
                return false;
            }
            name = split[1];
            if (split.Length > 2)
            {
                ulong.TryParse(split[2], System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out size);
            }
            return true;
        }
        /** (#46 r4 R4-1/R4-4) Is the file at `full` the one this message wrote? A path is REUSED once a download is deleted
         *  (`name.ext` again, not `name-1.ext`), so the path alone can point at another sender's later file. When the
         *  message knows the size (its field, or the header's `uid:name:size`), the file on disk must have exactly it, or this
         *  message must be the last one that wrote the name (SFileOwners): then the user edited the file, and it is still his. */
        public static bool matches(FriendMessage fm, string full)
        {
            ulong want = fm.fileSize;
            if (want == 0 && parseFileHeader(fm.message, out _, out ulong headerSize))
            {
                want = headerSize;
            }
            if (want == 0)
            {
                return true;   // nothing to compare — the vetted path rule alone decides (older rows)
            }
            try
            {
                FileInfo fi = new FileInfo(full);
                return fi.Exists && ((ulong)fi.Length == want || SFileOwners.owns(fi.Name, Crypto.hashToString(fm.id)));
            }
            catch (Exception)
            {
                return false;
            }
        }

        /** A received file of this message is opened from the chat, so it can be edited next: a file from before the store of the owners gets
         *  its owner here, while its size still says whose it is. */
        public static void opened(FriendMessage fm, string? full)
        {
            if (!fm.localSender && full != null && matches(fm, full)) SFileOwners.wrote(Path.GetFileName(full), Crypto.hashToString(fm.id), false);
        }
    }
}

/* The Developer rows of six runtime switches — the PURE half: ONE table of the row names and their preference keys, the dev
 * verb map `ixian:devflash:<name>:<tail>` and the positions argument that rides the second argument of the existing push
 * `window.setFlagsDevSafety`. No MAUI, no Core type: the harness runs it (scripts/csh/SwitchRowTests.cs). DevPage stores a
 * value only with dev mode on and S16PassRules.parseFlagTail ("0" / "1"); every switch reads its key once per process, so a
 * change acts at the next start, and a stored 0 acts only in dev mode (S16PassRules.effectiveFlag). */
using System;

namespace SPIXI
{
    public static class SwitchRowRules
    {
        /** The rows in the order of the positions argument: the name (dev.html `data-flag`, the verb's name) and its key. */
        public static readonly (string Name, string Key)[] Rows = { ("mediaautoword", MediaAutoFlags.AutoWordKey),
            ("mediasettings", MediaWordFlags.SettingsWordKey), ("mediaresend", MediaWordFlags.ResendKey),
            ("memcollect", MemoryFlags.MemCollectKey), ("cachetrim", MemoryFlags.CacheTrimKey), ("invskipblock", MemoryFlags.InvSkipBlockKey) };

        /** `ixian:devflash:<name>:<tail>` for a name of Rows → its key and the tail after "<name>:" (the caller checks the tail
         *  with S16PassRules.parseFlagTail). Any other verb (another name, a prefix of a name, no ':' after the name, null) →
         *  false, key "", tail "". Ordinal: case counts. */
        public static bool devSwitchVerb(string? url, out string key, out string tail)
        {
            int i = url == null ? -1 : Array.FindIndex(Rows, r => url!.StartsWith(PerfB1Rules.DevFlashPrefix + r.Name + ":", StringComparison.Ordinal));
            key = i < 0 ? "" : Rows[i].Key;
            tail = i < 0 ? "" : url!.Substring(PerfB1Rules.DevFlashPrefix.Length + Rows[i].Name.Length + 1);
            return i >= 0;
        }

        /** "a,b,c,d,e,f": the stored value of each key in the Rows order, read through `read` (the caller passes the store read
         *  with the default 1, so an absent key is 1); a stored 0 → "0", any other value → "1"; a read that throws → "1" for
         *  that key; no reader → "1" each. Never throws. */
        public static string positionsArg(Func<string, int>? read) => string.Join(",",
            Array.ConvertAll(Rows, r => { try { return read == null || read(r.Key) != 0 ? "1" : "0"; } catch (Exception) { return "1"; } }));
    }
}

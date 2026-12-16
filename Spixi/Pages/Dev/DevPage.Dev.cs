#if SPIXI_DEV_COEXIST
using IXICore.Meta;
using Microsoft.Maui.Storage;
using SPIXI.Meta;
using System;

namespace SPIXI
{
    /** The developer half of the Developer screen: the switch verbs, the probe verbs and their pushes. A store build compiles
     *  nothing of this file. A verb stores only in dev mode; a flag switch acts at the next start (SpixiFlags reads once). */
    public partial class DevPage
    {
        /** `ixian:devflash:<name>:<0|1>`: the name and its key. More names: SafetyRules, PerfB1Rules, SwitchRowRules. */
        private static readonly (string Name, string Key)[] FlagSwitches = {
            ("s20size", SpixiFlags.S20FileSizeKey),
            ("s20g", SpixiFlags.S20GKey),
            ("v1ixihelp", SpixiFlags.V1IxiHelpKey),
            ("v1hints", SpixiFlags.V1HintsKey),
            ("s17m", SpixiFlags.S17MomentsKey),
            ("s17", SpixiFlags.S17BridgeKey),
            ("securepass", SpixiFlags.SecureWalletPassKey),
            ("mediagate", SpixiFlags.MediaInputGateKey) };

        partial void onNavigatingDev(string current_url)
        {
            if (current_url.Equals(S17MomentRules.DevResetVerb, StringComparison.Ordinal))
            {
                try
                {
                    if (Preferences.Default.Get("devMode", false)) SMoments.resetForDev();
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: moments reset failed: " + ex.GetType().Name);
                }
            }
            else if (flagSwitchKey(current_url, out string flagKey, out string flagTail))
            {
                try
                {
                    if (Preferences.Default.Get("devMode", false) && S16PassRules.parseFlagTail(flagTail, out int value))
                    {
                        Preferences.Default.Set(flagKey, value);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name);
                }
                pushFlagsDev();
            }
            else if (safetySwitchKey(current_url, out string safetyKey, out string safetyTail))
            {
                try
                {
                    if (Preferences.Default.Get("devMode", false) && S16PassRules.parseFlagTail(safetyTail, out int value))
                    {
                        Preferences.Default.Set(safetyKey, value);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name);
                }
                pushFlagsDev();
            }
            else if (PerfB1Rules.devSwitchVerb(current_url, out int perfIndex, out string perfTail))
            {
                try
                {
                    if (Preferences.Default.Get("devMode", false) && perfIndex < SpixiFlags.PerfB1DevKeys.Length
                        && S16PassRules.parseFlagTail(perfTail, out int value))
                    {
                        Preferences.Default.Set(SpixiFlags.PerfB1DevKeys[perfIndex], value);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name);
                }
                pushFlagsDev();
            }
            else if (current_url.StartsWith("ixian:devflash:container:", StringComparison.Ordinal))
            {
                /* `<clip|shadow|none>`, the Android overlay-stage container probe. None acts only on an overlay that slides in.
                 * ⚠ A None stage takes input while it stages invisibly and while it closes: leave the switch on Clip outside a
                 * measure run. */
                try
                {
                    if (Preferences.Default.Get("devMode", false)
                        && S11ChatRules.parseContainerVerb(current_url.Substring("ixian:devflash:container:".Length), out int mode))
                    {
                        Preferences.Default.Set(S11ChatRules.ContainerPrefKey, mode);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: container switch failed: " + ex.GetType().Name);
                }
                pushContainerDev();
            }
            else if (SwitchRowRules.devSwitchVerb(current_url, out string rowKey, out string rowTail))
            {
                try { if (Preferences.Default.Get("devMode", false) && S16PassRules.parseFlagTail(rowTail, out int value)) Preferences.Default.Set(rowKey, value); }
                catch (Exception ex) { Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name); }
                pushFlagsDev();
            }
            else if (current_url.StartsWith("ixian:devflash:", StringComparison.Ordinal))
            {
                // `<candidate|grounds|input>:<0|1>`, the flash probe (1 = that action OFF); it stays the last devflash test
                try
                {
                    int stored = Preferences.Default.Get(S11ChatRules.FlashPrefKey, 0);
                    if (Preferences.Default.Get("devMode", false)
                        && S11ChatRules.applyFlashVerb(current_url.Substring("ixian:devflash:".Length), stored, out int next))
                    {
                        Preferences.Default.Set(S11ChatRules.FlashPrefKey, next);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: flash switch failed: " + ex.GetType().Name);
                }
                pushFlashDev();
            }
        }

        partial void onLoadDev()
        {
            pushFlashDev();
            pushContainerDev();
            pushFlagsDev();
            Utils.sendUiCommand(this, "setCaps", "devmoments");   // after the flags: the Reset moment sheets row is in their card
        }

        /** `ixian:devflash:<name>:<tail>` for a name of FlagSwitches → its key and the tail; any other verb → false. */
        private static bool flagSwitchKey(string url, out string key, out string tail)
        {
            int i = Array.FindIndex(FlagSwitches, s => url.StartsWith("ixian:devflash:" + s.Name + ":", StringComparison.Ordinal));
            key = i < 0 ? "" : FlagSwitches[i].Key;
            tail = i < 0 ? "" : url.Substring("ixian:devflash:".Length + FlagSwitches[i].Name.Length + 1);
            return i >= 0;
        }

        /** `ixian:devflash:<name>:<tail>` for a name of SafetyRules.DevSwitchNames → its key (same order) and the tail; any
         *  other verb → false. */
        private static bool safetySwitchKey(string url, out string key, out string tail)
        {
            string[] keys = { SpixiFlags.SafeAppIdKey, SpixiFlags.SafeStorageKey, SpixiFlags.SafePickKey,
                SpixiFlags.NativeConfirmKey, SpixiFlags.HistoryLockKey, SpixiFlags.WinAppMarkerKey };
            for (int i = 0; i < SafetyRules.DevSwitchNames.Length && i < keys.Length; i++)
            {
                string prefix = "ixian:devflash:" + SafetyRules.DevSwitchNames[i] + ":";
                if (url.StartsWith(prefix, StringComparison.Ordinal))
                {
                    key = keys[i];
                    tail = url.Substring(prefix.Length);
                    return true;
                }
            }
            key = "";
            tail = "";
            return false;
        }

        /** The flash switches' positions ("1,1,1" = the defaults). */
        private void pushFlashDev()
        {
            int bits = 0;
            try
            {
                bits = Preferences.Default.Get(S11ChatRules.FlashPrefKey, 0);
            }
            catch (Exception)
            {
            }
            Utils.sendUiCommand(this, "window.setFlashDev", S11ChatRules.flashSwitchesArg(bits));
        }

        /** The overlay-container word (clip | shadow | none). Android only: it acts nowhere else, so no other platform shows
         *  the row. */
        private void pushContainerDev()
        {
#if ANDROID
            int mode = 0;
            try
            {
                mode = Preferences.Default.Get(S11ChatRules.ContainerPrefKey, 0);
            }
            catch (Exception)
            {
            }
            Utils.sendUiCommand(this, "window.setContainerDev", S11ChatRules.containerWord(mode));
#endif
        }

        /** The STORED switches (absent = the default). What acts in this run is SpixiFlags, read at start. */
        private void pushFlagsDev()
        {
            int sp = 1, mg = 1, sb = 1, sm = 1, fs = 1, sg = 1;
            int vi = 1, vh = 1;
            try
            {
                sp = Preferences.Default.Get(SpixiFlags.SecureWalletPassKey, 1);
                mg = Preferences.Default.Get(SpixiFlags.MediaInputGateKey, 1);
                sb = Preferences.Default.Get(SpixiFlags.S17BridgeKey, 1);
                sm = Preferences.Default.Get(SpixiFlags.S17MomentsKey, 1);
                fs = Preferences.Default.Get(SpixiFlags.S20FileSizeKey, 1);
                sg = Preferences.Default.Get(SpixiFlags.S20GKey, 1);
                vi = Preferences.Default.Get(SpixiFlags.V1IxiHelpKey, 1);
                vh = Preferences.Default.Get(SpixiFlags.V1HintsKey, 1);
            }
            catch (Exception)
            {
            }
            Utils.sendUiCommand(this, "window.setFlagsDev", (sp == 0 ? "0" : "1") + "," + (mg == 0 ? "0" : "1") + "," + (sb == 0 ? "0" : "1") + "," + (sm == 0 ? "0" : "1"));
            /* dev.html's setFlagsDev takes at most four digits, so each later group has its own push; an older dev.html ignores it. */
            Utils.sendUiCommand(this, "window.setFlagsDevS20", fs == 0 ? "0" : "1");
            Utils.sendUiCommand(this, "window.setFlagsDevS20G", sg == 0 ? "0" : "1");
            Utils.sendUiCommand(this, "window.setFlagsDevV1", V1AMRules.devFlagsArg(vi, vh));
            int xi = 1, xs = 1, xp = 1, xc = 1, xh = 1, xw = 1;
            // the SwitchRowRules rows ride the second argument, one 0|1 per row (absent = the default, NetPauseFlags.rowAbsent;
            //   positionsArg catches each read: a read that throws = 1)
            string rows = SwitchRowRules.positionsArg(k => Preferences.Default.Get(k, NetPauseFlags.rowAbsent(k)));
            try
            {
                xi = Preferences.Default.Get(SpixiFlags.SafeAppIdKey, 1);
                xs = Preferences.Default.Get(SpixiFlags.SafeStorageKey, 1);
                xp = Preferences.Default.Get(SpixiFlags.SafePickKey, 1);
                xc = Preferences.Default.Get(SpixiFlags.NativeConfirmKey, 1);
                xh = Preferences.Default.Get(SpixiFlags.HistoryLockKey, 1);
                xw = Preferences.Default.Get(SpixiFlags.WinAppMarkerKey, 1);
            }
            catch (Exception)
            {
            }
            Utils.sendUiCommand(this, "window.setFlagsDevSafety", SafetyRules.devFlagsArg(xi, xs, xp, xc, xh, xw), rows);
        }
    }
}
#endif

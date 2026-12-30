using IXICore;
using IXICore.Meta;
using IXICore.Utils;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading;

namespace SPIXI.MiniApps
{
    class MiniAppDataCache
    {
        public Dictionary<string, byte[]> data = new();
        public long firstRequestWrite = 0;
        public long lastRequestWrite = 0;
    }

    public class MiniAppStorage
    {
        string appsStoragePath = "AppsStorage";
        Dictionary<string, Dictionary<string, MiniAppDataCache>> appDataCache = new();
        public bool running = false;
        Thread storageThread;

        public MiniAppStorage(string baseAppPath)
        {
            appsStoragePath = Path.Combine(baseAppPath, "AppsStorage");
            if (!Directory.Exists(appsStoragePath))
            {
                Directory.CreateDirectory(appsStoragePath);
            }
            running = true;

            storageThread = new Thread(storageLoop);
            storageThread.IsBackground = true;
            storageThread.Start();
        }

        private void storageLoop()
        {
            try
            {
                while (running)
                {
                    try
                    {
                        Dictionary<string, Dictionary<string, MiniAppDataCache>> appDataCacheCopy = new(appDataCache);
                        foreach (var appCache in appDataCacheCopy)
                        {
                            foreach (var tableCache in appCache.Value)
                            {
                                if (tableCache.Value.firstRequestWrite == 0)
                                {
                                    continue;
                                }

                                if (Clock.getTimestampMillis() - tableCache.Value.firstRequestWrite < 1000
                                    && Clock.getTimestampMillis() - tableCache.Value.lastRequestWrite < 200)
                                {
                                    continue;
                                }

                                writeStorageData(appCache.Key, tableCache.Key);
                            }
                        }
                    }
                    catch (Exception e)
                    {
                        Logging.error("Exception in MiniAppStorage: " + e);
                    }
                    Thread.Sleep(1000);
                }
            }
            catch (ThreadInterruptedException) { }
        }

        /* The table name (and the app id) come from the mini app's SDK call (MiniAppActionHandler STORAGE_GET /
         * STORAGE_SET). The handler refuses first; this is the belt: flag ON, the file is
         * `AppsStorage/<safe app id>/<safe table>` and lies inside AppsStorage, else null. It is checked BEFORE a
         * cache entry exists, so a refused name never reaches the write loop. */
        private string? safeTablePath(string appId, string table)
        {
            string? appStoragePath = SafetyRules.childPath(appsStoragePath, appId, false);
            string? tableStoragePath = appStoragePath == null ? null : SafetyRules.childPath(appStoragePath, table, true);
            return tableStoragePath != null && SafetyRules.isInside(appsStoragePath, tableStoragePath) ? tableStoragePath : null;
        }

        private MiniAppDataCache? getStorageCache(string appId, string table)
        {
            if (SpixiFlags.SafeStorage && safeTablePath(appId, table) == null)
            {
                Logging.warn("MiniAppStorage: refused an unsafe storage name");   // Fixed words, never the name
                return null;
            }
            lock (appDataCache)
            {
                MiniAppDataCache madc;
                if (appDataCache.ContainsKey(appId))
                {
                    if (appDataCache[appId].ContainsKey(table))
                    {
                        return appDataCache[appId][table];
                    }
                }
                else
                {
                    appDataCache[appId] = new Dictionary<string, MiniAppDataCache>();
                }

                madc = new();
                appDataCache[appId][table] = madc;

                string appStoragePath = Path.Combine(appsStoragePath, appId);
                string tableStoragePath = Path.Combine(appStoragePath, table);

                lock (madc)
                {
                    if (!Directory.Exists(appStoragePath))
                    {
                        return madc;
                    }

                    if (!File.Exists(tableStoragePath))
                    {
                        return madc;
                    }

                    using (var fs = File.Open(tableStoragePath, FileMode.Open))
                    {
                        using (var br = new BinaryReader(fs))
                        {
                            br.ReadBytes(1); // version
                            while (br.BaseStream.Position < br.BaseStream.Length)
                            {
                                try
                                {
                                    var key = UTF8Encoding.UTF8.GetString(br.ReadBytes((int)br.ReadIxiVarUInt()));
                                    var value = br.ReadBytes((int)br.ReadIxiVarUInt());
                                    madc.data.Add(key, value);
                                }
                                catch (Exception e)
                                {
                                    Logging.error("" + e);
                                }
                            }
                        }
                    }
                }

                return madc;
            }
        }

        private void writeStorageData(string appId, string table)
        {
            // flag ON: checked again here, before the cache lookup and before any folder or file
            string? safe_table_path = null;
            if (SpixiFlags.SafeStorage)
            {
                safe_table_path = safeTablePath(appId, table);
                if (safe_table_path == null)
                {
                    Logging.warn("MiniAppStorage: refused an unsafe storage name");
                    return;
                }
            }
            var madc = getStorageCache(appId, table);
            if (madc == null)
            {
                return;   // Refused (flag ON only)
            }
            lock (madc)
            {
                if (madc.firstRequestWrite == 0)
                {
                    return;   // nothing waits: forget() ran since the loop looked
                }
                madc.firstRequestWrite = 0;
                madc.lastRequestWrite = 0;

                string appStoragePath = Path.Combine(appsStoragePath, appId);
                if (!Directory.Exists(appStoragePath))
                {
                    Directory.CreateDirectory(appStoragePath);
                }
                using (var fs = File.Open(safe_table_path ?? Path.Combine(appStoragePath, table), FileMode.Create))
                {
                    fs.WriteByte(0);
                    foreach (var entry in madc.data)
                    {
                        fs.Write(IxiUtils.GetIxiBytes(UTF8Encoding.UTF8.GetBytes(entry.Key)));
                        fs.Write(IxiUtils.GetIxiBytes(entry.Value));
                    }
                }
            }
        }

        /** Delete account: nothing that an app stored is in memory any more, and nothing waits for the write loop. A write that runs ends first. */
        public void forget()
        {
            lock (appDataCache)
            {
                foreach (MiniAppDataCache madc in appDataCache.Values.SelectMany(tables => tables.Values))
                {
                    lock (madc) { madc.firstRequestWrite = 0; }
                }
                appDataCache.Clear();
            }
        }

        public byte[]? getStorageData(string appId, string table, string key)
        {
            var madc = getStorageCache(appId, table);
            if (madc == null)
            {
                return null;   // refused (flag ON only): the answer that a missing key gets
            }
            lock (madc)
            {
                if (madc.data.ContainsKey(key))
                {
                    return madc.data[key];
                }
            }
            return null;
        }

        public void setStorageData(string appId, string table, string key, byte[] value)
        {
            var madc = getStorageCache(appId, table);
            if (madc == null)
            {
                return;   // refused (flag ON only): nothing is cached, nothing is written
            }
            lock (madc)
            {
                if (madc.data.ContainsKey(key))
                {
                    if (value == null)
                    {
                        madc.data.Remove(key);
                        if (madc.firstRequestWrite == 0)
                        {
                            madc.firstRequestWrite = Clock.getTimestampMillis();
                        }
                        madc.lastRequestWrite = Clock.getTimestampMillis();
                        return;
                    }
                }
                madc.data[key] = value;
                if (madc.firstRequestWrite == 0)
                {
                    madc.firstRequestWrite = Clock.getTimestampMillis();
                }
                madc.lastRequestWrite = Clock.getTimestampMillis();
            }
        }
    }
}

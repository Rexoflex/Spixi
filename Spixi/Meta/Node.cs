using Force.Crc32;
using IXICore;
using IXICore.Activity;
using IXICore.Inventory;
using IXICore.Meta;
using IXICore.Network;
using IXICore.RegNames;
using IXICore.Storage;
using IXICore.Streaming;
using IXICore.Streaming.Models;
using IXICore.Utils;
using Microsoft.Maui.Storage;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Spixi;
using SPIXI.Lang;
using SPIXI.MiniApps;
using SPIXI.Network;
using SPIXI.VoIP;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using static IXICore.Transaction;

namespace SPIXI.Meta
{
    class Node : IxianNode
    {
        // Used to force reloading of some homescreen elements
        public static bool changedSettings = false;

        public static IxiNumber fiatPrice = 0;  // Stores the last known ixi fiat value

        public static int startCounter = 0;

        /// <summary>
        /// Goes up as the last statement of connectToNetwork(): above 0 = that method ran to its end in this process.
        /// startCounter does not say that: the connect is a step of its own, and each caller of start() makes it.
        /// It is not the state of the link, and nothing sets it back to 0: read it together with isRunning, which
        /// stop() clears (HomePage, where it starts the node).
        /// </summary>
        public static int connectCounter = 0;

        public static TransactionInclusion tiv = null;

        public static MiniAppManager MiniAppManager = null;
        public static MiniAppStorage MiniAppStorage = null;

        public static StreamProcessor streamProcessor = null;

        public static NetworkClientManagerStatic networkClientManagerStatic = null;

        public static IActivityStorage activityStorage = null;

        public static IStorage storage = null;

        // Private data

        private static CancellationTokenSource? ctsLoop;   // from resume() to pause()
        private static Task mainLoopTask = Task.CompletedTask;   // the whole loop: a pass can still be in work after pause()
        private static Task updateUITask = Task.CompletedTask;
        private const int LOOP_END_MS = 1000;

        public static Node Instance = null;

        private static bool running = false;

        /// <summary>
        /// A read-only view of `running`: a start() began and no stop() came after it. It is true while the storages
        /// still open, so it does not say that a message can be taken (ask fetchMayBegin()), and it does not say that
        /// start() was completed (read startCounter).
        /// </summary>
        public static bool isRunning
        {
            get { return running; }
        }

        private static long lastPriceUpdate = 0;

        private static GenericAPIServer? apiServer = null;

        private static object startLock = new object();

        public Node()
        {
            if (Instance != null)
            {
                throw new Exception("Node instance already exists!");
            }
            Logging.info("Initing node constructor");
            Instance = this;

            IxianHandler.init(Config.version, this, Config.networkType, false, Config.checksumLock);

            // Initialize storage
            storage = new RocksDBStorage(Config.headersFolderPath, Config.blocksDbCacheSize, CoreConfig.maxBlockHeadersPerDatabase, 3, RocksDBOptimizations.Mobiles, Config.minRequiredDiskSpace);

            activityStorage = new ActivityStorage(Config.activityFolderPath, Config.activityDbCacheSize, 0, RocksDBOptimizations.Mobiles, Config.minRequiredDiskSpace);

            PeerStorage.init(Config.spixiUserFolder);

            // Network configuration
            networkClientManagerStatic = new NetworkClientManagerStatic(Config.maxRelaySectorNodesToConnectTo);
            NetworkClientManager.init(networkClientManagerStatic);
            StreamClientManager.init(Config.maxConnectedStreamingNodes, true);

            // Prepare the stream processor
            StreamCapabilities caps = StreamCapabilities.Incoming | StreamCapabilities.Outgoing | StreamCapabilities.IPN | StreamCapabilities.Apps | StreamCapabilities.AppProtocols | StreamCapabilities.GroupCapabilites;
            streamProcessor = new StreamProcessor(new SpixiPendingMessageProcessor(Config.spixiUserFolder, Config.enablePushNotifications), caps);
            
            // Init TIV
            tiv = new TransactionInclusion(storage, new SpixiTransactionInclusionCallbacks(), TIVBlockVerificationMode.Minimal);

            Logging.info("Initing local storage");

            // Prepare the local storage
            IxianHandler.localStorage = new LocalStorage(Config.spixiUserFolder, new SpixiLocalStorageCallbacks());

            MiniAppManager = new MiniAppManager(Config.spixiUserFolder);
            MiniAppStorage = new MiniAppStorage(Config.spixiUserFolder);

            FriendList.init(Config.spixiUserFolder, true);

            UpdateVerify.init(Config.checkVersionUrl, Config.checkVersionSeconds);

            OfflinePushMessages.init(Config.pushServiceUrl, streamProcessor);

            string backup_file_name = Path.Combine(Config.spixiUserFolder, "spixi.account.backup.ixi");
            if (File.Exists(backup_file_name))
            {
                File.Delete(backup_file_name);
            }

            InventoryCache.init(new InventoryCacheClient(tiv));

            RelaySectors.init(CoreConfig.relaySectorLevels, null);

            Logging.info("Node init done");
        }

        /* Opens the local storage and reads the contacts, before start(). The callers: the constructor of App, a resume
         * (App.EnsureNodeRunning) and the constructor of HomePage. Core reads the contacts one time for each process:
         * FriendList.loadContacts() returns at once while FriendList.contactsLoaded is true. */
        static public void preStart()
        {
            lock (startLock)
            {
                if (running)
                {
                    return;
                }
                Logging.info("Pre-Starting node");
                // Start local storage
                IxianHandler.localStorage.start();

                /* The list is empty at the first start, and also when a second account is opened in the same process (a
                 * wipe, then a restore): clear the latch of Core, so that the contacts are read. ONLY when the list is
                 * empty: loadContacts() clears the list and builds each Friend as a new object, and an open chat page
                 * is found by the reference of its Friend (Utils.getChatPage). A resume comes here with a full list. */
                if (FriendList.friends.Count == 0)
                {
                    FriendList.contactsLoaded = false;
                }
                // loadContacts() throws when the folder of the accounts is not there, and a page constructor is one of the
                // callers: no throw out of here.
                try
                {
                    FriendList.loadContacts();
                }
                catch (Exception e)
                {
                    Logging.error("preStart: loadContacts threw (#584): " + e);
                }
                Logging.info("[RESTOREDIAG] preStart: contacts read, friends={0}", FriendList.friends.Count);
            }
        }

        /** A time (Unix seconds) that is not before the block at which a new install starts to check the chain, so "checked since" is
         *  true for its day; 0 = not known. It belongs to ONE height: with another start block, or off the main network, it is 0 until
         *  this line names the new pair. Only the day counts, 1 June 2026; at 11:00 UTC nearly every time zone has that day. */
        public static long startBlockTime => IxianHandler.networkType == NetworkType.main && CoreConfig.bakedBlockHeight == 5967000 ? 1780311600 : 0;

        static public bool start()
        {
            lock (startLock)
            {
                if (running)
                {
                    Logging.warn("Cannot start Node, it is already running.");
                    return false;
                }
                Logging.info("Starting node");

                /* `running` goes up HERE, above the statements that can fail, and a failure does not take it back: what has
                 * started by then is not undone, and a second start() must not run over it. So `running` says "a start
                 * began". "The node started" is startCounter: it goes up as the last statement of this method. Only the
                 * wipe sets it back to 0 (SettingsPage.wipeEverything). stop() must not: App.EnsureNodeRunning reads 0 as
                 * "the boot flow owns the first start". And it does not say "connected": see connectCounter. */
                running = true;
                IxianHandler.status = NodeStatus.warmUp;

                if (AppEdition.IsStoreSpixi) UpdateVerify.start();   // the file that it reads holds the version of Spixi

                if (!storage.prepareStorage(false))
                {
                    // `running` stays true here: see the note above.
                    Logging.error("Error while preparing block storage! Aborting.");
                    return false;
                }

                activityStorage.prepareStorage(false);

                var pending_txs = activityStorage.getActivitiesByStatus(ActivityStatus.Pending, true);
                pending_txs.AddRange(activityStorage.getActivitiesByStatus(ActivityStatus.Reverted, true));
                // Load pending transactions
                foreach (var pending_tx in pending_txs)
                {
                    if (pending_tx.type == ActivityType.TransactionReceived)
                    {
                        PendingTransactions.addIncomingTransaction(pending_tx.transaction);
                    }
                    else if (pending_tx.type == ActivityType.TransactionSent
                            || pending_tx.type == ActivityType.IxiName)
                    {
                        PendingTransactions.addOutgoingTransaction(pending_tx.transaction, pending_tx.transaction.toList.TakeLast(2).Select(x => x.Key).ToList());
                    }
                }

                ulong block_height = 0;
                byte[]? block_checksum = null;
                if (IxianHandler.networkType == NetworkType.main)
                {
                    block_height = CoreConfig.bakedBlockHeight;   // its time: startBlockTime
                    block_checksum = CoreConfig.bakedBlockChecksum;
                }

                // Start TIV
                tiv.start(block_height, block_checksum, true);

                // Generate presence list
                PresenceList.init(IxianHandler.publicIP, 0, 'C', CoreConfig.clientKeepAliveInterval);

                // Start the network queue
                NetworkQueue.start();

                streamProcessor.start(); SAgentWork.sendLeft();

                // Start the keepalive thread
                PresenceList.startKeepAlive();

                // Start the transfer manager
                TransferManager.start();

                MiniAppManager.start();

                // Init push service
                SPushService.initialize();

                string tag = IxianHandler.getWalletStorage().getPrimaryAddress().ToString();
                SPushService.setTag(tag);

                resume();

                if (Config.apiBinds.Count != 0)
                {
                    apiServer = new GenericAPIServer();
                    apiServer.start(Config.apiBinds, Config.apiUsers, Config.apiAllowedIps, activityStorage);
                }

                Logging.info("Node started");
                VoiceFolderSweep.runOnce(Path.Combine(Config.spixiUserFolder, "Voice"));   // in the background: old voice files that cannot be played
                SingleChatPage.sweepPendingPhotos();   // in the background: the prepared photos that a closed app left behind
                SingleChatPage.warmSelfAvatar();   // my avatar for the chat page, made small off the main thread; never throws

                // The last statement, below each one that can throw: see the note at `running = true`.
                startCounter++;

                return true;
            }
        }


        // Checks for existing wallet file. Can also be used to handle wallet/account upgrading in the future.
        // Returns true if found, otherwise false.
        static public bool checkForExistingWallet()
        {
            if (!File.Exists(Path.Combine(Config.spixiUserFolder, Config.walletFile)))
            {
                Logging.log(LogSeverity.error, "Cannot read wallet file.");
                return false;
            }

            return true;
        }

        /* Opens the wallet with the stored password (WalletPassStore: SecureStorage, or the plain preference with the switch
         * SecureWalletPass off). No stored password: false, and the caller shows the view that asks for it. */
        static public bool loadWallet()
        {
            if (!WalletPassStore.readForColdStart(out string? password) || password == null)
                return false;

            return loadWallet(password);
        }

        /* The same with a GIVEN password. The view that asks for the password tries it here BEFORE it is stored, and the
         * restores give the password that verifyWallet has accepted. */
        static public bool loadWallet(string password)
        {
            WalletStorage walletStorage = new WalletStorage(Path.Combine(Config.spixiUserFolder, Config.walletFile));
            if (walletStorage.readWallet(password))
            {
                SNotificationPrefs.accountDeleted = false; IxianHandler.addWallet(walletStorage);

                // Prepare the balances list
                List<Address> address_list = IxianHandler.getWalletStorage().getMyAddresses();
                foreach (Address addr in address_list)
                {
                    IxianHandler.balances.Add(addr, new Balance(addr, 0));
                }

                return true;
            }
            return false;
        }

        static public bool generateWallet(string pass)
        {
            if (IxianHandler.getWalletList().Count == 0 && !S20GRules.oldAccountOnDevice(Config.spixiUserFolder, Config.walletFile))   // Core truncates the file: never over an account that did not open
            {
                WalletStorage ws = new WalletStorage(Path.Combine(Config.spixiUserFolder, Config.walletFile));
                if (ws.generateWallet(pass))
                {
                    SNotificationPrefs.accountDeleted = false; return IxianHandler.addWallet(ws);
                }
            }
            return false;
        }

        static public void connectToNetwork()
        {
            // Delete account pauses the client managers, and a paused manager makes no connection. A new or restored account
            // in the same process comes through here, so each connect resumes them first; nothing changes when none is paused.
            NetworkUtils.resumeNetworkOperations();

            // Start the s2 client manager
            StreamClientManager.start();

            // Start the network client manager
            NetworkClientManager.start(2);

            // The last statement: after a throw above, the count stays as it was (see connectCounter).
            connectCounter++;
        }

        private static void connectToBotNodes()
        {
            List<Friend> bot_list = null;
            lock (FriendList.friends)
            {
                bot_list = FriendList.friends.FindAll(x => x.bot);
            }
            foreach (var bot_entry in bot_list)
            {
                if (Clock.getNetworkTimestamp() - bot_entry.updatedStreamingNodes < CoreConfig.clientPresenceExpiration
                    && bot_entry.relayNode != null)
                {
                    StreamClientManager.connectTo(bot_entry.relayNode.hostname, bot_entry.walletAddress);
                } else
                {
                    CoreStreamProcessor.fetchFriendsPresence(bot_entry);
                }
            }
        }

        /* The loop below and the push callback of Android each take this lock around Core's fetchPushMessages. All fetches share
         * one static nonce of Core: when two cross, a message can stay on the server and come a second time. A new caller takes
         * the lock too.
         * The wait is 0: a busy lock means SKIP, never wait. The other one fetches the same mailbox, and a fetch can take
         * longer than this loop or the callback of a push may stand still. */
        internal static readonly object pushFetchLock = new object();
        internal const int PUSH_FETCH_TRY_MS = 0;

        /* Each caller of fetchPushMessages asks this first, on the thread of its fetch: messages are fetched only while the node can take them. The answer is yes from the start of the
         * stream processor until the node begins to stop; `running` is true earlier, while the storages open. When it is no, the messages stay on the push server for the first
         * pass of the loop. A fetch belongs to the run of the node in which it began: an answer can come up to 100 s later, when the account of that run is deleted and a new
         * one is there. So this notes the run, and StreamProcessor.receiveData, which Core calls on the same thread, looks at it. The run is read before the question: a stop
         * that begins in between makes the noted run an old one. */
        private static volatile int stops = 0;
        [ThreadStatic] private static int fetchStops;
        internal static bool fetchMayBegin()
        {
            fetchStops = stops;
            return streamProcessor != null && streamProcessor.takesMessages;
        }
        internal static bool fetchIsOfThisRun { get { return fetchStops == stops; } }

        // Handle timer routines
        static private async Task mainLoop(CancellationToken ct)
        {
            try
            {
                bool fireLocalNotification = OperatingSystem.IsAndroid();
                while (!ct.IsCancellationRequested)
                {
                    try
                    {
                        PeerStorage.savePeersFile();

                        /* A start() that failed leaves `running` true, and resume() then runs this loop also with no wallet.
                         * A fetch needs the wallet (its address, its key): no wallet, no fetch, and the loop goes on. */
                        if (Config.enablePushNotifications && IxianHandler.wallets.Count > 0 && fetchMayBegin())
                        {
                            /* See pushFetchLock. `fireLocalNotification` goes off only after a fetch that RAN: the first pass
                             * shows the notifications of what came while the app was closed. The three-argument TryEnter sets
                             * the flag inside the call: the lock cannot be taken while the flag says that it is not. */
                            bool fetchTaken = false;
                            try
                            {
                                Monitor.TryEnter(pushFetchLock, PUSH_FETCH_TRY_MS, ref fetchTaken);
                                if (fetchTaken)
                                {
                                    PushFetchProbe.begin();   // the counters of this pass, for the developer line below
                                    ulong p1Before = P1Perf.enabled ? OfflinePushMessages.receivedOfflineMessages : 0;   // developer builds only
                                    DateTime fetchBegan = DateTime.UtcNow;   // the notices ask for it below
                                    bool p1Ran = OfflinePushMessages.fetchPushMessages(false, fireLocalNotification, false);
                                    // The server does not have the fetched messages any more: write them to disk now.
                                    CoreMessageWriter.arrivals.afterPushBatch(CoreMessageWriter.instance);
                                    if (P1Perf.enabled)   // developer builds only
                                    {
                                        ulong p1Got = OfflinePushMessages.receivedOfflineMessages - p1Before;
                                        // No line for a pass that the cooldown of Core ended at once (PushFetchProbe.touched, a
                                        // guess by the time that it took). A fetch that ran and got nothing has its line.
                                        if (p1Ran || p1Got > 0 || PushFetchProbe.touched)
                                        {
                                            PushFetchProbe.line("loop", p1Ran, p1Got);   // counts and type codes only
                                        }
                                    }
                                    if (p1Ran) SNotificationPrefs.fetchedAt = fetchBegan;   // what was pushed before that moment is in the chats now
                                    fireLocalNotification = false;
                                }
                                else
                                {
                                    Logging.warn("[NOTIFDIAG] offline fetch is busy, skipped (node loop)");
                                }
                            }
                            finally
                            {
                                if (fetchTaken)
                                {
                                    Monitor.Exit(pushFetchLock);
                                }
                            }
                        }

                        if (ct.IsCancellationRequested) break;   // the fetch can take minutes: the app was left, or the node stopped

                        // Update the friendlist
                        updateFriendStatuses();

                        // Cleanup the presence list
                        // TODO: optimize this by using a different thread perhaps
                        PresenceList.performCleanup();

                        bool firstBalance = true;
                        foreach (var balance in IxianHandler.balances.Values)
                        {
                            // Request initial wallet balance
                            if (balance.blockHeight == 0 || balance.lastUpdate + 300 < Clock.getTimestamp())
                            {
                                CoreProtocolMessage.broadcastProtocolMessage(['M', 'H', 'R'], ProtocolMessageCode.getBalance2, balance.address.addressNoChecksum.GetIxiBytes(), null);

                                if (firstBalance)
                                {
                                    CoreProtocolMessage.fetchSectorNodes(IxianHandler.primaryWalletAddress, CoreConfig.maxRelaySectorNodesToRequest);
                                    //ProtocolMessage.fetchAllFriendsSectorNodes(10);
                                    //StreamProcessor.fetchAllFriendsPresences(10);
                                }
                            }
                            firstBalance = false;
                        }

                        // Check price if enough time passed
                        if (lastPriceUpdate + Config.checkPriceSeconds < Clock.getTimestamp())
                        {
                            updateIxiPrice(ct);
                            if (ct.IsCancellationRequested) break;
                        }

                        connectToBotNodes(); SAvatarHeal.step();

                        if (VoIPManager.currentCallStartedTime == 0
                            && VoIPManager.currentCallInitiated != 0
                            && Clock.getTimestamp() - VoIPManager.currentCallInitiated > 60)
                        {
                            VoIPManager.hangupCall(null, true);
                        }
                    }
                    catch (Exception e)
                    {
                        Logging.error("Exception occurred in mainLoop: " + e);
                    }
                    await Task.Delay(2500, ct);
                }
            }
            catch (OperationCanceledException)
            {
                // normal shutdown
            }
            catch (Exception e)
            {
                Logging.error("Exception occurred in mainLoop: " + e);
            }
        }

        static private async Task updateUILoop(CancellationToken ct)
        {
            try
            {
                while (!ct.IsCancellationRequested)
                {
                    try
                    {
                        if (running)
                        {
                            HomePage.InstanceOrNull()?.OnUpdateUI();   // never builds the page
                        }
                    }
                    catch (Exception e)
                    {
                        Logging.error("Exception occurred in updateUILoop: " + e);
                    }
                    await Task.Delay(2000, ct);
                }
            }
            catch (OperationCanceledException)
            {
                // normal shutdown
            }
            catch (Exception e)
            {
                Logging.error("Exception occurred in updateUILoop: " + e);
            }
        }

        static public void updateFriendStatuses()
        {
            lock (FriendList.friends)
            {
                // Go through each friend and check for the pubkey in the PL
                foreach (Friend friend in FriendList.friends)
                {
                    Presence? presence = null;

                    try
                    {
                        presence = PresenceList.getPresenceByAddress(friend.walletAddress);
                    }
                    catch (Exception e)
                    {
                        Logging.error("Presence Error {0}", e.Message);
                        presence = null;
                    }

                    if (presence != null)
                    {
                        if (friend.online == false
                            && friend.relayNode != null)
                        {
                            friend.online = true;
                            // The real count: getUnreadMessageCount() of Core answers 0 for a muted group or bot room, and
                            // the chats list shows that count too.
                            UIHelpers.setContactStatus(friend.walletAddress, friend.online, friend.metaData.unreadMessageCount, "", 0);
                        }
                    }
                    else
                    {
                        if (friend.online == true)
                        {
                            friend.online = false;
                            // The real count, as above.
                            UIHelpers.setContactStatus(friend.walletAddress, friend.online, friend.metaData.unreadMessageCount, "", 0);
                        }
                    }
                    /* What the app SHOWS as online also changes with time alone: the last sign of the contact gets older than
                     * PresenceDisplay.OnlineWindowSec while Core still holds the presence. Push the row on that change too.
                     * Only for a 1:1 chat, as in setContactStatus. */
                    if (friend.type == FriendType.Normal && PresenceDisplay.shownChanged(friend, out bool shownNow))
                    {
                        UIHelpers.setContactStatus(friend.walletAddress, shownNow, friend.metaData.unreadMessageCount, "", 0);
                    }
                }
            }
        }

        static private void stop()
        {
            lock (startLock)
            {
                if (!running)
                {
                    return;
                }

                Logging.info("Stopping node...");
                running = false;
                stops++;

                // First stop localStorage, to flush any pending chat messages to storage
                // The Node is currently in shutting down state, so no incoming messages will be processed by the message processors
                IxianHandler.localStorage.stop();

                // Stop the stream processor, it includes pending messages
                streamProcessor.stop();

                // Stop everything else storage related
                MiniAppManager.stop();

                /* The packets of the sync before the storages. A stored header says "the transactions up to here are in the wallet list": no header may be stored after a
                 * packet of transactions was refused. The queue ends first (it takes no packet after the one it works on), then the header check. At most 2 s here: an
                 * iPhone ends the app after some seconds, and one packet can hold 250 headers. The header storage closes before the wallet list, so a packet that is
                 * still in work after the 2 s can only store a transaction without its header, and that one comes again. */
                Task packets = Task.Run(() => { try { NetworkQueue.stop(); } finally { tiv.stop(); } });
                try { packets.Wait(2000); } catch (Exception) { }
                // Stop the block storage, then the wallet list
                try { storage.stopStorage(); } finally { activityStorage.stopStorage(); }
                // Both are closed. The rest of the wait has no limit: a new start must not meet a queue that still ends
                try { packets.Wait(); } catch (Exception e) { Logging.error("Error while stopping the packets " + e); }

                TransferManager.stop();

                PeerStorage.savePeersFile(true);

                // Stop everything else

                // Stop the keepalive thread
                PresenceList.stopKeepAlive();

                // Stop the API server
                if (apiServer != null)
                {
                    apiServer.stop();
                    apiServer = null;
                }

                // Stop everything network related
                NetworkClientManager.stop();
                StreamClientManager.stop();

                UpdateVerify.stop();

                pause();
                // The message that a pass works on is finished before the caller deletes the account. A request with no answer is not waited for: its pass writes nothing more
                if (!Task.WaitAll(new[] { mainLoopTask, updateUITask }, LOOP_END_MS))
                {
                    Logging.info("A pass of the node loop waits for an answer; it ends by itself");
                }

                Logging.info("Node stopped");
            }
        }

        /* The loops get the word to stop; nobody waits for them. A pass can be in a request of Core that has no time limit (.NET: 100 s for each), and this runs on the main
         * thread: at each leave, on Windows at each change of the window. The pass ends by itself after that request, resume() lets the next loop begin only then, and what
         * it fetched is on disk before the server forgets it (StreamProcessor.receiveData). */
        public static void pause()
        {
            lock (startLock)
            {
                if (ctsLoop == null)
                {
                    return;
                }

                IxianHandler.localStorage?.flush();
                storage?.sleep();
                activityStorage?.sleep();

                ctsLoop.Cancel();
                ctsLoop = null;   // not disposed: a pass that is still in work reads its token
            }
        }

        public static void resume()
        {
            lock (startLock)
            {
                if (!running || ctsLoop != null)
                {
                    return;
                }

                ctsLoop = new CancellationTokenSource();
                CancellationToken ct = ctsLoop.Token;
                // Each loop after the one before it: never two at a time
                mainLoopTask = mainLoopTask.ContinueWith(_ => mainLoop(ct), TaskScheduler.Default).Unwrap();
                updateUITask = updateUITask.ContinueWith(_ => updateUILoop(ct), TaskScheduler.Default).Unwrap();
            }
        }

        public override bool isAcceptingConnections()
        {
            // TODO TODO TODO TODO implement this properly
            return false;
        }

        public override void shutdown()
        {
            HomePage.InstanceOrNull()?.stop();   // never builds the page
            stop();
        }

        public override ulong getLastBlockHeight()
        {
            Block? block = tiv.getLastBlockHeader();
            if (block == null)
            {
                return 0;
            }
            return block.blockNum;
        }

        public override int getLastBlockVersion()
        {
            Block? block = tiv.getLastBlockHeader();
            if (block == null
                || block.version < Block.maxVersion)
            {
                // TODO Omega force to v10 after upgrade
                return Block.maxVersion - 1;
            }
            return block.version;
        }

        public override bool addIncomingTransaction(Transaction tx)
        {
            if (tx.timeStamp == 0)
            {
                tx.timeStamp = Clock.getTimestamp();
            }
            if (IxianHandler.addTransactionToActivityStorage(activityStorage, tx))
            {
                UIHelpers.shouldRefreshTransactions = true;
                return PendingTransactions.addIncomingTransaction(tx);
            }
            return false;
        }

        public override bool addTransaction(Transaction tx, List<Address> relayNodeAddresses, List<ExtendedAddress>? extendedAddresses, byte[]? requestId, bool force_broadcast)
        {
            if (tx.timeStamp == 0)
            {
                tx.timeStamp = Clock.getTimestamp();
            }
            if (IxianHandler.addTransactionToActivityStorage(activityStorage, tx))
            {
                UIHelpers.shouldRefreshTransactions = true;
                if (PendingTransactions.addOutgoingTransaction(tx, relayNodeAddresses))
                {
                    foreach (var address in relayNodeAddresses)
                    {
                        NetworkClientManager.sendToClient(address, ProtocolMessageCode.transactionData2, tx.getBytes(true, true));
                    }

                    if (extendedAddresses != null)
                    {
                        foreach (ExtendedAddress extendedAddress in extendedAddresses)
                        {
                            Friend? friend = FriendList.getFriend(extendedAddress.RoutingAddress);
                            byte[]? txRequestId = requestId;
                            if (friend != null)
                            {
                                FriendMessage? friend_message = Node.addMessageWithType(requestId, FriendMessageType.sentFunds, friend.walletAddress, 0, tx.getTxIdString(), true);
                                txRequestId = friend_message.id;
                            }
                            CoreStreamProcessor.transactionSend(tx, extendedAddresses, txRequestId);
                        }
                    }
                    return true;
                }
            }
            return false;
        }

        public override Block? getLastBlock()
        {
            return tiv.getLastBlockHeader();
        }

        // Returns the current wallet's usable balance
        public static IxiNumber getAvailableBalance()
        {
            IxiNumber currentBalance = 0;
            foreach (var balance in IxianHandler.balances)
            {
                currentBalance += balance.Value.balance;
            }
            currentBalance -= PendingTransactions.getPendingSendingTransactionsAmount();

            return currentBalance;
        }

        public override void parseProtocolMessage(ProtocolMessageCode code, byte[] data, RemoteEndpoint endpoint)
        {
            ProtocolMessage.parseProtocolMessage(code, data, endpoint);
        }

        public static void onLowMemory()
        {
            // First write each channel that has an arrival which is not on disk yet (ArrivalGuard), then the flush.
            CoreMessageWriter.arrivals.afterPushBatch(CoreMessageWriter.instance);
            IxianHandler.localStorage?.flush();
            storage?.sleep();
            activityStorage?.sleep();
            var pages = Utils.getChatPages();
            List<Address> excludeAddresses = new();
            foreach (var p in pages)
            {
                excludeAddresses.Add(p.friend.walletAddress);
            }
            // Never free a chat with an arrival in the last ArrivalGuard.RECENT_MS: a message that came after the write above
            // is only in the list that Core frees.
            var recent = CoreMessageWriter.arrivals.recentAddresses(CoreMessageWriter.nowMs());
            if (recent.Count > 0)
            {
                lock (FriendList.friends)
                {
                    foreach (var f in FriendList.friends)
                    {
                        if (recent.Contains(f.walletAddress.ToString()))
                        {
                            excludeAddresses.Add(f.walletAddress);
                        }
                    }
                }
            }
            FriendList.onLowMemory(excludeAddresses);
            // The closed Account page is kept warm in a hidden WebView: the first thing to give back. On iOS the system can
            // also end the process of a hidden WebView, and the page would come back empty.
            SPIXI.SpixiContentPage.disposeParkedOverlay();
            // The spare chat page is a hidden WebView too. Without it the next chat only opens more slowly.
            SPIXI.SpixiContentPage.dropSpareChat("lowmem");
        }

        public override Block? getBlockHeader(ulong blockNum)
        {
            return storage.getBlock(blockNum);
        }

        public override IxiNumber getMinSignerPowDifficulty(ulong blockNum, int curBlockVersion, long curBlockTimestamp)
        {
            return tiv.getMinSignerPowDifficulty(blockNum, curBlockVersion, curBlockTimestamp);
        }

        private static void updateIxiPrice(CancellationToken ct)
        {
            using (HttpClient client = new())
            {
                try
                {
                    HttpContent httpContent = new StringContent("", Encoding.UTF8, "application/x-www-form-urlencoded");
                    var response = client.PostAsync(Config.priceServiceUrl, httpContent, ct).Result;
                    string body = response.Content.ReadAsStringAsync().Result;

                    dynamic obj = JsonConvert.DeserializeObject(body);
                    JObject jObject = (JObject)obj;
                    fiatPrice = new IxiNumber((string)jObject["ixicash"]["usd"]);
                }
                catch (Exception e)
                {
                    if (ct.IsCancellationRequested) return;   // not asked to the end: the next pass asks again
                    Logging.error("Exception occured in checkPrice: " + e);
                }
            }
            lastPriceUpdate = Clock.getTimestamp();
        }

        public override RegisteredNameRecord getRegName(byte[] name, bool useAbsoluteId = true)
        {
            throw new NotImplementedException();
        }

        public override byte[]? getBlockHash(ulong blockNum)
        {
            var tsd = storage.getBlockTotalSignerDifficulty(blockNum);
            return tsd.blockHash;
        }

        public static FriendMessage? addMessageWithType(byte[]? id, FriendMessageType type, Address wallet_address, int channel, string message, bool local_sender = false, Address? sender_address = null, long timestamp = 0, bool fire_local_notification = true, bool alert = true, int payable_data_len = 0)
        {
            return addMessageWithType(type, wallet_address, channel, new ChatStreamMessage(id, message, 0, false), local_sender, sender_address, timestamp, fire_local_notification, alert, payable_data_len);
        }

        /* An inline voice message: "🎤 Voice message (0:12)". Only the first part of the text is read, for the length; no text
         * of the message goes into the notification. null = not a voice message, or a bot room, where such a text is shown as
         * plain text: the caller then takes the text of the type. */
        private static string? voiceNotificationText(Friend friend, FriendMessageType type, FriendMessage? friend_message)
        {
            if (type != FriendMessageType.standard || friend_message == null || !VoiceCodec.rendersAsVoice(friend.bot)
                || !VoiceCodec.tryPeekInline(friend_message.message, out int durMs))
            {
                return null;
            }
            return "🎤 " + VoiceCodec.lengthLabel(SpixiLocalization._SL("chat-voice-message-length"), durMs);
        }

        /* The same for a voice message that comes as a FILE, by the rule of its row (ReplyQuote.excerptOf). The name in the
         * header is only tested, never shown. null = not a voice file, or a bot room: the caller takes the
         * text of a file offer. */
        private static string? voiceFileNotificationText(Friend friend, FriendMessage? friend_message)
        {
            if (friend_message == null || !VoiceCodec.rendersAsVoice(friend.bot)
                || !SharedItems.parseFileHeader(friend_message.message, out string name, out _)
                || ReplyQuote.excerptOf(FriendMessageType.fileHeader, friend_message.message, name, false) != ReplyQuote.VoiceFileExcerpt)
            {
                return null;
            }
            return "🎤 " + (SpixiLocalization._SL("chat-voice-message") ?? "Voice message");
        }

        /* The text of each type. _SL answers null for a key that the language does not have: each branch has an English text.
         * The end of a call takes the default: it does not say that the call was missed. */
        private static string notificationTextForType(FriendMessageType type)
        {
            string key, fallback;
            switch (type)
            {
                case FriendMessageType.voiceCall: key = "notification-incoming-call"; fallback = "Incoming call"; break;
                case FriendMessageType.sentFunds: key = "notification-payment-message"; fallback = "New payment message"; break;   // the contact's word: no payment was checked when this text shows
                case FriendMessageType.requestFunds: key = "notification-payment-request"; fallback = "Payment request"; break;
                case FriendMessageType.appSession: key = "notification-app-invite"; fallback = "App invite"; break;
                case FriendMessageType.fileHeader: key = "notification-file-neutral"; fallback = "New file"; break;   // not for a file offer: fileOfferNotificationText
                case FriendMessageType.requestAdd: key = "notification-contact-request"; fallback = "Contact request"; break;
                default: key = "notification-new-message"; fallback = "New Message"; break;
            }
            return SpixiLocalization._SL(key) ?? fallback;
        }

        /* A file OFFER: nothing is received yet (the bytes come after Accept), so the text says what the sender did, and never
         * the name of the file, because a notification can stand on the lock screen. 1:1: "Sent you a file"; a room:
         * "<member> sent a file"; with the sender name switched off, or a member with no usable name: "New file". For an image
         * (by the extension) "photo" stands in place of "file". The choice is in FileRowRules. After a failure: "New file". */
        private static string fileOfferNotificationText(Friend friend, FriendMessage friend_message, Address? sender_address)
        {
            try
            {
                bool isPhoto = SharedItems.parseFileHeader(friend_message.message, out string fileName, out _) && SharedItems.isImageName(fileName);
                bool isRoom = friend.type == FriendType.Group || friend.bot;
                bool showSender = SNotificationPrefs.showSenderName;
                string member = "";
                Address? who = friend_message.senderAddress ?? sender_address;
                if (isRoom && showSender && who != null)
                {
                    member = SMemberName.orContact(friend, who);
                }
                string key = FileRowRules.fileNotificationKey(isPhoto, isRoom, showSender, member, out string? memberArg);
                return FileRowRules.fileNotificationText(key, SpixiLocalization._SL(key), memberArg);
            }
            catch (Exception)
            {
                return SpixiLocalization._SL("notification-file-neutral") ?? "New file";
            }
        }

        public static FriendMessage? addMessageWithType(FriendMessageType type, Address wallet_address, int channel, ChatStreamMessage chat_stream_message, bool local_sender = false, Address? sender_address = null, long timestamp = 0, bool fire_local_notification = true, bool alert = true, int payable_data_len = 0)
        {
            var formerLast = SLastMessage.before(wallet_address); (FriendMessage? message, bool updated) friend_message_with_status;
            try { friend_message_with_status = FriendList.addMessageWithType(type, wallet_address, channel, chat_stream_message, local_sender, sender_address, timestamp, fire_local_notification, payable_data_len); }
            catch (Exception) { CoreMessageWriter.arrivals.markDirty(wallet_address.ToString(), channel); throw; }   // Core can have the row in memory already when the storage stops: the next batch writes it
            var friend_message = friend_message_with_status.message;
            if (friend_message != null)
            {
                // FIRST, before anything below can return: Core writes this message to disk later, from its memory. The guard
                // keeps the message until then (ArrivalGuard.cs).
                CoreMessageWriter.arrivals.note(wallet_address.ToString(), channel, friend_message, CoreMessageWriter.nowMs(), friend_message_with_status.updated);

                bool oldMessage = false;

                Friend friend = FriendList.getFriend(wallet_address); if (!friend_message_with_status.updated) { SThreads.arrived(friend, channel, friend_message); SLastMessage.stored(friend, friend_message, formerLast); }

                /* Give a message of a bot room its sender back. The Friend of a bot room is a FriendType.Normal, and Core stores
                 * no sender address for a message of that type. The name of the sender, the short address, a later nickname and
                 * the avatar (its file has the address as the name) all need it. Only the address that the caller gave, and
                 * only when Core left none: a private group keeps its own, and a 1:1 chat gives none. */
                if (friend != null
                    && friend.bot
                    && sender_address != null
                    && friend_message.senderAddress == null)
                {
                    friend_message.senderAddress = sender_address;
                    // Core asked for the write before the address was back. Ask again, so that the address is on disk too.
                    try
                    {
                        IxianHandler.localStorage.requestWriteMessages(wallet_address, channel);
                    }
                    catch (Exception e)
                    {
                        Logging.warn("Could not re-request a message write after restoring the bot sender address: " + e);
                    }
                }

                if (!friend.online)
                {
                    StreamProcessor.fetchFriendsPresence(friend, true);
                }

                // Check if the message was sent before the friend was added to the contact list
                if (friend.addedTimestamp > friend_message.timestamp)
                {
                    oldMessage = true;
                }
                
                /* The unread count: only what UnreadRule.countsAsUnread admits (an incoming message, file, payment, payment
                 * request or app invite). `read` alone cannot decide: Core leaves it false for my own messages too. An incoming
                 * call counts when it ENDS missed (VoIPManager), not here. */
                if (!UIHelpers.isMessageSeenNow(friend, channel)
                    &&!friend_message.read)
                {
                    // Increase the unread counter if this is a new message that the rule counts
                    if (!oldMessage
                        && UnreadRule.countsAsUnread(type, local_sender, friend_message_with_status.updated, UnreadRule.isSystemLineId(friend_message.id)))
                        SThreads.count(friend, channel);

                    friend.saveMetaData();
                }

                // If a chat page is visible, insert the message directly
                if (friend_message_with_status.updated)
                {
                    /* Core returns an update before it sets metaData.lastMessage, and that is a COPY of the message, not the
                     * object of the list: the row in the chats list would keep the old text. So when the updated message IS the
                     * last one of this chat (id and channel), copy it again, BEFORE the row is pushed below. */
                    try
                    {
                        FriendMessage? last = friend.metaData.lastMessage;
                        // not for a bot room: its streams raise the sequence too, and that is no edit
                        if (!friend.bot && last != null && last.id != null && friend_message.id != null
                            && friend.metaData.lastMessageChannel == channel
                            && last.id.SequenceEqual(friend_message.id))
                        {
                            friend.metaData.setLastMessage(friend_message, channel);
                            friend.saveMetaData();
                        }
                    }
                    catch (Exception e)
                    {
                        Logging.warn("addMessageWithType: the last-message copy was not refreshed (" + e.GetType().Name + ")");
                    }
                    UIHelpers.updateMessage(friend, channel, friend_message);
                }
                else
                {
                    UIHelpers.insertMessage(friend, channel, friend_message); Utils.getChatPage(friend)?.rowElsewhere(friend_message, channel); SAgentWork.answered(friend, channel, friend_message);
                }

                // The row of this chat went out above. Only a message that also changes the directory asks for the whole list.
                if (ChatRowRule.changesDirectory(type, UnreadRule.isSystemLineId(friend_message.id), friend.approved && (friend.bot || friend.state == FriendState.Approved)))   // a bot room can stay "request sent" after it accepted
                {
                    UIHelpers.shouldRefreshContacts = true;
                }

                /* Only for a new message. An update (an edit, a part of a stream) changes a message that is already here: no
                 * notification, no SSystemAlert.flash and no in-app sound, for my own edit too. */
                if (oldMessage == false && !friend_message_with_status.updated)
                {
                    // Send a local push notification if Spixi is not in the foreground
                    if (fire_local_notification && !local_sender)
                    {
                        if (App.isInForeground == false || !UIHelpers.isMessageSeenNow(friend, channel))
                        {
                            // don't fire notification for nickname and avatar
                            if (!friend_message.id.SequenceEqual(new byte[] { 4 }) && !friend_message.id.SequenceEqual(new byte[] { 5 })
                                && !UnreadRule.isAddedToGroupLineId(friend_message.id))   // nor for the line "added you to this group"
                            {
                                // One place answers "may this chat notify": the main switch, the mute of a group or a bot room, the
                                // mute of a contact. Do not test friend.bot here: a private group can be muted too, and its `bot` is false.
                                if (SNotificationPrefs.shouldNotify(friend))
                                {
                                    int unreadCount = SChatPrefs.unreadTotalForBadge();   // the count on the app icon: muted chats are not in it
                                    // One text for each type of message; the text of the message itself is never in it.
                                    string notifText = type == FriendMessageType.fileHeader
                                        ? (voiceFileNotificationText(friend, friend_message) ?? fileOfferNotificationText(friend, friend_message, sender_address))   // a voice file has its own text
                                        : voiceNotificationText(friend, type, friend_message) ?? notificationTextForType(type);
                                    if (SNotificationPrefs.showSenderName)
                                    {
                                        // The name of the chat (the contact or the room) stands in front, unless the user switched it off.
                                        // displayNameFor cleans and shortens it: the name comes from the other side and can be a whole address.
                                        string senderName = SNotificationPrefs.displayNameFor(friend);
                                        if (!string.IsNullOrEmpty(senderName))
                                        {
                                            notifText = senderName + ": " + notifText;
                                        }
                                    }

                                    // The id comes from the CHAT, not from the message: the next message of a chat replaces its
                                    // notification, so a chat has one. chatUnread lets the platform say "N new messages".
                                    int chatUnread = friend.getUnreadMessageCount(); SThreads.noticed(friend, channel);
                                    // A call has another id than the messages of the same chat: they go to different channels, and a text
                                    // after a missed call must not replace the notification of that call. The id is made in one place,
                                    // because VoIPManager and the chat page must cancel the same one.
                                    bool isCallNotif = type == FriendMessageType.voiceCall;
                                    int notifId = SNotificationPrefs.notificationIdFor(friend.walletAddress, isCallNotif);
                                    // A notification can make a sound of its own. This line tells it from an in-app sound in the log: call or
                                    // message, and alert, never an address. "attempt": it stands before the call and does not know the result.
                                    // The push that Android shows with the app closed is logged under [NOTIFDIAG], not here.
                                    Logging.info("SND notif attempt: " + (isCallNotif ? "call" : "message") + " alert=" + alert);
                                    SPushService.showLocalNotification(notifId, "Spixi", notifText, friend.walletAddress.ToString(), alert, unreadCount, isCallNotif ? "call" : "message", chatUnread);
                                    SPushService.clearRemoteNotifications(unreadCount);
                                }
                            }
                        }
                    }

                    SSystemAlert.flash();

                    /* The in-app sound: only while the app is in front AND the user sees this chat, which is exactly where the
                     * notification above is not shown, so one message never makes two sounds. It is silent where the notification
                     * is silent by design: a caller that wants no notification or no alert, the lines that carry a nickname or an
                     * avatar, the line "added you to this group", a muted chat. Payments and calls make no in-app sound at all (a
                     * call has its ringtone); the notification of a payment can still make the sound of its channel. */
                    bool soundable = fire_local_notification
                        && alert
                        // the opposite of the test at the notification above
                        && App.isInForeground && UIHelpers.isMessageSeenNow(friend, channel)
                        && type != FriendMessageType.sentFunds
                        && type != FriendMessageType.requestFunds
                        && type != FriendMessageType.voiceCall
                        && type != FriendMessageType.voiceCallEnd
                        && !friend_message.id.SequenceEqual(new byte[] { 4 })
                        && !friend_message.id.SequenceEqual(new byte[] { 5 })
                        && !UnreadRule.isAddedToGroupLineId(friend_message.id);
                    if (!soundable)
                    {
                        // no in-app sound for this message
                    }
                    else if (local_sender)
                    {
                        // The mute of the chat, NOT the main switch for notifications: with that switch off, sending and receiving
                        // must still sound alike.
                        if (!SNotificationPrefs.isChatMuted(friend))
                        {
                            // This line says why the sound plays; SSounds.play writes which file.
                            Logging.info("SND-1 message-sent sound: type=" + type);
                            SSounds.messageSent();
                        }
                    }
                    else if (!SNotificationPrefs.isChatMuted(friend))
                    {
                        Logging.info("SND-1 message-received sound: type=" + type);
                        SSounds.messageReceived();
                    }
                }
            }
            return friend_message;
        }

        static public IxiNumber calculateTransactionFeeFromAvailableBalance(Address fromAddress, ExtendedAddress toAddress)
        {
            IxiNumber amount = getAvailableBalance();
            var prepTx = prepareTransactionFrom(fromAddress, toAddress, amount, false);
            var amountDiff = (prepTx.transaction.amount + prepTx.transaction.fee) - amount;
            prepTx = prepareTransactionFrom(fromAddress, toAddress, amount - amountDiff, false);
            amountDiff = (prepTx.transaction.amount + prepTx.transaction.fee) - (amount - amountDiff);
            return amountDiff;
        }

        static public IxiNumber calculateTransactionFee(Address fromAddress, ExtendedAddress toAddress, IxiNumber amount)
        {
            var prepTx = prepareTransactionFrom(fromAddress, toAddress, amount, false);
            var amountDiff = (prepTx.transaction.amount + prepTx.transaction.fee) - amount;
            return amountDiff;
        }

        static public (Transaction? transaction, List<Address>? relayNodeAddresses, List<ExtendedAddress>? extendedAddresses) prepareTransactionFrom(Address fromAddress, ExtendedAddress toAddress, IxiNumber amount, bool check_balance = true)
        {
            IxiNumber fee = ConsensusConfig.forceTransactionPrice;
            Dictionary<Address, ToEntry> toList = new(new AddressComparer());
            Address pubKey = new(IxianHandler.getWalletStorage().getPrimaryPublicKey());

            if (!IxianHandler.getWalletStorage().isMyAddress(fromAddress))
            {
                Logging.info("From address is not my address.");
                return (null, null, null);
            }

            Dictionary<byte[], IxiNumber> fromList = new(new ByteArrayComparer())
            {
                { IxianHandler.getWalletStorage().getAddress(fromAddress).nonce, amount }
            };

            List<ExtendedAddress> extendedAddresses = new List<ExtendedAddress>();

            toList.AddOrReplace(toAddress.PaymentAddress, new ToEntry(Transaction.getExpectedVersion(IxianHandler.getLastBlockVersion()), amount, toAddress.Tag));

            if (toAddress.Flag != AddressPaymentFlag.Primary)
            {
                extendedAddresses.Add(toAddress);
            }

            List<Address> tmpRelayNodeAddresses = NetworkClientManager.getRandomConnectedClientAddresses(2);
            List<Address> relayNodeAddresses = new List<Address>();
            IxiNumber relayFee = 0;
            foreach (Address relayNodeAddress in tmpRelayNodeAddresses)
            {
                if (toList.ContainsKey(relayNodeAddress))
                {
                    continue;
                }
                var tmpFee = fee > ConsensusConfig.transactionDustLimit ? fee : ConsensusConfig.transactionDustLimit;
                ToEntry toEntry = new ToEntry(getExpectedVersion(IxianHandler.getLastBlockVersion()),
                                              tmpFee,
                                              null,
                                              null);
                relayNodeAddresses.Add(relayNodeAddress);
                toList.Add(relayNodeAddress, toEntry);
                relayFee += tmpFee;
            }

            // Prepare transaction to calculate fee
            Transaction transaction = new((int)Transaction.Type.Normal, fee, toList, fromList, pubKey, IxianHandler.getHighestKnownNetworkBlockHeight());

            relayFee = 0;
            foreach (Address relayNodeAddress in relayNodeAddresses)
            {
                var tmpFee = transaction.fee > ConsensusConfig.transactionDustLimit ? transaction.fee : ConsensusConfig.transactionDustLimit;
                toList[relayNodeAddress].amount = tmpFee;
                relayFee += tmpFee;
            }

            byte[] first_address = fromList.Keys.First();
            fromList[first_address] = fromList[first_address] + relayFee + transaction.fee;
            if (check_balance)
            {
                IxiNumber wal_bal = IxianHandler.getWalletBalance(new Address(transaction.pubKey.addressNoChecksum, first_address));
                if (fromList[first_address] > wal_bal)
                {
                    IxiNumber maxAmount = wal_bal - transaction.fee;

                    if (maxAmount < 0)
                        maxAmount = 0;

                    Logging.info("Insufficient funds to cover amount and transaction fee.\nMaximum amount you can send is {0} IXI.\n", maxAmount);
                    return (null, null, null);
                }
            }
            // Prepare transaction with updated "from" amount to cover fee
            transaction = new((int)Transaction.Type.Normal, fee, toList, fromList, pubKey, IxianHandler.getHighestKnownNetworkBlockHeight());
            return (transaction, relayNodeAddresses, extendedAddresses);
        }

        static public Transaction sendTransactionFrom(Address fromAddress, ExtendedAddress toAddress, IxiNumber amount, byte[]? requestId)
        {
            var prepTx = prepareTransactionFrom(fromAddress, toAddress, amount);
            var transaction = prepTx.transaction;
            var relayNodeAddresses = prepTx.relayNodeAddresses;
            // Send the transaction
            if (IxianHandler.addTransaction(transaction, relayNodeAddresses, prepTx.extendedAddresses, requestId, true))
            {
                Logging.info("Sending transaction, txid: {0}", transaction.getTxIdString());
                return transaction;
            }
            else
            {
                Logging.warn("Could not send transaction, txid: {0}", transaction.getTxIdString());
            }
            return null;
        }
    }
}

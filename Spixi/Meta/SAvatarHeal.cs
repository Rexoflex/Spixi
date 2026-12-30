/* The app half of AvatarHealRules.cs: Core's contacts, Core's two picture messages, and the marks in the file that no backup takes
 * (SLocalOnlyStore; the account wipe empties it). Any thread may call; nothing here throws. A log line holds fixed words and an
 * exception type only. */
using IXICore;
using IXICore.Meta;
using IXICore.Network;
using IXICore.Streaming;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;

namespace SPIXI.Meta;

public static class SAvatarHeal
{
    private static readonly AvatarHeal heal = new AvatarHeal(new App());

    /** An account backup was put in place, with its contacts (LaunchPage). */
    public static void restored() => quiet(heal.restored);

    /** Another account begins on this device: a new one, or a wallet file, which brings no contacts. */
    public static void clear() => quiet(heal.clear);

    /** One pass of the loop of the node. */
    public static void step() => quiet(heal.step);

    /** The load of a chat page, not on the UI thread. */
    public static void chatOpened(Friend? f) => quiet(() => { if (f != null) heal.chatOpened(contact(f)); });

    /** The message with a picture, also an empty one. Only a contact's own: in a room `sender` names who sent it. */
    public static void answered(Friend? f, Address? sender) => quiet(() => { if (f != null && sender == null) heal.answered(f.walletAddress.ToString()); });

    /** Also called when only the history of a chat was deleted: then the contact stays, and so does the day of his question. */
    public static void forget(string address) => quiet(() => { if (friend(address) == null) heal.forget(address); });

    private static Friend? friend(string address) { lock (FriendList.friends) return FriendList.getFriend(new Address(address)); }

    private static HealContact contact(Friend f) => new HealContact(f.walletAddress.ToString(), f.type == FriendType.Normal, f.bot,
        f.approved && f.state == FriendState.Approved, f.handshakeStatus, f.pendingDeletion, IxianHandler.isMyAddress(f.walletAddress));

    private static void quiet(Action act)
    {
        try { act(); } catch (Exception e) { Logging.warn("[AVATARHEAL] failed (" + e.GetType().Name + ")"); }
    }

    private sealed class App : IAvatarHealEffects
    {
        public bool ready() => Node.isRunning && IxianHandler.wallets.Count > 0 && NetworkClientManager.getConnectedClients(true).Length > 0;
        public long now() => DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        public long tick() => Environment.TickCount64;

        public List<HealContact> contacts()
        {
            lock (FriendList.friends) return FriendList.friends.Select(contact).ToList();
        }

        public bool hasPicture(string address) => IxianHandler.localStorage.getAvatarPath(address) != null;
        public bool hasOwnPicture() => File.Exists(IxianHandler.localStorage.getOwnAvatarPath(false));
        public void ask(string address) => quiet(() => { if (friend(address) is Friend f) Node.streamProcessor.askAvatar(f); });
        public void sendOwn(string address) => quiet(() => { if (friend(address) is Friend f) CoreStreamProcessor.sendAvatar(f); });
        public string load(string key) => SLocalOnlyStore.get(key);
        public void save(string key, string value) => SLocalOnlyStore.set(key, value);
    }
}

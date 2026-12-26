/* The community room — the PURE half: the mark of a room, the search for the addresses of a room, the order of the rows, the ids
 * and the hash of a row. A community room is a local group friend with a mark; it never uses the message path of a group.
 * No MAUI, no Core type: the harness runs it (scripts/csh/CommunityTests.cs). Contract: docs/contract-commb1.md. */
using System;
using System.Buffers.Binary;
using System.Collections.Generic;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;

namespace SPIXI;

public static class CommunityRules
{
    /** The room word. It stands only in the list of a room that this app made, never in our answer and never in a received list. */
    public const string RoomId = "spixi.community.room.1";
    public const int RandomIdLength = 16;

    /** The fixed address that the anchor of each room is derived from: 45 bytes, the first one 1. */
    public static byte[] tagAddress() => Encoding.ASCII.GetBytes("\u0001spixi.community.anchor.tag.fixed.constant.01");

    /** The mark: the room word, the address of the community contact, the random id of the room. */
    public static List<byte[]> mark(byte[] contact, byte[] randomId) => new() { Encoding.UTF8.GetBytes(RoomId), contact, randomId };

    public static bool hasMark(IEnumerable<byte[]>? list) => SpixiProtocols.supports(list, RoomId);

    /** The contact and the random id of a whole mark; false when the list is not exactly what mark() makes. */
    public static bool readMark(IReadOnlyList<byte[]>? list, out byte[] contact, out byte[] randomId)
    {
        bool whole = list != null && list.Count == 3 && hasMark(new[] { list[0] }) && list[1]?.Length is 33 or 45 && list[2]?.Length == RandomIdLength;
        (contact, randomId) = whole ? (list![1], list[2]) : (Array.Empty<byte>(), Array.Empty<byte>());
        return whole;
    }

    /** A received list without the room word, and only without this word; a list that does not hold it comes back as it is. */
    public static List<byte[]>? received(List<byte[]>? list) => hasMark(list) ? list!.FindAll(id => !hasMark(new[] { id })) : list;

    /** Does `bytes` hold one of the addresses, at any place? */
    public static bool holds(ReadOnlySpan<byte> bytes, byte[][] addresses)
    {
        foreach (byte[] a in addresses)
        {
            if (bytes.IndexOf(a) >= 0)
            {
                return true;
            }
        }
        return false;
    }

    /** The storage stamp of a new row: the clock, but always after the newest row of its channel. */
    public static long stamp(long now, long newest) => Math.Max(now, newest + 1);

    // ---- the ids of the rows: a tag of 4 bytes, the channel, the number of the message
    private const uint MessageTag = 0x434D5231, LineTag = 0x434D4C31;

    public static byte[] messageId(int channel, long number)
    {
        byte[] id = new byte[16];
        BinaryPrimitives.WriteUInt32BigEndian(id, MessageTag);
        BinaryPrimitives.WriteInt32BigEndian(id.AsSpan(4), channel);
        BinaryPrimitives.WriteInt64BigEndian(id.AsSpan(8), number);
        return id;
    }

    /** The id of a line that the app writes itself: another tag, so it has no number. */
    public static byte[] lineId()
    {
        byte[] id = Guid.NewGuid().ToByteArray();
        BinaryPrimitives.WriteUInt32BigEndian(id, LineTag);
        return id;
    }

    private const string OwnNumber = "c:";
    /** transferId of my own row, whose id is the random one that it got at the tap. */
    public static string ownNumber(long number) => OwnNumber + number.ToString(CultureInfo.InvariantCulture);

    /** The number of a row; 0 = it has none (a line of the app, or my own row that still waits). */
    public static long numberOf(byte[]? id, string? transferId, bool mine)
    {
        if (id != null && id.Length == 16 && BinaryPrimitives.ReadUInt32BigEndian(id) == MessageTag)
        {
            return BinaryPrimitives.ReadInt64BigEndian(id.AsSpan(8));
        }
        return mine && transferId != null && transferId.StartsWith(OwnNumber, StringComparison.Ordinal)
            && long.TryParse(transferId.AsSpan(OwnNumber.Length), NumberStyles.None, CultureInfo.InvariantCulture, out long n) ? n : 0;
    }

    /** What must be on the disk of a row: its text and its hearts. A blank text is a deleted row. Tips are not part of it. */
    public static string rowHash(string text, IEnumerable<string> likes)
    {
        List<string> parts = new(likes);
        parts.Sort(StringComparer.Ordinal);
        parts.Insert(0, text);
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(string.Join('\0', parts))), 0, 8);
    }

    // ---- the state file and the window of a list
    public const int StateRows = 300;
    public const long StateMs = 2000;
    /** The state is written after about 2 s, or when 300 rows wait. */
    public static bool stateDue(int rows, long waitedMs) => rows >= StateRows || waitedMs >= StateMs;

    /** The count of a read that comes from the disk. It is never 100, the count of a read from memory. */
    public static int window(long rows) => rows == 100 ? 101 : (int)Math.Clamp(rows, 1, int.MaxValue / 2);

    /** The actions of the message menu that a read-only room still answers: a tip is refused with an answer for its sheet, a
     *  cancelled invite too, and the contact request goes to a person. Every other one stops before a local change. */
    public static string readOnlyAction(string action) => action is "tip" or "cancelInvite" or "sendContactRequest" ? action : "";
}

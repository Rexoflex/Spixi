/* The name of a member in a private group. The app that makes a group sends the names of its members one time, as it knows them at that
 * moment, and a contact whose nickname has not come yet has his address as his name. So the list of a group can hold an address in the
 * place of a name: it counts as "no name", and each caller goes on with its next source (the own contacts, then the address).
 * Pure: the harness runs it (scripts/csh/MemberNameTests.cs). The app half is SMemberName. */
using System;
using System.Linq;

namespace SPIXI;

public static class MemberNameRule
{
    // Core's addresses have 48 or 49 characters (version 0) or 65 (versions 1 and 2); the room is for a mark in front of one ("x…")
    private const int Shortest = 45, Longest = 70;
    private const string Base58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

    /** The shape of an address: one word of base58 letters and digits, as long as an address. The checksum is not looked at. */
    public static bool isAddress(string? name) => name != null && name.Length is >= Shortest and <= Longest && name.All(Base58.Contains);

    /** The name, or "" when there is none. */
    public static string orNone(string? name) => name == null || isAddress(name) ? "" : name;

    /** The name that the list of a room gives a member. Only a private group that shows its members is looked at. */
    public static string ofRoom(string? name, bool openGroup) => openGroup ? orNone(name) : name ?? "";
}

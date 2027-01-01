/* The name of a member in a private group. The app that makes a group sends the names of its members one time, as it knows them at that
 * moment, and a contact whose nickname has not come yet has his address as his name. So the list of a group can hold an address in the
 * place of a name: it counts as "no name", and each caller goes on with its next source: the own contacts, then the address, or, in a
 * group that hides its members, nothing (the page says "Hidden member").
 * The same rule (`shown`) holds for the nickname of a contact in a question, a notice, a list of C# and the message that makes a group: a
 * nickname in the shape of an address would show the address of another person. The pages have it as realNick (src/components/avatar.js).
 * Pure: the harness runs it (scripts/csh/MemberNameTests.cs). The app half is SMemberName. */
using System;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

namespace SPIXI;

public static class MemberNameRule
{
    // Core's addresses have 48 or 49 characters (version 0) or 65 (versions 1 and 2). The same limit as ADDRESS_MIN_CHARS of the pages.
    private const int Shortest = 40;
    private const string Base58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

    /** The nickname of a contact as it is, or "" when nothing of it can be seen or its letters and numbers are an address. Signs, blanks at
     *  the ends and unseen characters do not hide an address, a word beside it does. A text with signs needs a small and
     *  a capital letter too, and digits in two places (letters between them): a mail address or a name with hyphens that has no digit, or
     *  one number, stays a name. No upper limit: a notice shows only the start of a long text. */
    public static string shown(string? name)
    {
        name ??= "";
        string seen = string.Concat(name.EnumerateRunes().Where(r => !isUnseen(r))).Trim(), word = string.Concat(seen.EnumerateRunes().Where(r => Rune.IsLetterOrDigit(r) || Rune.IsNumber(r) || isPlainBlank(r))).Trim();
        if (seen == "") return "";
        bool address = word.Length >= Shortest && word.All(Base58.Contains) && (word == seen || Regex.IsMatch(word, "[0-9][^0-9]+[0-9]") && word.Any(char.IsAsciiLetterLower) && word.Any(char.IsAsciiLetterUpper));
        return address ? "" : name;
    }

    private static bool isPlainBlank(Rune r) => r.Value is 0x20 or 0xA0 or 0x3000;

    /** A control or format character, a line or paragraph mark, a selector, and the fillers that are letters or signs and are drawn as nothing. A
     *  narrow blank is not one of them: inside a text it counts as a sign. */
    private static bool isUnseen(Rune r) => Rune.IsControl(r) || Rune.GetUnicodeCategory(r) is UnicodeCategory.Format or UnicodeCategory.LineSeparator or UnicodeCategory.ParagraphSeparator
        || r.Value is 0x034F or 0x115F or 0x1160 or 0x2800 or 0x3164 or 0xFFA0 or (>= 0xFE00 and <= 0xFE0F) or (>= 0xE0000 and <= 0xE0FFF);

    /** The name that the list of a room gives a member. Only a private group is looked at, one that hides its members too; a bot room gives its
     *  names as they are. */
    public static string ofRoom(string? name, bool privateGroup) => privateGroup ? shown(name) : name ?? "";
}

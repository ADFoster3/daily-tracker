using System.Text.RegularExpressions;

namespace DailyTracker.Api.Foods.Usda;

public static partial class SearchText
{
    private static readonly HashSet<string> Skipped = ["and", "or", "not", "the", "of", "with", "a"];

    // Splits text into lowercase words, dropping punctuation. USDA's search treats characters like
    // ( " and / as commands, and refuses the whole search if they don't add up.
    public static List<string> Words(string text)
    {
        var all = Word().Matches(text.ToLowerInvariant()).Select(m => m.Value).Distinct().ToList();
        // The "s" left over from "jerry's" would only get in the way.
        var useful = all.Where(word => !Skipped.Contains(word) && (word.Length > 1 || char.IsDigit(word[0]))).ToList();
        return (useful.Count > 0 ? useful : all).Take(6).ToList();
    }

    // Makes "eggs", "tomatoes" and "berries" match "egg", "tomato" and "berry".
    public static string Singular(string word) =>
        word.Length <= 3 || word.EndsWith("ss") ? word
        : word.EndsWith("ies") ? word[..^3] + "y"
        : word.EndsWith("oes") ? word[..^2]
        : word.EndsWith('s') ? word[..^1]
        : word;

    [GeneratedRegex(@"[\p{L}\p{Nd}]+")]
    private static partial Regex Word();
}

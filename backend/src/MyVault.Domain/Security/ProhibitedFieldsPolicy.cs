using System.Text.RegularExpressions;

namespace MyVault.Domain.Security;

public static partial class ProhibitedFieldsPolicy
{
    [GeneratedRegex(@"^(cvv|cvc|cid|pin|otp)$|atm.?pin|upi.?pin|banking.?password|card.?password", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex ProhibitedNameRegex();

    public static void EnsureAllowedFieldNames(IEnumerable<string> fieldNames)
    {
        foreach (var name in fieldNames)
        {
            if (ProhibitedNameRegex().IsMatch(name.Trim()))
            {
                throw new ArgumentException($"Prohibited security field '{name}' is not allowed.");
            }
        }
    }
}

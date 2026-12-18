using System.Text.RegularExpressions;

namespace MyVault.Domain.Security;

public static partial class LogRedactionHelper
{
    private static readonly HashSet<string> SensitiveHeaderNames = new(StringComparer.OrdinalIgnoreCase)
    {
        "Authorization",
        "Cookie",
        "Set-Cookie",
        "X-Api-Key"
    };

    [GeneratedRegex(@"(""(?:cardNumber|documentNumber|dek|passcode|recoveryPassphrase|accessToken|refreshToken|password|cvv|pin|otp)"":\s*"")([^""]*)("")", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex SensitiveJsonFieldRegex();

    public static string RedactHeaderValue(string headerName, string? value)
    {
        if (string.IsNullOrEmpty(value)) return string.Empty;
        return SensitiveHeaderNames.Contains(headerName) ? "[REDACTED]" : value;
    }

    public static string RedactJsonBody(string rawBody)
    {
        if (string.IsNullOrEmpty(rawBody)) return rawBody;
        return SensitiveJsonFieldRegex().Replace(rawBody, "$1[REDACTED]$3");
    }
}

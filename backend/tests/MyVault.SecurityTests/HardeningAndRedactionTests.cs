using MyVault.Domain.Security;

namespace MyVault.SecurityTests;

public sealed class HardeningAndRedactionTests
{
    [Fact]
    public void LogRedactionHelper_RedactsSensitiveHeadersAndJsonFields()
    {
        Assert.Equal("[REDACTED]", LogRedactionHelper.RedactHeaderValue("Authorization", "Bearer secret-jwt"));
        Assert.Equal("[REDACTED]", LogRedactionHelper.RedactHeaderValue("Cookie", "sid=123"));
        Assert.Equal("application/json", LogRedactionHelper.RedactHeaderValue("Content-Type", "application/json"));

        var raw = "{\"nickname\":\"Travel\",\"cardNumber\":\"4111222233334444\",\"dek\":\"abcd\"}";
        var redacted = LogRedactionHelper.RedactJsonBody(raw);

        Assert.DoesNotContain("4111222233334444", redacted);
        Assert.DoesNotContain("abcd", redacted);
        Assert.Contains("Travel", redacted);
    }
}

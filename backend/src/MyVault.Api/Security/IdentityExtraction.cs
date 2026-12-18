using System.Security.Claims;
using MyVault.Application.Auth;

namespace MyVault.Api.Security;

public static class IdentityExtraction
{
    public static AuthenticatedIdentity Extract(HttpContext context)
    {
        var user = context.User;
        var subject = user.FindFirstValue("sub")
            ?? user.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new UnauthorizedAccessException("Missing subject claim.");

        var email = user.FindFirstValue("email")
            ?? user.FindFirstValue(ClaimTypes.Email)
            ?? $"{subject}@unknown.local";

        var displayName = user.FindFirstValue("name") ?? user.FindFirstValue(ClaimTypes.Name);

        Guid? deviceId = null;
        if (context.Request.Headers.TryGetValue("X-Device-Id", out var rawDeviceId)
            && Guid.TryParse(rawDeviceId.FirstOrDefault(), out var parsedDeviceId))
        {
            deviceId = parsedDeviceId;
        }

        return new AuthenticatedIdentity(
            subject,
            email,
            displayName,
            deviceId,
            context.TraceIdentifier);
    }
}

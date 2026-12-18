using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MyVault.Api.Security;
using MyVault.Application.Settings;

namespace MyVault.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/settings/notifications")]
public sealed class NotificationSettingsController(NotificationSettingsUseCases useCases) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get(CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        return Ok(await useCases.GetPreferencesAsync(identity, ct));
    }

    [HttpPut]
    public async Task<IActionResult> Put([FromBody] UpdateNotificationPreferenceRequest req, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        return Ok(await useCases.UpdatePreferencesAsync(identity, req, ct));
    }
}

[ApiController]
[Authorize]
[Route("api/v1/notification-endpoints")]
public sealed class NotificationEndpointsController(NotificationSettingsUseCases useCases) : ControllerBase
{
    [HttpPut]
    public async Task<IActionResult> Put([FromBody] RegisterPushEndpointRequest req, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        await useCases.RegisterEndpointAsync(identity, req, ct);
        return NoContent();
    }
}

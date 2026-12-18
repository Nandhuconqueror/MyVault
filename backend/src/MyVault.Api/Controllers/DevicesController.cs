using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MyVault.Api.Security;
using MyVault.Application.Auth;

namespace MyVault.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public sealed class DevicesController(
    RegisterDeviceUseCase registerDevice,
    ListDevicesUseCase listDevices,
    RevokeDeviceUseCase revokeDevice) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<DeviceResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        var devices = await listDevices.ExecuteAsync(identity, ct);
        return Ok(devices);
    }

    [HttpPost]
    [ProducesResponseType(typeof(DeviceResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Register([FromBody] RegisterDeviceRequest request, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        var result = await registerDevice.ExecuteAsync(identity, request, ct);
        return Ok(result);
    }

    [HttpDelete("{deviceId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Revoke(Guid deviceId, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        await revokeDevice.ExecuteAsync(identity, deviceId, ct);
        return NoContent();
    }
}

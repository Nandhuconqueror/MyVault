using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MyVault.Api.Security;
using MyVault.Application.Auth;

namespace MyVault.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public sealed class MeController(GetOrCreateProfileUseCase getOrCreateProfile) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(MeResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Get(CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        var profile = await getOrCreateProfile.ExecuteAsync(identity, ct);
        return Ok(profile);
    }
}

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MyVault.Api.Security;
using MyVault.Application.Sync;

namespace MyVault.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/vault/wrapped-keys")]
public sealed class WrappedKeysController(AccountLifecycleUseCases useCases) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        return Ok(await useCases.ListWrappedKeysAsync(identity, ct));
    }

    [HttpPost]
    public async Task<IActionResult> Store([FromBody] StoreWrappedKeyRequest req, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        return Ok(await useCases.StoreWrappedKeyAsync(identity, req, ct));
    }
}

[ApiController]
[Authorize]
[Route("api/v1/account")]
public sealed class AccountController(AccountLifecycleUseCases useCases) : ControllerBase
{
    [HttpPost("export")]
    public async Task<IActionResult> Export(CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        return Ok(await useCases.ExportAccountDataAsync(identity, ct));
    }

    [HttpDelete]
    public async Task<IActionResult> Delete(CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        await useCases.DeleteAccountAsync(identity, ct);
        return NoContent();
    }
}

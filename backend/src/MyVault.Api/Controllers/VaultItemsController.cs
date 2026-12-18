using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MyVault.Api.Security;
using MyVault.Application.Vault;
using MyVault.Domain.Entities;

namespace MyVault.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/vault/items")]
public sealed class VaultItemsController(VaultItemUseCases useCases) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<VaultItemResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> List(
        [FromQuery] VaultItemType? itemType,
        [FromQuery] bool includeArchived = false,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        CancellationToken ct = default)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        var items = await useCases.ListAsync(identity, itemType, includeArchived, page, pageSize, ct);
        return Ok(items);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(VaultItemResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Get(Guid id, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        var item = await useCases.GetAsync(identity, id, ct);
        return Ok(item);
    }

    [HttpPost]
    [ProducesResponseType(typeof(VaultItemResponse), StatusCodes.Status201Created)]
    public async Task<IActionResult> Create([FromBody] CreateVaultItemRequest request, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        var created = await useCases.CreateAsync(identity, request, ct);
        return CreatedAtAction(nameof(Get), new { id = created.VaultItemId }, created);
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(VaultItemResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateVaultItemRequest request, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        var updated = await useCases.UpdateAsync(identity, id, request, ct);
        return Ok(updated);
    }

    [HttpPost("{id:guid}/archive")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Archive(Guid id, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        await useCases.ArchiveAsync(identity, id, ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        await useCases.DeleteAsync(identity, id, ct);
        return NoContent();
    }
}

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MyVault.Api.Security;
using MyVault.Application.Vault;

namespace MyVault.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/vault/attachments")]
public sealed class AttachmentsController(AttachmentUseCases useCases) : ControllerBase
{
    [HttpPost]
    [ProducesResponseType(typeof(AttachmentMetadataResponse), StatusCodes.Status201Created)]
    public async Task<IActionResult> Upload([FromBody] UploadAttachmentRequest request, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        var created = await useCases.UploadAsync(identity, request, ct);
        return CreatedAtAction(nameof(Download), new { id = created.AttachmentId }, created);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Download(Guid id, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        var result = await useCases.DownloadAsync(identity, id, ct);
        return File(result.EncryptedContainerBytes, "application/octet-stream", $"{result.Metadata.AttachmentId:N}.mvault");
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

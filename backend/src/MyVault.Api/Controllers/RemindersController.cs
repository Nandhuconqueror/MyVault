using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MyVault.Api.Security;
using MyVault.Application.Reminders;

namespace MyVault.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public sealed class RemindersController(ReminderUseCases useCases) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        return Ok(await useCases.ListAsync(identity, ct));
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateReminderRequest req, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        var created = await useCases.CreateAsync(identity, req, ct);
        return Created($"/api/v1/reminders/{created.ReminderId}", created);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateReminderRequest req, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        return Ok(await useCases.UpdateAsync(identity, id, req, ct));
    }

    [HttpPost("{id:guid}/complete")]
    public async Task<IActionResult> Complete(Guid id, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        return Ok(await useCases.CompleteAsync(identity, id, ct));
    }

    [HttpPost("{id:guid}/snooze")]
    public async Task<IActionResult> Snooze(Guid id, [FromBody] SnoozeReminderRequest req, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        return Ok(await useCases.SnoozeAsync(identity, id, req, ct));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        await useCases.DeleteAsync(identity, id, ct);
        return NoContent();
    }
}

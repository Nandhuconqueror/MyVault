using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MyVault.Api.Security;
using MyVault.Application.Calendar;

namespace MyVault.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/calendar/events")]
public sealed class CalendarEventsController(CalendarEventUseCases useCases) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        return Ok(await useCases.ListAsync(identity, ct));
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateCalendarEventRequest req, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        var created = await useCases.CreateAsync(identity, req, ct);
        return Created($"/api/v1/calendar/events/{created.CalendarEventId}", created);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] CreateCalendarEventRequest req, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        return Ok(await useCases.UpdateAsync(identity, id, req, ct));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var identity = IdentityExtraction.Extract(HttpContext);
        await useCases.DeleteAsync(identity, id, ct);
        return NoContent();
    }
}

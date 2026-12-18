using Microsoft.AspNetCore.Mvc;

namespace MyVault.Api.Controllers;

[ApiController]
[Route("api/v1/[controller]")]
public sealed class HealthController : ControllerBase
{
    [HttpGet]
    public IActionResult Get() => Ok(new
    {
        status = "healthy",
        service = "MyVault.Api",
        utc = DateTime.UtcNow
    });
}

using Microsoft.AspNetCore.Authentication.JwtBearer;
using MyVault.Application.Auth;
using MyVault.Application.Interfaces;
using MyVault.Infrastructure.Repositories;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddProblemDetails();

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        var oidcSection = builder.Configuration.GetSection("Authentication:Oidc");
        options.Authority = oidcSection["Authority"];
        options.Audience = oidcSection["Audience"];
        options.RequireHttpsMetadata = !builder.Environment.IsDevelopment();
    });

builder.Services.AddAuthorization();

// Repositories (Phase 2 in-memory stores; replaced by EF Core + SQL Server in Phase 4)
builder.Services.AddSingleton<IUserRepository, InMemoryUserRepository>();
builder.Services.AddSingleton<IDeviceRepository, InMemoryDeviceRepository>();
builder.Services.AddSingleton<IAuditRepository, InMemoryAuditRepository>();

// Use Cases
builder.Services.AddScoped<GetOrCreateProfileUseCase>();
builder.Services.AddScoped<RegisterDeviceUseCase>();
builder.Services.AddScoped<ListDevicesUseCase>();
builder.Services.AddScoped<RevokeDeviceUseCase>();

var app = builder.Build();

app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        var exception = context.Features.Get<Microsoft.AspNetCore.Diagnostics.IExceptionHandlerFeature>()?.Error;
        var (status, title) = exception switch
        {
            UnauthorizedAccessException => (StatusCodes.Status403Forbidden, "Forbidden"),
            KeyNotFoundException => (StatusCodes.Status404NotFound, "Not Found"),
            ArgumentException => (StatusCodes.Status400BadRequest, "Bad Request"),
            _ => (StatusCodes.Status500InternalServerError, "Internal Server Error")
        };

        context.Response.StatusCode = status;
        await Results.Problem(
            title: title,
            statusCode: status,
            extensions: new Dictionary<string, object?> { ["correlationId"] = context.TraceIdentifier }
        ).ExecuteAsync(context);
    });
});

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();

public partial class Program { }

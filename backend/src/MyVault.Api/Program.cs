using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using MyVault.Api.Security;
using MyVault.Application.Auth;
using MyVault.Application.Calendar;
using MyVault.Application.Interfaces;
using MyVault.Application.Reminders;
using MyVault.Application.Settings;
using MyVault.Application.Sync;
using MyVault.Application.Vault;
using MyVault.Infrastructure.Persistence;
using MyVault.Infrastructure.Storage;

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

var useInMemory = builder.Configuration.GetValue<bool>("UseInMemoryDatabase");
var connStr = builder.Configuration.GetConnectionString("DefaultConnection");

builder.Services.AddDbContext<MyVaultDbContext>(options =>
{
    if (useInMemory || string.IsNullOrWhiteSpace(connStr))
    {
        options.UseInMemoryDatabase(builder.Configuration["InMemoryDatabaseName"] ?? "MyVaultDb");
    }
    else
    {
        options.UseSqlServer(connStr);
    }
});

var blobRoot = builder.Configuration["BlobStorage:LocalRoot"]
    ?? Path.Combine(Path.GetTempPath(), "myvault-blobs");
builder.Services.AddSingleton<IBlobStorageService>(new LocalFileBlobStorageService(blobRoot));

builder.Services.AddScoped<IUserRepository, EfUserRepository>();
builder.Services.AddScoped<IDeviceRepository, EfDeviceRepository>();
builder.Services.AddScoped<IAuditRepository, EfAuditRepository>();
builder.Services.AddScoped<IVaultItemRepository, EfVaultItemRepository>();
builder.Services.AddScoped<IAttachmentRepository, EfAttachmentRepository>();
builder.Services.AddScoped<IReminderRepository, EfReminderRepository>();
builder.Services.AddScoped<IReminderDeliveryRepository, EfReminderDeliveryRepository>();
builder.Services.AddScoped<ICalendarEventRepository, EfCalendarEventRepository>();
builder.Services.AddScoped<INotificationSettingsRepository, EfNotificationSettingsRepository>();
builder.Services.AddScoped<IWrappedKeyRepository, EfWrappedKeyRepository>();

builder.Services.AddScoped<GetOrCreateProfileUseCase>();
builder.Services.AddScoped<RegisterDeviceUseCase>();
builder.Services.AddScoped<ListDevicesUseCase>();
builder.Services.AddScoped<RevokeDeviceUseCase>();
builder.Services.AddScoped<VaultItemUseCases>();
builder.Services.AddScoped<AttachmentUseCases>();
builder.Services.AddScoped<ReminderUseCases>();
builder.Services.AddScoped<CalendarEventUseCases>();
builder.Services.AddScoped<NotificationSettingsUseCases>();
builder.Services.AddScoped<AccountLifecycleUseCases>();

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
            FormatException => (StatusCodes.Status400BadRequest, "Bad Request"),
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
app.UseMiddleware<SecurityHeadersMiddleware>();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();

public partial class Program { }

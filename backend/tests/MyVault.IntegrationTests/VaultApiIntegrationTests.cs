using System.Buffers.Binary;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MyVault.Application.Vault;
using MyVault.Domain.Entities;

namespace MyVault.IntegrationTests;

public sealed class TestAuthHandler(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Headers.TryGetValue("X-Test-Sub", out var subValues))
        {
            return Task.FromResult(AuthenticateResult.Fail("Missing X-Test-Sub"));
        }

        var sub = subValues.ToString();
        var email = Request.Headers.TryGetValue("X-Test-Email", out var e) ? e.ToString() : $"{sub}@example.com";
        var claims = new[]
        {
            new Claim("sub", sub),
            new Claim("email", email),
            new Claim("name", sub),
        };
        var identity = new ClaimsIdentity(claims, "Test");
        var principal = new ClaimsPrincipal(identity);
        return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(principal, "Test")));
    }
}

public sealed class MyVaultApiFactory : WebApplicationFactory<Program>
{
    private readonly string _dbName = $"MyVaultTestDb_{Guid.NewGuid():N}";
    private readonly string _blobRoot = Path.Combine(Path.GetTempPath(), $"myvault_test_blobs_{Guid.NewGuid():N}");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureAppConfiguration((_, cfg) =>
        {
            cfg.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["UseInMemoryDatabase"] = "true",
                ["InMemoryDatabaseName"] = _dbName,
                ["BlobStorage:LocalRoot"] = _blobRoot,
            });
        });

        builder.ConfigureServices(services =>
        {
            services.AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = "Test";
                options.DefaultChallengeScheme = "Test";
            }).AddScheme<AuthenticationSchemeOptions, TestAuthHandler>("Test", _ => { });
        });
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing && Directory.Exists(_blobRoot))
        {
            Directory.Delete(_blobRoot, true);
        }
    }
}

public sealed class VaultApiIntegrationTests : IClassFixture<MyVaultApiFactory>
{
    private readonly MyVaultApiFactory _factory;

    public VaultApiIntegrationTests(MyVaultApiFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClientAs(string sub)
    {
        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-Sub", sub);
        client.DefaultRequestHeaders.Add("X-Test-Email", $"{sub}@example.com");
        return client;
    }

    private static byte[] MakeValidMvaultBytes(int keyVersion = 1)
    {
        var bytes = new byte[64];
        "MVLT"u8.CopyTo(bytes);
        bytes[4] = 0x01;
        bytes[5] = 0x01;
        BinaryPrimitives.WriteInt32BigEndian(bytes.AsSpan(6, 4), keyVersion);
        for (var i = 10; i < bytes.Length; i++)
        {
            bytes[i] = (byte)(i * 3);
        }
        return bytes;
    }

    [Fact]
    public async Task VaultItem_CrudAndAttachmentFlow_WorksAndEnforcesAccountIsolation()
    {
        var alice = CreateClientAs("alice-sub");
        var bob = CreateClientAs("bob-sub");

        // Ensure both users exist
        Assert.Equal(HttpStatusCode.OK, (await alice.GetAsync("/api/v1/me")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await bob.GetAsync("/api/v1/me")).StatusCode);

        // Alice creates a VaultItem
        var createReq = new CreateVaultItemRequest(
            null,
            VaultItemType.Card,
            "CreditCard",
            "Travel Card",
            Convert.ToBase64String("cipher-payload"u8.ToArray()),
            Convert.ToBase64String(new byte[12]),
            Convert.ToBase64String(new byte[16]),
            "AES-256-GCM",
            1,
            1,
            "•••• 4242",
            "4242",
            new DateOnly(2028, 12, 1));

        var createRes = await alice.PostAsJsonAsync("/api/v1/vault/items", createReq);
        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);
        var created = await createRes.Content.ReadFromJsonAsync<VaultItemResponse>();
        Assert.NotNull(created);

        // Bob cannot read, update, or delete Alice's item (Account Isolation)
        Assert.Equal(HttpStatusCode.Forbidden, (await bob.GetAsync($"/api/v1/vault/items/{created!.VaultItemId}")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await bob.DeleteAsync($"/api/v1/vault/items/{created.VaultItemId}")).StatusCode);
        var bobList = await bob.GetFromJsonAsync<List<VaultItemResponse>>("/api/v1/vault/items");
        Assert.NotNull(bobList);
        Assert.Empty(bobList!);

        // Alice uploads a plain PDF renamed to .mvault -> rejected (400 Bad Request)
        var badUpload = new UploadAttachmentRequest(
            null,
            created.VaultItemId,
            "application/pdf",
            null,
            Convert.ToBase64String(Encoding.UTF8.GetBytes("%PDF-1.7 plaintext")));
        var badUploadRes = await alice.PostAsJsonAsync("/api/v1/vault/attachments", badUpload);
        Assert.Equal(HttpStatusCode.BadRequest, badUploadRes.StatusCode);

        // Alice uploads valid .mvault container -> 201 Created
        var mvaultBytes = MakeValidMvaultBytes(2);
        var goodUpload = new UploadAttachmentRequest(
            null,
            created.VaultItemId,
            "application/pdf",
            null,
            Convert.ToBase64String(mvaultBytes));
        var uploadRes = await alice.PostAsJsonAsync("/api/v1/vault/attachments", goodUpload);
        Assert.Equal(HttpStatusCode.Created, uploadRes.StatusCode);
        var attMeta = await uploadRes.Content.ReadFromJsonAsync<AttachmentMetadataResponse>();
        Assert.NotNull(attMeta);
        Assert.Equal(2, attMeta!.KeyVersion);

        // Bob cannot download or delete Alice's attachment
        Assert.Equal(HttpStatusCode.Forbidden, (await bob.GetAsync($"/api/v1/vault/attachments/{attMeta.AttachmentId}")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await bob.DeleteAsync($"/api/v1/vault/attachments/{attMeta.AttachmentId}")).StatusCode);

        // Alice downloads exact ciphertext bytes
        var dlRes = await alice.GetAsync($"/api/v1/vault/attachments/{attMeta.AttachmentId}");
        Assert.Equal(HttpStatusCode.OK, dlRes.StatusCode);
        var downloaded = await dlRes.Content.ReadAsByteArrayAsync();
        Assert.Equal(mvaultBytes, downloaded);

        // Alice archives and deletes item & attachment
        Assert.Equal(HttpStatusCode.NoContent, (await alice.DeleteAsync($"/api/v1/vault/attachments/{attMeta.AttachmentId}")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await alice.PostAsync($"/api/v1/vault/items/{created.VaultItemId}/archive", null)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await alice.DeleteAsync($"/api/v1/vault/items/{created.VaultItemId}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await alice.GetAsync($"/api/v1/vault/items/{created.VaultItemId}")).StatusCode);
    }
}

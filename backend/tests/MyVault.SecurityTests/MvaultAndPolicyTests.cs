using System.Buffers.Binary;
using System.Text;
using MyVault.Domain.Security;

namespace MyVault.SecurityTests;

public sealed class MvaultAndPolicyTests
{
    [Fact]
    public void MvaultHeaderValidator_AcceptsValidHeader()
    {
        var bytes = new byte[50];
        "MVLT"u8.CopyTo(bytes);
        bytes[4] = 0x01;
        bytes[5] = 0x01;
        BinaryPrimitives.WriteInt32BigEndian(bytes.AsSpan(6, 4), 3);

        var info = MvaultHeaderValidator.ValidateAndExtract(bytes);

        Assert.Equal(1, info.FormatVersion);
        Assert.Equal(1, info.AlgorithmId);
        Assert.Equal(3, info.KeyVersion);
        Assert.Equal(12, info.Nonce.Length);
        Assert.Equal(16, info.AuthTag.Length);
    }

    [Fact]
    public void MvaultHeaderValidator_RejectsPlainPdfRenamedToMvault()
    {
        var fakePdf = Encoding.UTF8.GetBytes("%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n");
        Assert.Throws<ArgumentException>(() => MvaultHeaderValidator.ValidateAndExtract(fakePdf));
    }

    [Fact]
    public void MvaultHeaderValidator_RejectsTruncatedOrInvalidVersion()
    {
        Assert.Throws<ArgumentException>(() => MvaultHeaderValidator.ValidateAndExtract(new byte[38]));

        var badVer = new byte[45];
        "MVLT"u8.CopyTo(badVer);
        badVer[4] = 0x99;
        badVer[5] = 0x01;
        BinaryPrimitives.WriteInt32BigEndian(badVer.AsSpan(6, 4), 1);
        Assert.Throws<ArgumentException>(() => MvaultHeaderValidator.ValidateAndExtract(badVer));
    }

    [Fact]
    public void ProhibitedFieldsPolicy_RejectsSecretsAndAllowsSafeMetadata()
    {
        ProhibitedFieldsPolicy.EnsureAllowedFieldNames(["nickname", "issuer", "lastFour", "expiryMonth"]);

        foreach (var forbidden in new[] { "cvv", "CVC", "atmPin", "upi_pin", "otp", "bankingPassword" })
        {
            Assert.Throws<ArgumentException>(() => ProhibitedFieldsPolicy.EnsureAllowedFieldNames([forbidden]));
        }
    }
}

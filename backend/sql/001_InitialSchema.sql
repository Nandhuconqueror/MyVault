-- MyVault Initial SQL Server Schema (05_Backend_Schema.md)

CREATE TABLE dbo.Users
(
    UserId UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_Users PRIMARY KEY,
    IdentitySubject NVARCHAR(200) NOT NULL,
    Email NVARCHAR(320) NOT NULL,
    DisplayName NVARCHAR(120) NULL,
    PreferredTimeZone NVARCHAR(100) NOT NULL,
    PreferredLocale NVARCHAR(20) NOT NULL,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL CONSTRAINT DF_Users_UpdatedAt DEFAULT SYSUTCDATETIME(),
    IsDeleted BIT NOT NULL CONSTRAINT DF_Users_IsDeleted DEFAULT (0)
);
GO
CREATE UNIQUE INDEX UX_Users_IdentitySubject ON dbo.Users(IdentitySubject);
GO

CREATE TABLE dbo.Devices
(
    DeviceId UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_Devices PRIMARY KEY,
    UserId UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_Devices_Users FOREIGN KEY REFERENCES dbo.Users(UserId),
    DeviceName NVARCHAR(100) NOT NULL,
    Platform VARCHAR(20) NOT NULL,
    PushEnabled BIT NOT NULL CONSTRAINT DF_Devices_PushEnabled DEFAULT (0),
    LastSeenAt DATETIME2 NULL,
    RevokedAt DATETIME2 NULL,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Devices_CreatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT CK_Devices_Platform CHECK (Platform IN ('iOS', 'Android'))
);
GO
CREATE INDEX IX_Devices_User_Revoked ON dbo.Devices(UserId, RevokedAt);
GO

CREATE TABLE dbo.VaultItems
(
    VaultItemId UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_VaultItems PRIMARY KEY,
    UserId UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_VaultItems_Users FOREIGN KEY REFERENCES dbo.Users(UserId),
    ItemType VARCHAR(30) NOT NULL,
    Category VARCHAR(40) NOT NULL,
    DisplayName NVARCHAR(120) NULL,
    EncryptedPayload VARBINARY(MAX) NOT NULL,
    Nonce VARBINARY(32) NOT NULL,
    AuthTag VARBINARY(32) NULL,
    Algorithm VARCHAR(40) NOT NULL,
    KeyVersion INT NOT NULL,
    SchemaVersion INT NOT NULL CONSTRAINT DF_VaultItems_SchemaVersion DEFAULT (1),
    MaskedIdentifier NVARCHAR(32) NULL,
    LastFour CHAR(4) NULL,
    ExpiryDate DATE NULL,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_VaultItems_CreatedAt DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL CONSTRAINT DF_VaultItems_UpdatedAt DEFAULT SYSUTCDATETIME(),
    ArchivedAt DATETIME2 NULL,
    DeletedAt DATETIME2 NULL,
    CONSTRAINT CK_VaultItems_ItemType CHECK (ItemType IN ('Card', 'IdentityDocument', 'Other')),
    CONSTRAINT CK_VaultItems_KeyVersion CHECK (KeyVersion > 0)
);
GO
CREATE INDEX IX_VaultItems_User_Type_Updated ON dbo.VaultItems(UserId, ItemType, ArchivedAt, UpdatedAt DESC) WHERE DeletedAt IS NULL;
GO

CREATE TABLE dbo.Attachments
(
    AttachmentId UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_Attachments PRIMARY KEY,
    VaultItemId UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_Attachments_VaultItems FOREIGN KEY REFERENCES dbo.VaultItems(VaultItemId),
    UserId UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_Attachments_Users FOREIGN KEY REFERENCES dbo.Users(UserId),
    StorageObjectKey NVARCHAR(500) NOT NULL,
    EncryptedFileName VARBINARY(MAX) NULL,
    ContentType VARCHAR(100) NOT NULL,
    EncryptedSizeBytes BIGINT NOT NULL,
    Nonce VARBINARY(32) NOT NULL,
    AuthTag VARBINARY(32) NULL,
    Algorithm VARCHAR(40) NOT NULL,
    KeyVersion INT NOT NULL,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Attachments_CreatedAt DEFAULT SYSUTCDATETIME(),
    DeletedAt DATETIME2 NULL
);
GO
CREATE INDEX IX_Attachments_User_VaultItem ON dbo.Attachments(UserId, VaultItemId) WHERE DeletedAt IS NULL;
GO

CREATE TABLE dbo.AuditEvents
(
    AuditEventId UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_AuditEvents PRIMARY KEY,
    UserId UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_AuditEvents_Users FOREIGN KEY REFERENCES dbo.Users(UserId),
    DeviceId UNIQUEIDENTIFIER NULL,
    EventType VARCHAR(60) NOT NULL,
    TargetId UNIQUEIDENTIFIER NULL,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_AuditEvents_CreatedAt DEFAULT SYSUTCDATETIME(),
    CorrelationId VARCHAR(100) NULL
);
GO
CREATE INDEX IX_AuditEvents_User_CreatedAt ON dbo.AuditEvents(UserId, CreatedAt DESC);
GO

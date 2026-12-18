# MyVault --- Backend Schema

**Version:** 1.0 \| **Database:** Microsoft SQL Server

## 1. Database design principles

-   Store account and operational metadata separately from encrypted
    vault payloads.
-   Sensitive fields are encrypted on the client. Backend columns hold
    ciphertext, nonce, tag/combined ciphertext, algorithm and key
    version.
-   Do not store CVV/CVC, ATM PIN, UPI PIN, OTP or banking passwords.
-   Use `uniqueidentifier` primary keys, UTC timestamps, foreign keys,
    soft-delete only where justified, and indexes for account-scoped
    queries.
-   Never store raw DEKs, recovery secrets or plaintext document files in SQL Server.
-   The mobile app uses SQLCipher SQLite for its local encrypted cache; the SQLCipher database key is stored only in Keychain/Keystore.
-   Every imported document is encrypted on-device as an AES-256-GCM ciphertext container (recommended extension `.mvault`) before it is written to local persistent storage or uploaded. The original PDF/JPG/PNG is never persisted unencrypted by the app or backend.

## 2. Entity relationship overview

``` text
Users 1 ── * Devices
Users 1 ── * VaultItems
VaultItems 1 ── * Attachments
Users 1 ── * Reminders
Users 1 ── * CalendarEvents
Users 1 ── * NotificationEndpoints
Users 1 ── * WrappedVaultKeys
Users 1 ── * AuditEvents
```

## 3. Core tables

### 3.1 Users

  Column              Type                  Notes
  ------------------- --------------------- ---------------------------------------------
  UserId              uniqueidentifier PK   Account identifier
  IdentitySubject     nvarchar(200)         Identity-provider subject; unique
  Email               nvarchar(320)         Account contact, protect per privacy policy
  DisplayName         nvarchar(120) NULL    Optional
  PreferredTimeZone   nvarchar(100)         IANA timezone
  PreferredLocale     nvarchar(20)          e.g. en-IN
  CreatedAt           datetime2             UTC
  UpdatedAt           datetime2             UTC
  IsDeleted           bit                   Account deletion state

### 3.2 Devices

  Column        Type                  Notes
  ------------- --------------------- ---------------------
  DeviceId      uniqueidentifier PK   Device registration
  UserId        uniqueidentifier FK   Owner
  DeviceName    nvarchar(100)         User-visible label
  Platform      varchar(20)           iOS / Android
  PushEnabled   bit                   Permission state
  LastSeenAt    datetime2 NULL        UTC
  RevokedAt     datetime2 NULL        UTC
  CreatedAt     datetime2             UTC

### 3.3 VaultItems

  -----------------------------------------------------------------------
  Column                  Type                    Notes
  ----------------------- ----------------------- -----------------------
  VaultItemId             uniqueidentifier PK     Record ID

  UserId                  uniqueidentifier FK     Owner

  ItemType                varchar(30)             Card / IdentityDocument
                                                  / Other

  Category                varchar(40)             PAN / Aadhaar /
                                                  DrivingLicence /
                                                  CreditCard etc.

  DisplayName             nvarchar(120)           User-defined safe
                                                  label; avoid sensitive
                                                  values

  EncryptedPayload        varbinary(max)          Client-encrypted JSON
                                                  payload

  Nonce                   varbinary(32)           Actual length fixed by
                                                  chosen crypto
                                                  implementation

  AuthTag                 varbinary(32) NULL      Separate tag if library
                                                  uses separate
                                                  representation

  Algorithm               varchar(40)             e.g. AES-256-GCM

  KeyVersion              int                     Key version

  SchemaVersion           int                     Payload schema version

  MaskedIdentifier        nvarchar(32) NULL       Masked display only

  LastFour                char(4) NULL            Card display metadata
                                                  only, if required

  ExpiryDate              date NULL               Only if safe and needed

  CreatedAt               datetime2               UTC

  UpdatedAt               datetime2               UTC

  ArchivedAt              datetime2 NULL          UTC

  DeletedAt               datetime2 NULL          UTC
  -----------------------------------------------------------------------

**Note:** `DisplayName`, `Category`, `MaskedIdentifier` and `LastFour`
are still potentially sensitive metadata. Minimize them, protect them
according to the threat model, and avoid exposing them in logs or broad
admin tools. If the privacy model requires it, encrypt category/labels
too.

### 3.4 Attachments

  -----------------------------------------------------------------------
  Column                  Type                    Notes
  ----------------------- ----------------------- -----------------------
  AttachmentId            uniqueidentifier PK     Attachment ID

  VaultItemId             uniqueidentifier FK     Parent item

  UserId                  uniqueidentifier FK     Owner and authorization
                                                  scope

  StorageObjectKey        nvarchar(500)           Opaque object key; no
                                                  personal data

  EncryptedFileName       varbinary(max) NULL     Optional encrypted
                                                  original name

  ContentType             varchar(100)            Generic/validated type;
                                                  avoid trusting client

  EncryptedSizeBytes      bigint                  Encrypted file size

  Nonce                   varbinary(32)           Per-file nonce

  AuthTag                 varbinary(32) NULL      If separately
                                                  represented

  Algorithm               varchar(40)             AES-256-GCM

  KeyVersion              int                     Key version

  CreatedAt               datetime2               UTC

  DeletedAt               datetime2 NULL          UTC
  -----------------------------------------------------------------------

### 3.5 WrappedVaultKeys

  -----------------------------------------------------------------------
  Column                  Type                    Notes
  ----------------------- ----------------------- -----------------------
  WrappedVaultKeyId       uniqueidentifier PK     Key envelope ID

  UserId                  uniqueidentifier FK     Owner

  DeviceId                uniqueidentifier FK     Device scope if
                          NULL                    applicable

  KeyVersion              int                     DEK version

  WrappedKeyMaterial      varbinary(max)          Client-wrapped DEK;
                                                  never raw DEK

  WrappingAlgorithm       varchar(60)             Versioned algorithm
                                                  identifier

  CreatedAt               datetime2               UTC

  RevokedAt               datetime2 NULL          UTC
  -----------------------------------------------------------------------

### 3.6 Reminders

  -----------------------------------------------------------------------
  Column                  Type                    Notes
  ----------------------- ----------------------- -----------------------
  ReminderId              uniqueidentifier PK     Reminder ID

  UserId                  uniqueidentifier FK     Owner

  TitleCiphertext         varbinary(max)          Encrypted title if
                                                  private

  AmountCiphertext        varbinary(max) NULL     Encrypted
                                                  amount/currency

  DueAtUtc                datetime2               Next occurrence

  TimeZoneId              nvarchar(100)           IANA timezone

  RecurrenceRule          nvarchar(500) NULL      Validated recurrence
                                                  rule

  ReminderOffsetsJson     nvarchar(500)           Alert offsets; no
                                                  sensitive content

  Status                  varchar(20)             Active / Completed /
                                                  Paused

  NextFireAtUtc           datetime2 NULL          Indexed worker field

  CreatedAt               datetime2               UTC

  UpdatedAt               datetime2               UTC

  DeletedAt               datetime2 NULL          UTC
  -----------------------------------------------------------------------

### 3.7 ReminderDeliveries

  Column              Type                       Notes
  ------------------- -------------------------- -------------------------------------
  DeliveryId          uniqueidentifier PK        Delivery job
  ReminderId          uniqueidentifier FK        Related reminder
  DeviceId            uniqueidentifier FK NULL   Target device
  IdempotencyKey      varchar(100)               Unique delivery identity
  ScheduledAtUtc      datetime2                  UTC
  AttemptedAtUtc      datetime2 NULL             UTC
  DeliveredAtUtc      datetime2 NULL             UTC
  Status              varchar(20)                Pending / Sent / Failed / Cancelled
  ProviderMessageId   nvarchar(200) NULL         Provider reference only
  RetryCount          int                        Default 0

### 3.8 CalendarEvents

  Column                Type                  Notes
  --------------------- --------------------- -------------------------------------------
  CalendarEventId       uniqueidentifier PK   Event ID
  UserId                uniqueidentifier FK   Owner
  TitleCiphertext       varbinary(max)        Encrypted event title
  NotesCiphertext       varbinary(max) NULL   Encrypted notes
  EventType             varchar(30)           Birthday / Anniversary / Renewal / Custom
  EventDate             date                  Local calendar date
  TimeZoneId            nvarchar(100)         IANA timezone
  RecurrenceRule        nvarchar(500) NULL    Annual or custom recurrence
  ReminderOffsetsJson   nvarchar(500) NULL    Reminder offsets
  CreatedAt             datetime2             UTC
  UpdatedAt             datetime2             UTC
  DeletedAt             datetime2 NULL        UTC

### 3.9 NotificationEndpoints

  Column                   Type                  Notes
  ------------------------ --------------------- ----------------------------
  NotificationEndpointId   uniqueidentifier PK   Endpoint ID
  UserId                   uniqueidentifier FK   Owner
  DeviceId                 uniqueidentifier FK   Device
  Provider                 varchar(20)           APNs / FCM / React Native CLI
  TokenCiphertext          varbinary(max)        Protect push token at rest
  IsEnabled                bit                   Enabled state
  UpdatedAt                datetime2             UTC

### 3.10 NotificationPreferences

  Column                     Type                  Notes
  -------------------------- --------------------- ----------------------------
  NotificationPreferenceId   uniqueidentifier PK   Preference ID
  UserId                     uniqueidentifier FK   Owner
  PaymentRemindersEnabled    bit                   Default true after consent
  CalendarRemindersEnabled   bit                   Default true after consent
  QuietHoursStart            time NULL             Local time
  QuietHoursEnd              time NULL             Local time
  TimeZoneId                 nvarchar(100)         IANA timezone
  UpdatedAt                  datetime2             UTC

### 3.11 AuditEvents

  -----------------------------------------------------------------------
  Column                  Type                    Notes
  ----------------------- ----------------------- -----------------------
  AuditEventId            uniqueidentifier PK     Event ID

  UserId                  uniqueidentifier FK     Actor

  DeviceId                uniqueidentifier FK     Device
                          NULL                    

  EventType               varchar(60)             Login, device revoked,
                                                  export requested etc.

  TargetId                uniqueidentifier NULL   Related entity

  CreatedAt               datetime2               UTC

  CorrelationId           varchar(100) NULL       Diagnostics
  -----------------------------------------------------------------------

Do not include request bodies, document numbers, card numbers, tokens or
cryptographic secrets in audit records.

## 4. Indexes and constraints

-   Unique index on `Users.IdentitySubject`.
-   `Devices(UserId, RevokedAt)`.
-   `VaultItems(UserId, ItemType, ArchivedAt, UpdatedAt)`.
-   `Attachments(UserId, VaultItemId)`.
-   `Reminders(Status, NextFireAtUtc)` for worker scheduling.
-   `Reminders(UserId, DueAtUtc)`.
-   `ReminderDeliveries(IdempotencyKey)` unique.
-   `CalendarEvents(UserId, EventDate)`.
-   `NotificationEndpoints(DeviceId, IsEnabled)`.
-   Enforce foreign keys and check constraints for valid statuses, event
    types and positive retry counts.
-   Apply row-level authorization in application queries; never rely on
    a client-supplied UserId.

## 5. Example SQL DDL --- core subset

``` sql
CREATE TABLE dbo.VaultItems
(
    VaultItemId UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_VaultItems PRIMARY KEY,
    UserId UNIQUEIDENTIFIER NOT NULL,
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

CREATE INDEX IX_VaultItems_User_Type_Updated
ON dbo.VaultItems(UserId, ItemType, UpdatedAt DESC)
WHERE DeletedAt IS NULL;
GO

CREATE TABLE dbo.Reminders
(
    ReminderId UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_Reminders PRIMARY KEY,
    UserId UNIQUEIDENTIFIER NOT NULL,
    TitleCiphertext VARBINARY(MAX) NOT NULL,
    AmountCiphertext VARBINARY(MAX) NULL,
    DueAtUtc DATETIME2 NOT NULL,
    TimeZoneId NVARCHAR(100) NOT NULL,
    RecurrenceRule NVARCHAR(500) NULL,
    ReminderOffsetsJson NVARCHAR(500) NULL,
    Status VARCHAR(20) NOT NULL CONSTRAINT DF_Reminders_Status DEFAULT ('Active'),
    NextFireAtUtc DATETIME2 NULL,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Reminders_CreatedAt DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL CONSTRAINT DF_Reminders_UpdatedAt DEFAULT SYSUTCDATETIME(),
    DeletedAt DATETIME2 NULL,
    CONSTRAINT CK_Reminders_Status CHECK (Status IN ('Active', 'Completed', 'Paused'))
);
GO

CREATE INDEX IX_Reminders_Status_NextFire
ON dbo.Reminders(Status, NextFireAtUtc)
WHERE DeletedAt IS NULL;
GO

CREATE INDEX IX_Reminders_User_Due
ON dbo.Reminders(UserId, DueAtUtc)
WHERE DeletedAt IS NULL;
GO
```

## 6. Local SQLite database (SQLCipher)
The mobile app maintains a local SQLCipher-encrypted SQLite database for offline metadata/cache. Use a separate random database key protected by Keychain/Keystore; do not hard-code it or store it in ordinary AsyncStorage. The local database may contain encrypted payloads and minimal operational metadata only. Do not store decrypted Aadhaar/PAN/DL numbers, card numbers or plaintext document bytes in SQLite. Clear decrypted in-memory values when the app locks.

Suggested local tables: `LocalVaultItems`, `LocalAttachments`, `LocalReminders`, `LocalCalendarEvents`, `SyncQueue`, and `LocalSchemaVersion`. These are local cache tables, not a replacement for the SQL Server backend.

## 7. Encrypted document file format
- On import, read the selected file into memory/controlled temporary stream and encrypt it on-device using AES-256-GCM.
- Generate a fresh 96-bit nonce per encryption with a cryptographically secure random generator. Never reuse a nonce with the same key.
- Store a versioned binary container containing a magic header (`MVLT`), format version, algorithm identifier, key version, nonce, authentication tag and ciphertext. Bind attachment ID and user ID as AAD.
- Persist the encrypted container using an opaque filename such as `{AttachmentId}.mvault`; do not use Aadhaar/PAN/DL number or person's name in the path.
- Upload only the encrypted container bytes. SQL Server stores attachment metadata and opaque object key; private object storage stores the ciphertext. For a small deployment that intentionally stores blobs in SQL Server, use `VARBINARY(MAX)` for ciphertext only.
- On preview, download ciphertext, authenticate/decrypt after vault unlock, and write plaintext only to protected app-private temporary storage. Remove it when no longer needed and obscure the app on background.
- A `.mvault` extension is a file-format label, not encryption by itself. The bytes must actually be encrypted and authenticated. Renaming a PDF to `.mvault` is not encryption.

## 8. Data lifecycle

-   Create: encrypt on device, upload ciphertext, persist minimum
    metadata.
-   Update: re-encrypt changed fields with a fresh nonce.
-   Delete: revoke access, delete blob and ciphertext according to
    retention policy, and propagate deletion to backups per documented
    schedule.
-   Key rotation: version keys and re-wrap or re-encrypt records through
    a tested migration.
-   Export: generate a user-authorized encrypted export or a clearly
    warned plaintext export generated locally after re-authentication.
-   Account deletion: revoke sessions/devices, delete active data and
    schedule backup expiry; communicate the retention window.

## 9. Important schema caveats

This is a logical starting schema, not a final migration. Validate exact
nonce/tag lengths against the chosen crypto library. Consider encrypting
event titles and all descriptive metadata if server-side visibility is
not acceptable. If server-side reminders require scheduling, keep only
the minimum schedule fields in cleartext and use generic push messages.

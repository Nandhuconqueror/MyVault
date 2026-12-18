# MyVault --- Technical Requirement Document (TRD)

**Version:** 1.1 \| **Date:** 18 December 2026

## 1. Proposed technology stack

  -----------------------------------------------------------------------
  Layer                               Technology
  ----------------------------------- -----------------------------------
  Mobile application                  React Native CLI (Bare Workflow) + TypeScript

  Navigation                          React Navigation (Native Stack + Bottom Tabs)

  UI/state                            React Native components; Zustand or
                                      Redux Toolkit

  Forms/validation                    React Hook Form + Zod

  Secure device storage               react-native-keychain backed by
                                      Keychain/Keystore; native security
                                      review required

  Local encrypted database             SQLite with SQLCipher; database key
                                      protected by iOS Keychain / Android Keystore

  Backend API                         ASP.NET Core Web API (current
                                      supported LTS at implementation
                                      start)

  Architecture                        Modular, organization-style Clean
                                      Architecture

  Database                            Microsoft SQL Server

  File storage                        Private object storage for
                                      encrypted blobs

  Push                                Firebase Cloud Messaging (Android) + Apple Push Notification service (iOS)
                                      through a notification provider

  Background jobs                     .NET hosted worker or a durable job
                                      scheduler

  Authentication                      OAuth 2.0 / OpenID
                                      Connect-compatible identity
                                      provider, short-lived access tokens
                                      and rotating refresh tokens

  API documentation                   OpenAPI / Swagger

  Testing                             Jest + React Native Testing
                                      Library; xUnit; integration and
                                      security tests

  CI/CD                               GitHub Actions; Android Gradle builds and iOS Xcode builds
  -----------------------------------------------------------------------

**Development constraint:** The React Native CLI bare-workflow codebase targets Android and iOS. Windows can be used for Android development; iOS builds and signing require macOS with Xcode or an approved macOS CI runner. No Expo tooling or Expo modules are used.

## 2. High-level architecture

``` text
┌───────────────────────────────────────────────┐
│            React Native CLI App            │
│ Screens • ViewModels • State • Navigation     │
├───────────────────────────────────────────────┤
│ Application Use Cases                         │
│ AddCard • AddDocument • ScheduleReminder      │
├───────────────────────────────────────────────┤
│ Domain                                        │
│ Entities • Value Objects • Policies            │
├───────────────────────────────────────────────┤
│ Infrastructure                                │
│ API Client • Keychain/Keystore • SQLCipher DB │
│ Crypto Adapter • Notification Adapter         │
└──────────────────────┬────────────────────────┘
                       │ TLS / HTTPS
┌──────────────────────▼────────────────────────┐
│             ASP.NET Core Web API              │
│ Auth • Vault Sync • Reminders • Calendar      │
├───────────────────────────────────────────────┤
│ Application / Domain / Infrastructure         │
├──────────────────────┬────────────────────────┤
│ SQL Server           │ Private Blob Storage   │
│ Ciphertext +         │ Encrypted attachments  │
│ minimal metadata     │ only                   │
└──────────────────────┴────────────────────────┘
                       │
                Background Worker
                       │
              Push Provider (FCM/APNs)
```

## 3. Architecture principles

-   Keep modules separated by business capability: Identity, Vault,
    Cards, Documents, Reminders, Calendar, Notifications, Sync and
    Audit.
-   Follow dependency inversion: Domain has no dependency on
    infrastructure or UI.
-   Use DTOs at API boundaries; never expose persistence entities
    directly.
-   Validate input on both mobile and API.
-   Use database migrations and versioned API contracts.
-   Treat all API input and uploaded files as untrusted.
-   Backend should not decrypt user vault data in the zero-knowledge
    design.

## 4. Mobile application modules

-   `app/`: routes and screen composition.
-   `src/core/`: theme, configuration, error handling, shared types.
-   `src/features/auth/`
-   `src/features/vault/`
-   `src/features/cards/`
-   `src/features/documents/`
-   `src/features/reminders/`
-   `src/features/calendar/`
-   `src/features/notifications/`
-   `src/features/settings/`
-   `src/domain/`: entities, repositories and use cases.
-   `src/infrastructure/`: API, react-native-keychain, crypto, SQLCipher database and encrypted file handling.
-   `src/components/`: reusable UI components.

## 4A. React Native CLI native setup
- Initialize with the React Native Community CLI (bare React Native project), TypeScript template.
- Use React Navigation for navigation.
- Android: Android Studio, Android SDK, JDK and Gradle.
- iOS: Xcode, CocoaPods and macOS are required to compile/sign iOS apps.
- Native packages must be installed and linked using their documented React Native CLI instructions; verify both platforms in CI.
- Use `react-native-keychain` for secure key/token storage, a reviewed native AES-GCM module for encryption, and a SQLCipher-enabled SQLite binding for encrypted local database storage.
- Use `@react-native-firebase/messaging` (or a reviewed native FCM/APNs integration) for push notifications; implement APNs credentials for iOS.

## 5. Backend solution structure

``` text
MyVault.sln
src/
  MyVault.Api/
  MyVault.Application/
  MyVault.Domain/
  MyVault.Infrastructure/
  MyVault.Worker/
tests/
  MyVault.UnitTests/
  MyVault.IntegrationTests/
  MyVault.SecurityTests/
```

**Suggested domain modules:** Accounts, Devices, VaultItems, Cards,
Documents, Attachments, Reminders, CalendarEvents,
NotificationEndpoints, AuditEvents.

## 6. Encryption and key management

1.  Generate a cryptographically secure random vault data-encryption key
    (DEK) on the client.
2.  Encrypt every sensitive field and file using AES-256-GCM. Generate a
    fresh unique nonce for each encryption operation; never reuse a
    nonce with the same key.
3.  Use authenticated associated data (AAD) to bind ciphertext to its
    record ID, field name, schema version and purpose.
4.  Protect the DEK using a device-protected key held by iOS Keychain / Android Keystore through `react-native-keychain`. Use platform-native cryptographic APIs where
    possible; validate React Native native-module suitability and native build
    behavior before selecting a package.
5.  For multi-device sync, use a deliberate key-wrapping design: the
    user-controlled recovery secret or an approved end-to-end encrypted
    key exchange wraps the DEK. The backend stores only wrapped key
    material. Do not implement server-readable recovery.
6.  Store ciphertext, nonce, authentication tag (or library-defined
    combined representation), algorithm and key version. Keep key
    material out of logs and crash reports.
7.  On logout, clear decrypted in-memory state and local temporary
    files. Define whether the encrypted offline cache is retained or
    removed.

**Important:** AES-256-GCM is an authenticated encryption mode, not a
complete key-management strategy. A security review must verify random
generation, nonce uniqueness, key rotation, backup/recovery and native
storage behavior.

## 7. Data protection and sensitive-data rules

-   Never store CVV/CVC, ATM PIN, UPI PIN, OTP or banking passwords.
-   Do not put plaintext sensitive values in SQL columns, search
    indexes, analytics, logs, crash dumps or push payloads.
-   Encrypt the complete document file on the client before saving or uploading. Save the encrypted bytes as a `.mvault` encrypted container locally and store/upload only ciphertext. Use private object storage, opaque object names and short-lived authorized download URLs. If SQL Server FILE/BLOB storage is selected, persist ciphertext as `VARBINARY(MAX)`; never save the original PDF/JPG/PNG bytes unencrypted on the server.
-   Apply file type/size limits, MIME verification, malware scanning
    where compatible with ciphertext handling, and safe local preview.
-   Avoid plaintext thumbnails and temporary files. If thumbnails are required, generate them locally and encrypt them as separate blobs. After download, decrypt only into protected app-private temporary storage for preview, then securely remove the temporary copy when the viewer closes or app locks.
-   Use masked display values such as `•••• 1234`; require explicit
    reveal and re-authentication.

## 8. Authentication and authorization

-   Use a proven identity provider or carefully implemented OIDC flow
    with PKCE for mobile.
-   Short-lived access tokens; refresh token rotation and revocation.
-   Device registration and session management.
-   API authorization must scope every vault operation to the
    authenticated account and authorized device.
-   Require re-authentication for export, key recovery, revealing
    sensitive fields and account deletion.
-   Rate-limit sign-in, recovery and sensitive endpoints. Avoid
    account-enumeration responses.

## 9. API design (initial)

Base path: `/api/v1`

  ---------------------------------------------------------------------------
  Method                  Endpoint                    Purpose
  ----------------------- --------------------------- -----------------------
  GET                     `/me`                       Current account profile

  GET/POST                `/vault/items`              List/create encrypted
                                                      vault item metadata and
                                                      ciphertext

  GET/PUT/DELETE          `/vault/items/{id}`         Read/update/delete item

  POST                    `/vault/attachments`        Upload encrypted
                                                      attachment

  GET/DELETE              `/vault/attachments/{id}`   Obtain authorized
                                                      download / delete

  GET/POST                `/reminders`                List/create reminders

  GET/PUT/DELETE          `/reminders/{id}`           Update/delete reminder

  GET/POST                `/calendar/events`          List/create calendar
                                                      events

  GET/PUT/DELETE          `/calendar/events/{id}`     Update/delete calendar
                                                      event

  POST/DELETE             `/devices`                  Register/revoke device

  PUT                     `/notification-endpoints`   Register or update push
                                                      token

  GET/PUT                 `/settings/notifications`   Notification
                                                      preferences

  POST                    `/account/export`           Request secure export

  DELETE                  `/account`                  Initiate account
                                                      deletion
  ---------------------------------------------------------------------------

Return consistent problem-details errors, correlation IDs and
pagination. Do not include decrypted values in server responses.

## 10. Reminder and notification processing

-   Persist reminder schedule and timezone explicitly.
-   Worker identifies due notification jobs using an indexed UTC
    next-fire timestamp.
-   Use idempotency keys and delivery status to prevent duplicate sends.
-   Handle recurrence by calculating the next occurrence using the
    user's timezone and recurrence rule.
-   Use local notifications for device-side reliability where possible
    and push for server-originated cross-device delivery.
-   Reconcile pending schedules after sign-in, app launch, timezone
    change and device registration.
-   Notification text must remain generic; sensitive details are fetched
    only after unlock.

## 11. Observability and operations

-   Structured logs with correlation IDs; redact request bodies and
    sensitive headers.
-   Metrics: API latency, reminder processing lag, notification provider
    failures, sync conflicts and storage errors.
-   Alerts for worker failures, unusual authentication attempts and
    backup failures.
-   Keep audit events minimal and never record secret values.
-   Define retention, backup encryption, restore tests, incident
    response and key compromise procedures.

## 12. Environments and release

-   Local, Development, Staging and Production environments.
-   Separate credentials, database instances, storage buckets and push
    credentials.
-   Secrets supplied through a managed secret store or CI secrets; never
    commit them.
-   CI: lint, type-check, unit tests, API tests, dependency scan, build.
-   Use separate Android Gradle and iOS Xcode build configurations for development, staging and production.
-   Store signing keys and app-store credentials securely; restrict
    access.

## 13. Technical decisions requiring validation

-   Select and security-review a maintained React Native cryptography
    package with native AES-GCM support.
-   Confirm react-native-keychain limits and platform behavior for the
    intended key material.
-   Decide identity provider, cloud hosting, blob storage and job
    scheduler.
-   Complete threat model and privacy/legal review before storing real
    identity documents.

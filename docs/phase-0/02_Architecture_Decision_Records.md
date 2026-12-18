# Phase 0 — Architecture Decision Records (ADRs)

**Date:** 2026-12-18  
**Status:** Proposed for Phase 0 Sign-off (addresses TRD §13)

---

## ADR-001: Client-Side Cryptography & `.mvault` Container Format
- **Context:** TRD §6, §13 requires a maintained React Native cryptography package with native AES-256-GCM support and a versioned `.mvault` container format.
- **Decision:**
  - Define an explicit `ICryptoAdapter` interface in mobile `src/domain/` so cryptographic implementation is swappable and unit-testable.
  - Use native AES-256-GCM (96-bit random nonce per operation, 128-bit auth tag) via a reviewed native module (`react-native-quick-crypto` or platform native Swift/Kotlin `CryptoKit` / `javax.crypto` bridge — to be native-verified in Phase 3).
  - `.mvault` binary container layout:
    - Bytes `0..3`: Magic header `MVLT` (`0x4D 0x56 0x4C 0x54`)
    - Byte `4`: Format version (`0x01`)
    - Byte `5`: Algorithm ID (`0x01` = AES-256-GCM)
    - Bytes `6..9`: KeyVersion (uint32 big-endian)
    - Bytes `10..21`: Nonce (12 bytes / 96-bit)
    - Bytes `22..37`: AuthTag (16 bytes / 128-bit)
    - Bytes `38..N`: Ciphertext
  - AAD for attachments: UTF-8 `"{AttachmentId}|{UserId}|attachment|v1"`.

## ADR-002: Key Storage & Multi-Device Recovery Model
- **Context:** PRD FR-01/FR-13 & TRD §6 require zero-knowledge key management without server-readable recovery.
- **Decision:**
  - On first vault setup, client generates a 256-bit random DEK and a separate 256-bit random SQLCipher DB key.
  - Both keys are stored in iOS Keychain / Android Keystore via `react-native-keychain` with biometric/passcode protection (`ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE`).
  - For multi-device sync/recovery (Phase 10): DEK is wrapped client-side using a KEK derived via Argon2id (or PBKDF2-SHA256 fallback if native Argon2 is unavailable) from a user-held Recovery Passphrase / Recovery Key, and stored in `WrappedVaultKeys`. The server never receives the recovery passphrase or raw DEK.

## ADR-003: Identity Provider & Authentication Flow
- **Context:** TRD §8 & §13 require OAuth 2.0 / OIDC with PKCE, short-lived access tokens, and rotating refresh tokens.
- **Decision:**
  - Backend validates JWT Bearer tokens from an OIDC-compliant IdP (configurable via `Authentication:Oidc` settings; supports Auth0 / Entra External ID / Keycloak / self-hosted Duende/OpenIddict for local dev).
  - Mobile uses `react-native-app-auth` (OIDC + PKCE) and stores tokens in `react-native-keychain`.
  - Every API request (except health/auth discovery) requires a valid JWT + registered `X-Device-Id` header verified against `Devices` (`RevokedAt IS NULL`).

## ADR-004: Backend Architecture & Storage
- **Context:** TRD §1, §5, Backend Schema §1.
- **Decision:**
  - ASP.NET Core Web API (.NET 10 LTS) with Clean Architecture:
    - `MyVault.Domain` (entities, value objects, domain policies, no external deps)
    - `MyVault.Application` (use cases, DTOs, validators, repository/storage interfaces)
    - `MyVault.Infrastructure` (EF Core + SQL Server, blob storage adapter, push adapter, audit)
    - `MyVault.Api` (controllers/endpoints, auth middleware, problem details, OpenAPI)
    - `MyVault.Worker` (.NET BackgroundService for durable reminder scheduling & delivery)
  - Encrypted `.mvault` blobs stored via an `IBlobStorageService` abstraction: Azure Blob Storage / S3-compatible private bucket in staging/prod, and local private encrypted-blob directory or SQL Server `VARBINARY(MAX)` option for local development.

## ADR-005: Privacy & Compliance Gate
- **Context:** PRD §11, Implementation Plan Phase 0.
- **Decision:**
  - Before any production release storing real government identifiers (Aadhaar, PAN, Driving Licence, Passport), complete a jurisdiction-specific privacy/legal review (e.g., India DPDP Act 2023, GDPR/App Store data safety disclosures) and ensure data minimization (masked display by default, optional full number).

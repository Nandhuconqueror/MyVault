# Phase 0 — Threat Model & Security Design

**Product:** MyVault — Secure Personal Document & Financial Manager  
**Date:** 2026-12-18  
**Status:** Draft for Review (Phase 0 Exit Artifact)

## 1. Assets to Protect
1. **Vault Data Encryption Key (DEK)** — 256-bit symmetric key protecting all sensitive fields and `.mvault` attachments.
2. **Local SQLCipher Database Key** — 256-bit key protecting the offline SQLite cache.
3. **Sensitive Fields** — Full card numbers (optional), document numbers (PAN, Aadhaar, Driving Licence, Passport, Voter ID), notes, reminder titles/amounts, calendar event titles/notes.
4. **Encrypted Attachments (`.mvault`)** — Scans, photos, PDFs of identity/financial documents.
5. **Auth Tokens & Device Identity** — OIDC access tokens, rotating refresh tokens, push tokens.

## 2. Explicitly Prohibited Data (Never Collected or Stored)
- CVV / CVC / CID
- ATM PIN / UPI PIN
- OTPs (SMS or email)
- Internet banking / card passwords

Enforced at:
- **UI layer**: No form fields for prohibited data; explicit user warning on card forms.
- **Mobile domain/validation**: Zod schemas & domain validators reject prohibited keys/patterns.
- **Backend API**: DTOs & validators reject any unexpected or prohibited fields.

## 3. Threat Scenarios & Mitigations

| Threat | Impact | Mitigation |
|---|---|---|
| **Stolen unlocked/locked device** | Unauthorized access to vault & attachments | DEK & SQLCipher key stored in iOS Keychain / Android Keystore (`react-native-keychain`) with biometric/passcode access control; app obscures UI on background; plaintext cleared from memory on lock; short reveal window; temporary preview files deleted immediately on viewer close/background. |
| **Backend / SQL Server / Blob breach** | Exposure of stored records & files | Zero-knowledge client-side AES-256-GCM encryption with unique 96-bit nonce per operation and AAD (`recordId\|fieldName\|schemaVersion\|purpose`). Server stores only ciphertext, opaque `StorageObjectKey`, and minimal operational metadata. No raw DEKs or plaintext files on server. |
| **Tampered ciphertext / replay** | Integrity compromise or cross-record substitution | AES-256-GCM authentication tag verification; AAD binds ciphertext to `UserId`, `RecordId`/`AttachmentId`, `FieldName`, `SchemaVersion`, and `KeyVersion`. |
| **Malicious app / backup exposure** | Reading app files or cloud backups | Local cache encrypted with SQLCipher; attachments stored only as `.mvault` ciphertext; Android `allowBackup="false"` and iOS Keychain `AfterFirstUnlockThisDeviceOnly` / `WhenUnlockedThisDeviceOnly`. |
| **Compromised account / token theft** | Unauthorized API access | OIDC + PKCE, short-lived access tokens, rotating refresh tokens, device registration (`Devices` table), device revocation (`RevokedAt`), rate-limiting, no account-enumeration responses. |
| **Lock-screen / push notification leak** | Sensitive bill/document info visible on lock screen | Push payloads contain only generic text (e.g., `"You have a reminder."`). Details fetched and decrypted only after vault unlock. |
| **Lost all devices & recovery material** | Permanent data loss | Clear user warning during onboarding; user-controlled recovery key / passphrase wrapping DEK (`WrappedVaultKeys`). No hidden server-side master key. |

## 4. Data Classification

| Classification | Examples | Storage & Handling |
|---|---|---|
| **Prohibited** | CVV, PIN, OTP, banking passwords | Rejected; never stored or logged. |
| **Restricted (Client-Encrypted)** | Card number, document numbers, notes, attachment bytes, reminder title/amount, event title/notes | Encrypted client-side (AES-256-GCM) before local DB persistence or API upload. Never logged or indexed in plaintext. |
| **Sensitive Metadata (Minimized)** | `DisplayName`, `Category`, `MaskedIdentifier`, `LastFour`, `ExpiryDate`, `Email` | Account-scoped access only; never logged in application logs/analytics/push payloads. |
| **Operational Metadata** | `UserId`, `DeviceId`, `DueAtUtc`, `NextFireAtUtc`, `TimeZoneId`, `RecurrenceRule`, `Status` | Plaintext on server only where required for scheduling/routing; protected by TLS and row-level authorization. |

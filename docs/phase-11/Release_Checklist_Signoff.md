# Phase 11 — QA & Hardening Release Checklist

**Date:** 2026-12-18  
**Branch:** `main`

- [x] **No CVV/CVC, ATM PIN, UPI PIN, OTP or banking passwords are collected or stored** — Enforced in UI forms (`CardFormScreen`), mobile domain (`assertNoProhibitedFields`), and backend (`ProhibitedFieldsPolicy`).
- [x] **Sensitive values and attachments are encrypted client-side** — AES-256-GCM with unique 96-bit nonces, canonical AAD, and `.mvault` binary containers (`FieldCryptoService`, `MvaultContainer`).
- [x] **No plaintext secrets appear in logs, analytics, push messages or database** — `LogRedactionHelper` redacts sensitive headers/fields; `ReminderSchedulerService` & `ReminderUseCases` use generic `"You have a reminder."` text; `SecurityHeadersMiddleware` sets `Cache-Control: no-store`.
- [x] **Key recovery and multi-device sync security** — `KeyWrappingService` wraps DEK client-side with PBKDF2-SHA256 + AES-256-GCM; `WrappedVaultKeys` stores wrapped material only.
- [x] **Notification permissions and denial behavior tested** — `NotificationSettingsScreen` displays in-app fallback notice when OS permission is denied.
- [x] **Reminder recurrence and timezone edge cases tested** — DST spring-forward, Feb end-of-month clamping, Feb 29 leap-year annual recurrence, and idempotency tests pass.
- [x] **Account export and deletion behavior documented and tested** — `POST /api/v1/account/export` and `DELETE /api/v1/account` tested end-to-end.
- [x] **Android backup hardening** — `android:allowBackup="false"` verified in `AndroidManifest.xml`.
- [ ] **Privacy policy, store disclosures, and legal review for government IDs** — Required before public store submission (ADR-005 / Phase 12).
- [ ] **Android Gradle & iOS Xcode production binary builds** — Pending native JDK/Android Studio and macOS/Xcode CI runner (Phase 12).

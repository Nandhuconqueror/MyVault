# MyVault --- Implementation Plan

**Version:** 1.1

## 1. Delivery approach

Build in small, reviewable phases. Each phase must be implemented,
tested, reviewed and committed before starting the next phase. The
mobile application targets Android and iOS from one React Native CLI
codebase. Backend uses ASP.NET Core Web API and SQL Server with modular
Clean Architecture.

## 2. Technology baseline
- Mobile: React Native CLI (bare workflow), TypeScript and React Navigation; no Expo packages or Expo build services.
- Local database: SQLCipher-encrypted SQLite for offline cache.
- Server database: Microsoft SQL Server.
- Backend: ASP.NET Core Web API and .NET background worker.
- Document files: encrypt client-side and persist as actual AES-256-GCM ciphertext in a versioned `.mvault` container.
- Push: FCM for Android and APNs for iOS.

## 3. Phase plan

  -------------------------------------------------------------------------------------
  Phase                   Scope                                 Exit criteria
  ----------------------- ------------------------------------- -----------------------
  0 --- Discovery &       Finalize scope, threat model, data    Approved requirements
  security design         classification, recovery model,       and architecture
                          privacy/legal review                  decisions

  1 --- Repository &      Private `MyVault` repo, React Native  Both apps build;
  foundations             React Native CLI TypeScript app (Community CLI), ASP.NET solution, CI,       lint/tests/CI pass
                          environment setup                     

  2 --- Authentication &  Sign-in, session handling, device     Auth and local key
  vault foundation        registration, secure unlock, key      lifecycle tests pass
                          generation/storage                    

  3 --- Cryptography &    AES-256-GCM adapter, nonce handling,  Security tests show no
  secure storage          AAD, encrypted fields/files, key      plaintext leakage
                          versioning                            

  4 --- Backend &         SQL schema/migrations, API contracts, Integration tests and
  database                authorization, encrypted blob upload  account isolation pass

  5 --- Cards module      Add/list/detail/edit/archive/delete   Card CRUD and
                          card references; masked display       prohibited-field checks
                                                                pass

  6 --- Documents module  Document categories, metadata,        Document workflow and
                          camera/file import, encrypted         attachment tests pass
                          attachments, preview                  

  7 --- Reminders module  One-time/recurring reminders,         Timezone, recurrence
                          scheduler, delivery idempotency,      and duplicate-delivery
                          local notifications                   tests pass

  8 --- Calendar module   Month/week/agenda, birthdays,         Annual recurrence and
                          anniversaries, renewals and custom    calendar tests pass
                          events                                

  9 --- Dashboard &       Upcoming summaries, search,           End-to-end core
  settings                notification settings, device/session journeys pass
                          management                            

  10 --- Sync, recovery & Multi-device encrypted key wrapping,  Recovery and data
  export                  conflict handling, export/delete      lifecycle security
                          flows                                 review passes

  11 --- QA & hardening   Accessibility, performance,           Release checklist
                          penetration test, dependency scan,    signed off
                          backup/restore drills                 

  12 --- Release          Android Gradle / iOS Xcode builds, store         Store submission and
                          metadata, privacy disclosures, staged production monitoring
                          rollout                               ready
  -------------------------------------------------------------------------------------

## 4. Phase task breakdown

### Phase 0 --- Discovery and security design

-   Confirm required document types and fields.
-   Decide whether full card number is truly needed; default to storing
    issuer, nickname and last four digits.
-   Confirm no CVV/PIN/OTP/banking-password storage.
-   Complete threat model covering stolen device, compromised account,
    malicious app, server breach, backup exposure and lost recovery
    material.
-   Decide identity provider, hosting, object storage and notification
    provider.
-   Define recovery and multi-device strategy before implementing sync.
-   Obtain privacy/legal review for government identifiers and
    retention.

### Phase 1 --- Foundation

-   Create private Git repository named `MyVault`.
-   Set up mobile app and API solution.
-   Add coding conventions, environment files, linting, formatting and
    CI.
-   Add README, architecture decision records and contribution workflow.
-   Verify clean builds on Android and iOS build pipeline.

### Phase 2--4 --- Secure foundation and backend

-   Implement OIDC sign-in with PKCE, session rotation and revocation.
-   Implement device registration and secure local vault initialization.
-   Implement audited crypto adapter and key versioning.
-   Create SQL migrations and account-scoped repository methods.
-   Add encrypted attachment storage and short-lived upload/download
    authorization.
-   Add tests for authorization boundaries and tampered ciphertext.

### Phase 5--6 --- Vault features

-   Build card and document list/form/detail screens.
-   Add masking, explicit reveal and re-authentication.
-   Add camera and file selection.
-   Encrypt before upload; preview only after local decryption.
-   Add safe delete/archive and user-facing error states.

### Phase 7--8 --- Time-based features

-   Implement reminder recurrence and timezone model.
-   Build durable background scheduler with idempotent deliveries.
-   Add local notification scheduling and remote push registration.
-   Build calendar views and annual events.
-   Test daylight-saving transitions, timezone changes, offline devices,
    permission denial and app reinstall.

### Phase 9--12 --- Completion and release

-   Complete dashboard, search, settings, export and deletion.
-   Implement and security-review multi-device sync/recovery.
-   Run automated, manual, accessibility and security testing.
-   Prepare privacy policy, terms, data safety declarations and store
    screenshots.
-   Release to internal testers, then staged production rollout.
-   Monitor crashes, API health, reminder processing and notification
    failures.

## 5. Git and repository workflow

Repository: **`MyVault`** (private).

-   Work on feature branches such as `feature/authentication`,
    `feature/card-vault`, `feature/reminders`.
-   After each completed phase: run tests, review changes, remove debug
    code, check secrets, commit and push.
-   Use meaningful commits,
    e.g. `feat(vault): add encrypted document records`.
-   Never commit `.env`, credentials, signing keys, database backups,
    user documents, encryption keys, recovery secrets or production
    data.
-   Use Git Credential Manager or SSH. Configure credentials locally or
    through a secure credential manager; never paste passwords, tokens
    or private keys into chat.
-   Protect the main branch and require CI checks before merge.
-   Tag release candidates and production releases.

## 6. Testing strategy

**Mobile unit tests:** validation, state, use cases, recurrence
calculations, masking and crypto adapter behavior.\
**Mobile UI tests:** onboarding, vault unlock, card/document forms,
reminders, calendar and accessibility.\
**Backend unit tests:** domain rules, recurrence calculation,
authorization policies and validators.\
**Integration tests:** SQL persistence, encrypted blob upload/download,
token lifecycle, scheduler and push-provider adapter.\
**Security tests:** nonce uniqueness, authentication-tag tampering,
cross-account access, log redaction, local storage inspection, backup
exposure and key revocation.\
**End-to-end tests:** create card, add document, create payment
reminder, add birthday, receive generic notification, complete reminder
and delete record.

## 7. Release checklist

-   [ ] No CVV/CVC, ATM PIN, UPI PIN, OTP or banking passwords are
    collected or stored.
-   [ ] Sensitive values and attachments are encrypted client-side.
-   [ ] No plaintext secrets appear in logs, analytics, push messages or
    database.
-   [ ] Key recovery and multi-device sync have passed independent
    security review.
-   [ ] Notification permissions and denial behavior are tested.
-   [ ] Reminder recurrence and timezone edge cases are tested.
-   [ ] Account export and deletion behavior is documented and tested.
-   [ ] Privacy policy and store disclosures are complete.
-   [ ] Android and iOS production builds pass QA.
-   [ ] Backup restoration and incident response procedures are tested.

## 8. Key risks and mitigations

  -----------------------------------------------------------------------
  Risk                                Mitigation
  ----------------------------------- -----------------------------------
  Device theft                        OS secure storage,
                                      biometric/passcode unlock, short
                                      reveal windows, session revocation

  Backend breach                      Client-side encryption,
                                      ciphertext-only storage, minimal
                                      metadata

  Lost keys                           User-controlled recovery design and
                                      clear unrecoverability warning

  Duplicate/missed notifications      Durable scheduler, idempotency,
                                      local notification fallback and
                                      reconciliation

  Sensitive lock-screen exposure      Generic notification payloads

  Government data compliance          Data minimization,
                                      jurisdiction-specific privacy/legal
                                      review

  React Native native cryptography module compatibility       Validate library/native build
                                      early; use reviewed native module
                                      if necessary
  -----------------------------------------------------------------------

## 9. Definition of done

A phase is complete only when its acceptance criteria are met, automated
tests pass, security/privacy implications are reviewed, documentation is
updated, changes are committed and pushed to the private repository, and
no secrets or real user documents are included in Git.

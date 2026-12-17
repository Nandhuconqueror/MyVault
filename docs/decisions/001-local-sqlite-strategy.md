# ADR 001: Local SQLite Strategy

- **Status:** Accepted (Phase 2)
- **Date:** 2026-12-17

## Context and Problem

MyVault is an offline-first, single-user personal organizer for iOS and Android with no backend or cloud sync. Structured records (cards, documents, payments, payment history, calendar events, reminders, and non-secret settings) must persist reliably across app restarts, support relational integrity, and remain testable on Windows without launching an iOS simulator.

## Decision

1. Use `expo-sqlite` (`openDatabaseAsync('myvault.db')`) as the single source of truth for structured local data, with `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL`.
2. Abstract database access behind a minimal `DatabaseClient` interface in `src/infrastructure/database/connection/DatabaseClient.ts`.
3. Manage schema evolution using explicit, transactional, versioned migrations recorded in `schema_migrations`.
4. Use parameterized SQL (`?` placeholders) exclusively across all repositories.
5. Keep `app_settings` strictly for non-secret preferences; cryptographic keys and secrets belong in `expo-secure-store` (Keychain/Keystore), never in SQLite.

## Alternatives Considered

- **AsyncStorage / JSON files:** Rejected due to lack of relational constraints, indexing, atomic transactions, and schema migration guarantees.
- **SQLCipher-only full-DB encryption:** Deferred; `expo-sqlite` does not encrypt databases by default, and per-field authenticated encryption (AES-256-GCM at the repository/encryption layer in Phases 3–4) provides explicit, auditable, versioned at-rest protection across both iOS and Android.

## Security and Maintenance Implications

- `expo-sqlite` stores rows in plaintext until the encryption layer is integrated in Phases 3–4; therefore, no real sensitive card or government ID values should be stored before the encryption acceptance gate passes.
- `DatabaseClient` enables running repository and migration tests directly against real SQLite (`node:sqlite` in-memory) in Jest on Windows.

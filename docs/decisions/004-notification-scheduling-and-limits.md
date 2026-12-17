# ADR 004: Local Notification Scheduling and iOS Limits

- **Status:** Accepted (Phase 7)
- **Date:** 2026-12-17

## Context and Problem

MyVault schedules local on-device reminders for upcoming payments, document expiries, and calendar events using `expo-notifications`. iOS enforces a hard limit of 64 pending scheduled local notifications per app, and notifications must never disclose sensitive personal details (card numbers, government IDs, document contents, or balances) on the lock screen.

## Decision

1. **Central Reconciliation:** Maintain `reminders` rows in SQLite as the source of truth and run `reconcileNotifications` on app launch and after any payment, document, or event mutation. Reconciliation cancels all OS pending notifications and schedules the prioritized plan cleanly, preventing duplicates.
2. **iOS 64-Limit Prioritization:** Sort all eligible future reminders by trigger timestamp ascending (nearest first) and cap scheduled OS notifications at `60` (`MAX_SCHEDULED_NOTIFICATIONS`).
3. **Privacy-Safe Copy:** All notification titles and bodies are generic (e.g., `"Payment Reminder"`, `"Document Renewal Reminder"`, `"Calendar Reminder"`).
4. **Graceful Permission Handling:** When notification permission is not granted, reconciliation returns cleanly without throwing or blocking offline app usage.

## Alternatives Considered

- **Incremental add/cancel per record without reconciliation:** Rejected because missed cancellations, recurring date advances, or OS limit overflow can drift out of sync with SQLite.

## Security and Maintenance Implications

- OS notification delivery timing is governed by iOS and Android power-management policies and is not guaranteed to the exact second.
- Notification behavior should be verified on a physical iPhone and Android device in Phase 10.

# ADR 003: Date-Only and Recurrence Handling

- **Status:** Accepted (Phase 5)
- **Date:** 2026-12-17

## Context and Problem

Payment due dates, document expiry dates, and calendar events represent calendar dates (`YYYY-MM-DD`) rather than instants in UTC. Converting date-only strings through `new Date(...)` in local timezones can shift dates backward or forward by a day across timezone boundaries, and monthly/yearly recurrences must behave predictably around month-end (e.g., 31st) and leap days (Feb 29).

## Decision

1. **Date-Only Storage & Arithmetic:** Store `dueDate`, `issueDate`, `expiryDate`, and `eventDate` as ISO `YYYY-MM-DD` strings and perform calendar arithmetic on parsed `(year, month, day)` tuples without local-timezone conversion.
2. **Month-End Clamping:** When advancing a `monthly`, `quarterly`, or `yearly` payment to a target month that has fewer days than the current day (e.g., `2026-01-31` + 1 month, or `2024-02-29` + 1 year), clamp to the last valid day of the target month (`2026-02-28`, `2025-02-28`).
3. **Leap-Day Event Policy:** Annual calendar events (such as birthdays or anniversaries) on February 29 occur on **February 28** in non-leap years.
4. **Integer Money:** Store all monetary amounts as integer minor units (`amountMinor` in paise) and parse/format via integer string operations without floating-point arithmetic.

## Alternatives Considered

- **Storing UTC timestamps for due dates:** Rejected because timezone offsets can shift a due date to the previous or next calendar day.

## Security and Maintenance Implications

- Pure date-only helpers in `domain/rules/` are deterministic across all timezones and unit-tested without RN/Expo dependencies.

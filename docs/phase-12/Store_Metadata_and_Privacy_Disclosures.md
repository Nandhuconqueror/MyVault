# Phase 12 — Store Metadata & Privacy Disclosures

## 1. App Store / Google Play Summary
- **App Name:** MyVault — Secure Personal Document & Financial Manager
- **Positioning:** Private encrypted organizer for personal identity document references, payment-card references, bill reminders, and special occasions.
- **Explicit Disclaimer:** MyVault is not a bank, payment processor, or government identity issuer. Stored documents are personal encrypted copies and are not verified as official proof of identity.

## 2. Data Safety & Privacy Nutrition Label Disclosures
- **Data Collected & Linked to Identity:**
  - **Email address & OIDC subject:** Account authentication and device management.
  - **Device identifier & push token (encrypted at rest):** Delivery of generic reminder notifications (`"You have a reminder."`).
  - **Encrypted vault ciphertext & `.mvault` blobs:** End-to-end encrypted on-device with AES-256-GCM before upload; server cannot decrypt user payloads or attachments.
  - **Operational scheduling metadata:** Reminder due timestamps, IANA timezone, and recurrence rules required for server-side scheduling.
- **Data Explicitly NOT Collected:**
  - CVV/CVC, ATM PIN, UPI PIN, OTPs, banking/card passwords.
- **Data Deletion & Export:**
  - Users can export encrypted vault data (`POST /api/v1/account/export`) and permanently delete their account, devices, wrapped keys, and encrypted blobs (`DELETE /api/v1/account`).

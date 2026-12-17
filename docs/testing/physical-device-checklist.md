# MyVault Physical-Device Test Checklist (iOS & Android)

Complete this checklist on both a physical **iPhone** and a physical **Android** device using standalone/development builds in Phase 10.

## 1. Offline Operation
- [ ] Enable Airplane Mode (Wi-Fi and Cellular off).
- [ ] Launch MyVault and verify Dashboard, Wallet, Document Vault, Payments, Calendar, and Settings work with zero network access.

## 2. Wallet & Card Encryption
- [ ] Add a credit card and a debit card; confirm only masked digits (`•••• 1234`) appear in list and detail views.
- [ ] Confirm no CVV, PIN, OTP, or full card number fields exist.
- [ ] Force-close and relaunch the app; verify cards persist and decrypt cleanly.

## 3. Document Vault & Encrypted Files
- [ ] Import a PDF and an image (JPEG/PNG) using the system document picker.
- [ ] Preview the image (in-memory modal) and the PDF (OS viewer).
- [ ] Force-close and relaunch; confirm attachments remain available.
- [ ] Delete a document and verify it is removed from the list and Calendar renewals.

## 4. Payments & Recurrence
- [ ] Create a one-time payment and a monthly recurring payment.
- [ ] Mark the recurring payment as paid; confirm payment history is recorded and the next occurrence is created.
- [ ] Verify Upcoming, Overdue, Paid, and All filters.

## 5. Calendar & Events
- [ ] Create an annual birthday/anniversary event and verify Month View and Agenda View match.
- [ ] Confirm document expiry dates appear in the Calendar.

## 6. Local Notifications
- [ ] Grant notification permission from Settings.
- [ ] Verify scheduled reminders trigger with generic, privacy-preserving text (no card digits, IDs, or amounts).
- [ ] Mark a payment as paid and confirm it stops notifying.

## 7. App Lock, Privacy Cover & Wipe
- [ ] Enable Biometric / Device Lock in Settings and test `Immediately` and `After 30 seconds` timeouts.
- [ ] Background the app and inspect the OS app switcher to confirm the privacy cover hides sensitive content.
- [ ] Verify failed/cancelled authentication does not reveal protected screens.
- [ ] Test **Clear All Local Data** (two-step confirmation) and verify all data is erased.

## 8. Accessibility & Layout
- [ ] Test with larger OS dynamic text / font scaling on both iPhone and Android.
- [ ] Confirm all buttons, forms, and tab bars remain readable and usable without clipping.

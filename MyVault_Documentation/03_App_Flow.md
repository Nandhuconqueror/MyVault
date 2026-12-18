# MyVault --- Application Flow

**Version:** 1.0

## 1. Navigation map

``` text
Launch
 ├─ First launch → Welcome → Privacy & Security → Create account / Sign in
 └─ Returning user → Session check → Biometric / Vault passcode unlock
                                      │
                                      ▼
                              Main Dashboard
       ┌──────────────┬───────────────┬─────────────┬──────────────┐
       │ Home         │ My Vault      │ Calendar    │ Settings     │
       └──────────────┴───────────────┴─────────────┴──────────────┘

My Vault
 ├─ Cards
 │   ├─ Add card → Enter allowed details → Encrypt → Save
 │   └─ Card detail → Re-authenticate to reveal → Edit / Archive / Delete
 ├─ Documents
 │   ├─ Add document → Select type → Enter metadata → Attach file → Encrypt → Save
 │   └─ Document detail → Unlock → Preview / Edit / Export / Delete
 └─ Other personal records

Home / Reminders
 ├─ Upcoming payments → Reminder detail → Mark paid / Snooze / Reschedule
 └─ Add reminder → Amount / Due date / Repeat / Alert offsets → Save

Calendar
 ├─ Month / Week / Agenda
 ├─ Add birthday / anniversary / renewal / custom event
 └─ Event detail → Edit / Complete / Delete

Settings
 ├─ Security & biometrics
 ├─ Notification preferences
 ├─ Devices & sessions
 ├─ Backup / recovery
 ├─ Export my data
 ├─ Privacy & permissions
 └─ Delete account
```

## 2. Onboarding and vault setup

1.  Launch app and show product introduction.
2.  Explain what data is stored and what must never be stored (CVV,
    PINs, OTPs and banking passwords).
3.  User creates an account or signs in.
4.  Verify account using the selected identity provider.
5.  Create the local vault and generate a random DEK.
6.  Protect the DEK using platform secure storage.
7.  Ask the user to enable biometrics; provide a secure passcode
    fallback.
8.  Explain recovery limitations and ask the user to complete the
    recovery setup before enabling multi-device sync.
9.  Ask permission for notifications contextually when the user creates
    the first reminder, not immediately on first launch.
10. Open dashboard.

## 3. Add a payment card

1.  Open My Vault → Cards → Add Card.
2.  Select credit or debit.
3.  Enter nickname, issuer, network, optional cardholder name, optional
    card number and expiry.
4.  Show a clear warning: do not enter CVV/CVC, ATM PIN, UPI PIN or OTP.
5.  Validate and display a masked preview.
6.  Encrypt sensitive fields on device.
7.  Save encrypted record and safe metadata.
8.  Show confirmation and return to card list.

## 4. Add a government/personal document

1.  Open My Vault → Documents → Add Document.
2.  Select document type (Driving Licence, PAN, Aadhaar, Passport, Voter
    ID, Other).
3.  Enter only required metadata; prefer masked identifier display.
4.  Add a photo, scan or PDF from camera/files.
5.  Explain that the attachment will be encrypted before upload.
6.  Encrypt fields and file locally; upload ciphertext.
7.  Show document card with safe metadata and masked number.
8.  On open, require vault unlock/re-authentication before reveal or
    preview.

## 5. Add a bill/payment reminder

1.  Tap Add Reminder from dashboard or Reminders.
2.  Enter title, category, amount/currency (optional), due date and
    time.
3.  Choose one-time or recurrence (monthly, yearly, custom).
4.  Select alert offsets (for example, on due date, one day before,
    three days before).
5.  Choose notification channel and timezone behavior.
6.  Save reminder and schedule local/server jobs.
7.  Display reminder in dashboard and calendar.
8.  On notification tap, open the app; unlock vault if required; show
    reminder detail.
9.  User marks paid, snoozes or reschedules. Record completion timestamp
    and next recurrence.

## 6. Add a birthday or special day

1.  Open Calendar → Add Event.
2.  Select Birthday, Anniversary, Renewal or Custom.
3.  Enter title and date; choose annual recurrence where applicable.
4.  Optionally enter a contact label or notes.
5.  Choose advance reminder and time.
6.  Save and show event on calendar and upcoming list.

## 7. Search and retrieval

-   Search safe metadata such as nickname, issuer, document category or
    event title.
-   Do not build server-side plaintext search over encrypted document
    numbers or file contents.
-   Sensitive fields are revealed only after explicit user action and
    re-authentication.
-   Search results should not expose full identifiers.

## 8. Logout, device change and recovery

-   Logout clears decrypted memory and session tokens.
-   Device revocation invalidates refresh tokens and push endpoint
    registration.
-   New device setup authenticates the user, then uses the approved
    end-to-end encrypted recovery/key-wrapping flow.
-   If the user loses all authorized devices and recovery material,
    explain clearly that zero-knowledge encrypted data may be
    unrecoverable. Never add a hidden server-side master key.

## 9. Error and edge flows

-   Notification permission denied: retain in-app reminders and show a
    settings link.
-   Offline: allow only explicitly supported encrypted local operations;
    mark sync pending.
-   Upload interrupted: retry ciphertext upload safely using idempotent
    attachment IDs.
-   Expired session: request sign-in without discarding encrypted local
    data.
-   Wrong biometric/passcode: rate-limit retries and follow platform
    secure-storage protections.
-   Duplicate reminder: warn and allow user choice; do not silently
    merge.
-   Timezone change: recalculate future occurrences while preserving the
    intended local wall-clock time where configured.

# MyVault --- Product Requirement Document (PRD)

**Version:** 1.0\
**Date:** 18 December 2026\
**Product:** MyVault --- Secure Personal Document & Financial Manager\
**Platforms:** iOS and Android

## 1. Product vision

MyVault is a secure personal mobile application that helps an individual
organize important identity documents, payment-card references, upcoming
bills, and personal occasions in one place. It is a private organizer
and reminder tool; it is not a bank, payment processor, government
identity issuer, or credit-card transaction system.

## 2. Problem statement

People keep identity documents, card information, bill due dates, and
important personal dates across wallets, galleries, email, paper files,
and calendar apps. This makes information difficult to find and
increases the chance of missed payments or occasions. MyVault provides a
single, encrypted, searchable and reminder-enabled place to manage these
items.

## 3. Goals and success measures

-   Securely store and retrieve selected personal document information
    and encrypted document files.
-   Organize credit/debit card references without collecting prohibited
    authentication secrets.
-   Remind users before bills and other scheduled obligations are due.
-   Provide a calendar for birthdays, anniversaries, renewals and custom
    occasions.
-   Work on both Android and iOS from a shared codebase.
-   Give users control over notifications, data export, account deletion
    and recovery.

**Indicative success measures** - User can complete onboarding and
create the first vault item in under five minutes. - A saved reminder is
scheduled and delivered at the configured time, subject to OS
notification permissions and network/device availability. - No sensitive
field or document plaintext is written to application logs, analytics,
crash reports or notification payloads. - Automated tests cover all
critical encryption, authentication, reminder and data-access paths.

## 4. Target users and primary scenarios

-   Individuals who want to keep identity documents organized.
-   People managing multiple credit/debit cards and recurring bill due
    dates.
-   People who want reminders for birthdays, anniversaries, renewals and
    other special days.

**Primary scenarios** 1. Add a driving licence, PAN reference, Aadhaar
reference or another identity document. 2. Attach a scan/photo/PDF and
retrieve it after biometric unlock. 3. Add a card nickname, issuer,
network, last four digits and expiry month/year. 4. Add a bill amount,
due date, recurrence and advance reminder. 5. Add a birthday or
anniversary and choose an annual reminder. 6. Search, edit, archive,
export or delete vault items.

## 5. Scope

### In scope --- MVP

-   Email-based account registration and sign-in.
-   Secure vault setup and biometric app unlock.
-   Credit/debit card reference records.
-   Government and personal document records.
-   Image/PDF attachments encrypted on the device and stored as authenticated ciphertext (versioned `.mvault` container), never as plaintext persistent files.
-   Payment/bill reminders with configurable advance notifications.
-   Calendar with birthdays, anniversaries, renewals and custom events.
-   Dashboard showing upcoming reminders and recently added items.
-   Search, categories, archive, export and delete.
-   Push notification registration and preferences.
-   Encrypted backup/synchronization of ciphertext across a user's
    devices, once multi-device key recovery is implemented and tested.

### Out of scope for MVP

-   Initiating payments, bank account aggregation or accessing card
    transactions.
-   Reading OTP messages or emails automatically.
-   Storing CVV/CVC, ATM PIN, UPI PIN, OTP, banking passwords or card
    passwords.
-   Government identity verification, DigiLocker integration or claiming
    official document validity.
-   Credit score, lending, investment or insurance functionality.
-   Shared family vaults and organization/team accounts.

## 6. Functional requirements

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  FR-01                   Register, sign in, sign Must
                          out and recover account 
                          access using a secure   
                          flow.                   

  FR-02                   Require vault unlock    Must
                          using device biometrics 
                          or a vault passcode     
                          fallback.               

  FR-03                   Create, view, edit,     Must
                          archive and delete card 
                          records.                

  FR-04                   Create, view, edit,     Must
                          archive and delete      
                          identity/personal       
                          document records.       

  FR-05                   Attach and preview      Must
                          supported images and    
                          PDF files after vault   
                          unlock.                 

  FR-06                   Encrypt sensitive       Must
                          fields and files before 
                          they leave the device.  

  FR-07                   Create one-time and     Must
                          recurring bill/payment  
                          reminders.              

  FR-08                   Configure reminder      Must
                          offsets, time and       
                          notification            
                          preferences.            

  FR-09                   Add birthdays,          Must
                          anniversaries, renewals 
                          and custom calendar     
                          events.                 

  FR-10                   Show upcoming items in  Must
                          dashboard and calendar  
                          views.                  

  FR-11                   Search by safe metadata Must
                          such as category,       
                          nickname and issuer.    

  FR-12                   Support secure export   Should
                          and permanent           
                          account/data deletion.  

  FR-13                   Support encrypted sync  Should
                          across authorized       
                          devices.                

  FR-14                   Provide reminder        Should
                          completion, snooze and  
                          reschedule actions.     
  -----------------------------------------------------------------------

## 7. Data requirements

-   Card record: nickname, issuer, card network/type, cardholder name if
    needed, encrypted card number only if the user chooses to save it,
    last four digits for display, expiry month/year, notes.
-   Identity record: document type, display name, issuing authority,
    expiry/issue dates where relevant, encrypted document number and
    encrypted attachments.
-   Reminder: title, amount and currency where relevant, due date/time,
    recurrence rule, lead-time settings, status.
-   Calendar event: title, event type, date, recurrence, reminder
    settings and optional notes.
-   Store only the minimum data required for the feature. Prefer masked
    identifiers and avoid collecting full Aadhaar numbers unless there
    is a clear user need and a compliant basis.

## 8. Security and privacy requirements

-   Use client-side authenticated encryption (AES-256-GCM) for sensitive
    fields and files, with a unique nonce/IV for every encryption
    operation.
-   Keep encryption keys in iOS Keychain / Android Keystore-backed
    secure storage. Do not store raw vault keys in SQLite, ordinary
    preferences, source code or backend tables.
-   Backend stores ciphertext and the minimum operational metadata
    required for sync and reminders; it must not receive plaintext
    document contents or encryption keys.
-   Never store CVV/CVC, ATM PIN, UPI PIN, OTP or banking passwords.
-   Mask card numbers and identity numbers in normal UI. Require
    explicit reveal action and re-authentication for sensitive views.
-   Push payloads must not contain card numbers, identity numbers,
    document names that reveal sensitive content, or bill details. Use
    generic text such as "You have a reminder."
-   Apply TLS in transit, rate limiting, secure session handling, audit
    events without sensitive values, and account deletion.
-   Explain that biometric unlock protects local access; it does not
    replace account authentication or device security.

## 9. Non-functional requirements

-   Security: threat modelling, secure storage, encryption tests and
    dependency scanning.
-   Performance: dashboard should load quickly with paginated history
    and lazy-loaded attachments.
-   Reliability: reminder scheduling must handle timezone changes, app
    restarts and token refresh.
-   Accessibility: scalable text, screen-reader labels, adequate
    contrast and touch targets.
-   Compatibility: supported current iOS and Android versions defined at
    release.
-   Maintainability: modular Clean Architecture, typed contracts,
    automated CI and documented migrations.
-   Privacy: consent-based notifications, data minimization and
    transparent retention/deletion behavior.

## 10. Acceptance criteria

-   A user can add a card without any CVV/PIN field being available.
-   Sensitive values and document bytes are encrypted before API upload.
-   Database inspection and application logs reveal no plaintext
    sensitive values.
-   User can create a due-date reminder and see it on dashboard and
    calendar.
-   User can create an annual birthday reminder and change its
    notification time.
-   Notification content is generic and does not expose private data on
    a locked screen.
-   User can revoke a device/session and delete vault data through a
    clearly explained process.

## 11. Risks and assumptions

-   Push delivery is best-effort and depends on network, OS permissions,
    battery settings and provider availability. Important reminders
    should also use local notifications where supported.
-   Cross-device sync requires a safe key-wrapping/recovery design. Do
    not enable it by simply uploading a raw key.
-   Government identity data is highly sensitive. Obtain legal/privacy
    review for the intended operating jurisdictions before release.
-   This product stores references and files; it does not guarantee that
    a stored document is accepted as an official proof of identity.

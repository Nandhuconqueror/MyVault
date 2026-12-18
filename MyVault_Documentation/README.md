# MyVault Documentation Package — Version 1.1

Six project documents: PRD, TRD, App Flow, UI/UX Design, Backend Schema and Implementation Plan.

**Updated technology baseline:** React Native CLI (bare workflow, no Expo) + TypeScript + React Navigation; ASP.NET Core Web API; Microsoft SQL Server server database; SQLCipher-encrypted SQLite local database; FCM/APNs push notifications.

**Document protection:** Document files are encrypted on-device using authenticated AES-256-GCM and stored/uploaded as actual ciphertext in a versioned `.mvault` container. The extension alone does not provide encryption. SQL Server stores encrypted payloads/metadata or an opaque pointer to encrypted blob storage; never plaintext document bytes or raw encryption keys.

Read the six numbered documents in order. Complete security and privacy review before storing real government identifiers.

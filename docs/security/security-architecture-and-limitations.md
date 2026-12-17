# MyVault Security Architecture and Limitations

## 1. Access Control (App Lock & Privacy Cover)

- **Biometric / Device Lock:** Controlled via `ExpoBiometricAdapter` (`expo-local-authentication`) with device passcode fallback (`disableDeviceFallback: false`).
- **Fail-Closed Gate:** When `appLockEnabled` is `true`, `AppLockProvider` renders the lock screen before mounting any vault screens. Failed or cancelled authentication never reveals protected content.
- **Background & App-Switcher Protection:** When `AppState` transitions to `inactive` or `background` while App Lock is enabled, `AppLockProvider` renders an opaque privacy cover over the view hierarchy and records the background timestamp. On resume, `shouldLockOnResume` enforces the configured timeout (`0s`, `30s`, `60s`, `300s`).

## 2. Encryption & Key Storage

- **Algorithm:** AES-256-GCM (`@noble/ciphers/aes.js`) with unique 12-byte CSPRNG nonces (`expo-crypto`) and 16-byte authentication tags.
- **Key Protection:** The 256-bit Data Encryption Key (DEK) is stored in `expo-secure-store` (iOS Keychain / Android Keystore) using `WHEN_UNLOCKED_THIS_DEVICE_ONLY`. No key material is stored in SQLite or source code.
- **Encrypted at Rest:** All payment-card fields (`cards`), all identity-document metadata (`documents`), and all imported document attachments (`vault_blobs/<uuid>.vault`).
- **Recovery Consequence:** Because `WHEN_UNLOCKED_THIS_DEVICE_ONLY` is bound to the current device and excluded from unencrypted backups, wiping the device, uninstalling without a future encrypted export, or clearing Keychain/Keystore state makes encrypted records unrecoverable.

## 3. Logs, Notifications & Temporary Files

- `logger` never accepts or prints entity payloads, card numbers, government IDs, or keys.
- Local notifications use generic titles and bodies (`"Payment Reminder"`, `"Document Renewal Reminder"`, `"Calendar Reminder"`).
- Image previews render from in-memory `data:` URIs; PDF temporary preview files are written to `Paths.cache/vault_preview` only for the active preview call and deleted immediately in `finally`.

## 4. Full Local Data Wipe

- Settings includes a two-step confirmed **Clear All Local Data** action (`clearAllLocalData`) that cancels all OS notifications, deletes `vault_blobs` and `vault_preview`, clears all SQLite tables, and removes the DEK from `SecureStore`.

## 5. Known Limitations

- Biometrics protect UI access; they do not replace device passcode/OS encryption.
- A compromised (jailbroken/rooted) OS with runtime memory inspection is outside the threat model of a local mobile app.

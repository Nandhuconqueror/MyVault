# ADR 002: Encryption and Key Lifecycle

- **Status:** Accepted (Phase 3)
- **Date:** 2026-12-17

## Context and Problem

MyVault stores sensitive payment-card references and (in Phase 4) government identity metadata and document files on the user's iOS and Android devices. `expo-sqlite` does not encrypt databases by default, and app-private files must be encrypted before persistence with zero plaintext fallback.

## Decision

1. **Authenticated Encryption:** Use **AES-256-GCM** via `@noble/ciphers/aes.js` (`gcm`) rather than custom cryptography or encoding.
2. **Unique Nonces:** Generate a fresh 12-byte (96-bit) cryptographically random nonce per encryption operation using `expo-crypto` (`getRandomBytesAsync`).
3. **Versioned Payloads:** Persist `encryptedPayload`, `nonce`, `authTag`, `keyVersion`, and `encryptionVersion` (starting at `1`) so future key rotation or algorithm upgrades can be migrated cleanly.
4. **Key Management:** Generate a 256-bit Data Encryption Key (DEK) on first use via `expo-crypto` and store it in `expo-secure-store` (iOS Keychain / Android Keystore) using `WHEN_UNLOCKED_THIS_DEVICE_ONLY`.
5. **Fail Closed:** If `SecureStore` is unavailable, a key is missing/corrupt, or GCM authentication fails, throw an explicit error and never write or return plaintext.
6. **Data Minimization:** Never collect or store CVV/CVC, ATM PIN, UPI PIN, OTP, internet-banking passwords, or full card numbers.

## Alternatives Considered

- **Native-only AES-GCM modules:** Rejected for now because they do not run in Expo Go during early Windows-based testing; `@noble/ciphers` + native `expo-crypto` CSPRNG + native `expo-secure-store` works in both Expo Go and EAS standalone builds.

## Security and Maintenance Implications

- Because `WHEN_UNLOCKED_THIS_DEVICE_ONLY` does not migrate keys across device backups, losing the device or wiping app/Keychain state makes encrypted records unrecoverable; this will be surfaced clearly to the user in Settings.
- Key rotation can be implemented in the future by incrementing `ACTIVE_KEY_VERSION` while keeping older `keyVersion` entries readable via `getKeyByVersion`.

# ADR 005: Private iPhone and Android Build Strategy

- **Status:** Accepted (Phase 10)
- **Date:** 2026-12-17

## Context and Problem

MyVault is developed on Windows and must be installed privately on the user's physical iPhone (without App Store publication) and Android device. Windows cannot run Xcode locally, and signing credentials (`.p12`, `.mobileprovision`, `.jks`, `.keystore`) must never be committed to Git.

## Decision

1. **Cloud Builds via EAS:** Use Expo Application Services (`npx eas-cli@latest`) for both iOS (cloud macOS builders) and Android builds.
2. **Identifiers:** Use `com.nandhukumar.myvault` for both `ios.bundleIdentifier` and `android.package` in `app.json`.
3. **Private Distribution Profiles:** Configure `eas.json` with `distribution: "internal"` for `development` and `preview` (Android produces an installable `.apk`; iOS produces an ad-hoc internal `.ipa` for registered UDIDs—no App Store submission).
4. **Managed Credentials:** Let EAS Credentials manage Apple distribution certificates, provisioning profiles, and Android keystores securely outside the Git repository.

## Alternatives Considered

- **Local Xcode builds:** Not possible on Windows.
- **App Store / TestFlight distribution:** Explicitly excluded by product requirements.

## Security and Maintenance Implications

- **Apple Developer Program & Expiry:** Ad-hoc iOS internal provisioning profiles require a paid Apple Developer Program membership and expire annually (requiring a fresh build/reinstall when renewed).
- **Data Persistence Across Updates:** Installing an updated build signed with the same bundle ID and signing certificate preserves SQLite data and Keychain/Keystore keys (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`). **Uninstalling** the app before reinstalling will wipe the Keychain DEK and make existing encrypted records unrecoverable.

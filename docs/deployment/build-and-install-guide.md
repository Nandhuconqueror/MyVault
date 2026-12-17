# MyVault Private Build & Installation Guide (Windows → iOS & Android)

All builds run via **EAS Build** in the cloud—never run Xcode commands on Windows, and never commit `.p12`, `.mobileprovision`, `.jks`, `.keystore`, or passwords to Git.

## Prerequisites

1. **Expo Account:** Create or sign in to an Expo account.
2. **Apple Developer Program (Required for standalone iOS on Windows):** Required to register your iPhone's UDID and sign an internal ad-hoc `.ipa` (valid 1 year, no App Store submission).

## 1. Authenticate & Initialize EAS Project

Run from `d:\Nandha Kumar 2027\MyVault`:

```powershell
npx eas-cli@latest login
npx eas-cli@latest init
```

## 2. Android Private Build (APK)

```powershell
npx eas-cli@latest build --platform android --profile preview
```

- When prompted, let EAS generate and store the Android keystore.
- Once complete, scan the QR code or download the `.apk` directly onto your Android device to install.

## 3. iPhone Private Build (Internal Ad-Hoc IPA — No App Store)

1. Register your iPhone UDID:
   ```powershell
   npx eas-cli@latest device:create
   ```
   Open the generated URL on your iPhone to register its UDID with your Apple Developer account.
2. Build the private iOS `.ipa`:
   ```powershell
   npx eas-cli@latest build --platform ios --profile preview
   ```
   EAS will sign in to Apple Developer interactively and manage the distribution certificate and ad-hoc provisioning profile.
3. Open the build link/QR code in Safari on your registered iPhone to install MyVault directly.

## 4. Rebuilding & Reinstalling Notes

- **Normal Updates:** Install the new build over the existing app (same `com.nandhukumar.myvault` identifier and signing key) to preserve your SQLite database, encrypted vault files, and Keychain/Keystore encryption key.
- **Do Not Uninstall First:** Uninstalling the app removes the `WHEN_UNLOCKED_THIS_DEVICE_ONLY` encryption key, making previously encrypted records unrecoverable.
- **Profile Expiry:** Ad-hoc iOS provisioning profiles expire after 1 year; run a new `preview` build and install it over the existing app before expiry.
- **On-Device Verification:** Complete [physical-device-checklist.md](../testing/physical-device-checklist.md) after installing on both devices.

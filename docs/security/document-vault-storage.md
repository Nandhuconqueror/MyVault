# Document Vault Encrypted Storage & Preview Policy

## At-Rest Storage

1. **Metadata Encryption:** All document metadata fields (`documentType`, `title`, `issuer`, `maskedReference`, `issueDate`, `expiryDate`, `encryptedFilePath`, `mimeType`, `notes`) are serialized and encrypted with **AES-256-GCM** before persistence in SQLite (`documents` table).
2. **Binary File Encryption:** Imported PDFs and images are encrypted with **AES-256-GCM** and written using a 37-byte binary envelope (`MVLT` magic, `encryptionVersion`, `keyVersion`, 12-byte nonce, 16-byte auth tag) followed by ciphertext bytes.
3. **Opaque Filenames:** Encrypted blobs are stored in `Paths.document/vault_blobs/<uuid>.vault`. User names, document types, and reference numbers never appear in filenames.
4. **Picker Cache Cleanup:** After encrypting an imported file, `ExpoEncryptedFileStore` deletes any app-controlled copy inside `Paths.cache`.

## Controlled Preview Flow

- **Images (`image/*`):** Decrypted in memory and rendered via an in-memory `data:` URI inside a modal. Plaintext image bytes are never written back to disk.
- **PDFs / Other Documents:** Decrypted into a temporary file inside `Paths.cache/vault_preview/<uuid>.<ext>` immediately before invoking the OS viewer (`File.preview` or `Sharing.shareAsync`), and deleted in the `finally` block immediately after the preview call completes.

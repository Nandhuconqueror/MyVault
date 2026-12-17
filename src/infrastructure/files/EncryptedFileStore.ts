export interface TemporaryPreviewHandle {
  uri: string;
  cleanup: () => void;
}

export interface EncryptedFileStore {
  saveEncryptedFile(sourceUri: string): Promise<string>;
  readDecryptedBytes(opaqueFileId: string): Promise<Uint8Array>;
  createTemporaryPreviewFile(
    opaqueFileId: string,
    extension: string
  ): Promise<TemporaryPreviewHandle>;
  deleteEncryptedFile(opaqueFileId: string): Promise<void>;
  clearAllFiles(): Promise<void>;
}

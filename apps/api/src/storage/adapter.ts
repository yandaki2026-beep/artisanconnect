export interface StoredFile {
  key: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
}

export interface StorageAdapter {
  readonly kind: string;
  /**
   * Persist a buffer to the configured storage.
   * Implementations must never trust user-provided filenames as path or
   * identifier (RULE-FILE-003): only the platform-generated key is used.
   */
  save(input: {
    buffer: Buffer;
    mimeType: string;
    /** Platform-generated, not from user input (e.g. a uuid). */
    key: string;
    /** Namespace: avatar | portfolio | verification */
    folder: 'avatar' | 'portfolio' | 'verification';
  }): Promise<StoredFile>;
  /** Delete by storage key. Missing files are treated as success. */
  delete(key: string): Promise<void>;
  /** Resolve absolute path/local location for streaming. Only for the local adapter. */
  localPath?(key: string): string;
}
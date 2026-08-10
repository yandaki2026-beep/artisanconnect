import { mkdir, unlink, writeFile } from 'fs/promises';
import { resolve, join } from 'path';
import { env } from '../config/env';
import { StorageAdapter, StoredFile } from './adapter';

type Folder = 'avatar' | 'portfolio' | 'verification';

// Files are stored in a directory OUTSIDE any executable/script path and are
// never served from a guessable location. They are streamed through a
// controlled media route that validates ownership and type.
function storageRoot(): string {
  // Test/relative dirs resolve against the workspace root for deterministic cleanup.
  if (env.STORAGE_DIR.startsWith('.')) {
    return resolve(process.cwd(), env.STORAGE_DIR);
  }
  return env.STORAGE_DIR;
}

export class LocalStorageAdapter implements StorageAdapter {
  readonly kind = 'local';
  private readonly root = storageRoot();

  localPath(key: string): string {
    return join(this.root, key);
  }

  async save(input: {
    buffer: Buffer;
    mimeType: string;
    key: string;
    folder: Folder;
  }): Promise<StoredFile> {
    const folderPath = join(this.root, input.folder);
    await mkdir(folderPath, { recursive: true });
    const relative = `${input.folder}/${input.key}`;
    const absolute = join(this.root, relative);
    if (!absolute.startsWith(this.root)) {
      throw new Error('Invalid storage key');
    }
    await writeFile(absolute, input.buffer);
    return {
      key: relative,
      url: `/media/${relative}`,
      mimeType: input.mimeType,
      sizeBytes: input.buffer.length,
    };
  }

  async delete(key: string): Promise<void> {
    const absolute = join(this.root, key);
    if (!absolute.startsWith(this.root)) return;
    try {
      await unlink(absolute);
    } catch {
      // Already gone — treat as success.
    }
  }
}

export default function createLocalStorageAdapter(): StorageAdapter {
  return new LocalStorageAdapter();
}
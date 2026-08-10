import { randomUUID } from 'crypto';
import { env } from '../config/env';
import { StorageAdapter } from './adapter';
import createLocalStorageAdapter from './LocalStorageAdapter';

let adapter: StorageAdapter | null = null;

export function getStorageAdapter(): StorageAdapter {
  if (adapter) return adapter;
  if (env.STORAGE_ADAPTER === 'cloudinary') {
    // Cloudinary adapter is a production-deferred integration. Until then the
    // local adapter remains the only implementation (see README).
    throw new Error('STORAGE_ADAPTER=cloudinary is not yet implemented; use local');
  }
  adapter = createLocalStorageAdapter();
  return adapter;
}

export function generateStorageKey(extension: string): string {
  return `${randomUUID()}.${extension}`;
}
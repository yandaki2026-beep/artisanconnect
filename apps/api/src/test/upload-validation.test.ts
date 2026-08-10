import { describe, it, expect } from 'vitest';
import {
  assertImageMagic,
  extensionFor,
  normalizeUpload,
  validateDocumentUpload,
  validateFileSize,
  validateImageUpload,
  ALLOWED_IMAGE_TYPES,
} from '../storage/uploadValidation';
import { AppError } from '../errors';

function expectAppError(fn: () => void, code: string): void {
  try {
    fn();
    expect.unreachable('Expected AppError to be thrown');
  } catch (err) {
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).code).toBe(code);
  }
}

function asMulterFile(buffer: Buffer, mimetype: string, size?: number) {
  return {
    buffer,
    mimetype,
    size: size ?? buffer.length,
    originalname: 'x',
    fieldname: 'file',
    encoding: '7bit',
  } as Express.Multer.File;
}

describe('validateImageUpload / validateDocumentUpload (RULE-FILE-001)', () => {
  it('accepts JPEG, PNG and WebP', () => {
    for (const type of Object.keys(ALLOWED_IMAGE_TYPES)) {
      expect(() => validateImageUpload({ mimetype: type, size: 100 })).not.toThrow();
      expect(() => validateDocumentUpload({ mimetype: type, size: 100 })).not.toThrow();
    }
  });

  it('rejects disallowed mimetypes', () => {
    expectAppError(() => validateImageUpload({ mimetype: 'text/html', size: 100 }), 'VALIDATION_ERROR');
    expectAppError(() => validateDocumentUpload({ mimetype: 'application/pdf', size: 100 }), 'VALIDATION_ERROR');
    expectAppError(() => validateImageUpload({ mimetype: 'image/gif', size: 100 }), 'VALIDATION_ERROR');
  });
});

describe('validateFileSize', () => {
  it('rejects files over the max', () => {
    expectAppError(() => validateFileSize(101, 100), 'VALIDATION_ERROR');
  });

  it('accepts files at or under the max', () => {
    expect(() => validateFileSize(100, 100)).not.toThrow();
    expect(() => validateFileSize(50, 100)).not.toThrow();
  });
});

describe('assertImageMagic (SEC-FILE-002 magic-byte sniffing)', () => {
  it('rejects a zip/office polyglot disguised as an image', () => {
    const bytes = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from('fake zip')]);
    expectAppError(() => assertImageMagic(bytes), 'INVALID_FILE');
  });

  it('rejects PDF signatures', () => {
    expectAppError(() => assertImageMagic(Buffer.from('%PDF-1.7 fake')), 'INVALID_FILE');
  });

  it('rejects HTML/script markup', () => {
    expectAppError(() => assertImageMagic(Buffer.from('<!DOCTYPE html>')), 'INVALID_FILE');
    expectAppError(() => assertImageMagic(Buffer.from('<script>alert(1)</script>')), 'INVALID_FILE');
  });

  it('rejects GIF and PE executables', () => {
    expectAppError(() => assertImageMagic(Buffer.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61])), 'INVALID_FILE');
    expectAppError(() => assertImageMagic(Buffer.from([0x4d, 0x5a, 0x90, 0x00])), 'INVALID_FILE');
  });

  it('rejects files too short to analyse', () => {
    expectAppError(() => assertImageMagic(Buffer.from([0x01])), 'INVALID_FILE');
  });

  it('accepts genuine PNG bytes', () => {
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    );
    expect(() => assertImageMagic(png)).not.toThrow();
  });
});

describe('extensionFor', () => {
  it('maps mime types to their first extension', () => {
    expect(extensionFor('image/jpeg')).toBe('jpg');
    expect(extensionFor('image/png')).toBe('png');
    expect(extensionFor('image/webp')).toBe('webp');
  });

  it('defaults to bin for unknown mime types', () => {
    expect(extensionFor('application/octet-stream')).toBe('bin');
  });
});

describe('normalizeUpload', () => {
  it('rejects empty buffers', () => {
    const file = asMulterFile(Buffer.alloc(0), 'image/png');
    expectAppError(() => normalizeUpload(file, 'image', 1024), 'VALIDATION_ERROR');
  });

  it('rejects an oversized upload', () => {
    const file = asMulterFile(Buffer.alloc(2048, 1), 'image/png');
    expectAppError(() => normalizeUpload(file, 'image', 1024), 'VALIDATION_ERROR');
  });

  it('returns a validated upload shape for a genuine file', () => {
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    );
    const file = asMulterFile(png, 'image/png');
    const result = normalizeUpload(file, 'image', 5 * 1024 * 1024);
    expect(result.mimeType).toBe('image/png');
    expect(result.extension).toBe('png');
    expect(result.sizeBytes).toBe(png.length);
  });
});
import { AppError } from '../errors';

// Accepted image types only (RULE-FILE-001).
export const ALLOWED_IMAGE_TYPES: Record<string, string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
};

// Verification documents accept the same image types (documents are stored as
// images/scans in this release). Kept separate so stricter rules can be added.
export const ALLOWED_DOCUMENT_TYPES = ALLOWED_IMAGE_TYPES;

export interface ValidatedUpload {
  buffer: Buffer;
  mimeType: string;
  extension: string;
  sizeBytes: number;
}

export function validateImageUpload(file: {
  mimetype: string;
  size: number;
}): void {
  if (!(file.mimetype in ALLOWED_IMAGE_TYPES)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Only JPEG, PNG or WebP images are allowed');
  }
}

export function validateDocumentUpload(file: {
  mimetype: string;
  size: number;
  maxBytes?: number;
}): void {
  if (!(file.mimetype in ALLOWED_DOCUMENT_TYPES)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Only JPEG, PNG or WebP document scans are allowed');
  }
}

export function validateFileSize(sizeBytes: number, maxBytes: number): void {
  if (sizeBytes > maxBytes) {
    throw new AppError(413, 'VALIDATION_ERROR', 'File exceeds the maximum allowed size');
  }
}

// Known non-image signatures that are denied even if the declared MIME type is
// spoofed, blocking obvious polyglots such as HTML/SVG, PDFs, MS-PE executables
// and ZIP-based office documents (SEC-FILE-002).
const DENIED_MAGIC: Array<{ name: string; bytes: number[] }> = [
  { name: 'html/xml', bytes: [0x3c, 0x21] }, // <!
  { name: 'svg-script', bytes: [0x3c, 0x73] }, // <s
  { name: 'markup', bytes: [0x3c, 0x2f] }, // </
  { name: 'pdf', bytes: [0x25, 0x50, 0x44, 0x46] }, // %PDF
  { name: 'gif', bytes: [0x47, 0x49, 0x46, 0x38] }, // GIF8
  { name: 'pe-executable', bytes: [0x4d, 0x5a] }, // MZ
  { name: 'zip/office', bytes: [0x50, 0x4b, 0x03, 0x04] }, // PK\x03\x04
  { name: 'javascript-hex', bytes: [0x2f, 0x2a] }, // /* (script-style content)
];

function startsWith(buffer: Buffer, bytes: number[]): boolean {
  for (let i = 0; i < bytes.length; i++) {
    if (buffer[i] !== bytes[i]) return false;
  }
  return true;
}

export function assertImageMagic(buffer: Buffer): void {
  if (buffer.length < 2) {
    throw new AppError(400, 'INVALID_FILE', 'File is too short to be an image');
  }
  for (const sig of DENIED_MAGIC) {
    if (buffer.length >= sig.bytes.length && startsWith(buffer, sig.bytes)) {
      throw new AppError(
        400,
        'INVALID_FILE',
        `File content matches a disallowed format (${sig.name}); only image uploads are accepted`
      );
    }
  }
}

export function extensionFor(mimeType: string): string {
  return ALLOWED_IMAGE_TYPES[mimeType]?.[0] ?? 'bin';
}

export function normalizeUpload(
  file: Express.Multer.File,
  kind: 'image' | 'document',
  maxBytes: number
): ValidatedUpload {
  if (!file.buffer || file.buffer.length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Empty upload rejected');
  }
  if (kind === 'image') validateImageUpload(file);
  else validateDocumentUpload(file);
  validateFileSize(file.size, maxBytes);
  assertImageMagic(file.buffer);
  return {
    buffer: file.buffer,
    mimeType: file.mimetype,
    extension: extensionFor(file.mimetype),
    sizeBytes: file.size,
  };
}
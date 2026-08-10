import { Router, Response } from 'express';
import { createReadStream } from 'fs';
import { AppError } from '../errors';
import { getStorageAdapter } from '../storage';
import { ALLOWED_IMAGE_TYPES } from '../storage/uploadValidation';
import { authenticate, AuthRequest } from '../middleware/authenticate';
import { requireRoles } from '../middleware/authorize';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

function streamFile(res: Response, key: string): void {
  const path = getStorageAdapter().localPath?.(key);
  if (!path) {
    if (!res.headersSent) res.status(404).end();
    return;
  }
  createReadStream(path)
    .pipe(res)
    .on('error', () => {
      if (!res.headersSent) res.status(404).end();
    });
}

function safeExt(filename: string): string {
  const match = filename.match(/\.([a-z0-9]{2,5})$/i);
  return match ? match[1]!.toLowerCase() : '';
}

function mimeFor(extension: string): string | null {
  for (const [mime, exts] of Object.entries(ALLOWED_IMAGE_TYPES)) {
    if (exts.includes(extension)) return mime;
  }
  return null;
}

async function resolveVerificationDocument(documentId: string) {
  return prisma.verificationDocument.findUnique({
    where: { id: documentId },
    select: { documentUrl: true, request: { select: { artisanId: true } } },
  });
}

function verificationKey(url: string): string {
  const key = url.replace(/^\/media\//, '');
  if (!key.startsWith('verification/')) throw new AppError(404, 'NOT_FOUND', 'Document not found');
  return key;
}

/**
 * Public media for avatars and portfolio images. Only image types validated on
 * upload are served; anything else returns 404. Files live in a storage root
 * that is NOT the public web root, and the key is constrained to the known
 * folders so path traversal is impossible.
 */
router.get('/media/:folder/:filename', (req, res) => {
  const { folder, filename } = req.params as { folder: string; filename: string };
  if (folder !== 'avatar' && folder !== 'portfolio') {
    throw new AppError(404, 'NOT_FOUND', 'Not found');
  }
  const mime = mimeFor(safeExt(filename));
  if (!mime) {
    throw new AppError(404, 'NOT_FOUND', 'Not found');
  }
  const key = `${folder}/${filename}`;
  res.type(mime);
  streamFile(res, key);
});

/**
 * Verification documents are private: only the owning artisan or an admin may
 * stream them (FR-FILE-005). Verification media is NOT served publicly.
 */
router.get(
  '/artisan/verification-documents/:documentId',
  authenticate,
  requireRoles('ARTISAN'),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const { documentId } = req.params as { documentId: string };

    const doc = await resolveVerificationDocument(documentId);
    if (!doc) throw new AppError(404, 'NOT_FOUND', 'Document not found');

    const artisan = await prisma.artisanProfile.findUnique({ where: { userId: auth.user.id } });
    if (!artisan || artisan.id !== doc.request.artisanId) {
      throw new AppError(403, 'FORBIDDEN', 'You may only access your own verification documents');
    }

    streamFile(res, verificationKey(doc.documentUrl));
  })
);

router.get(
  '/admin/verification-documents/:documentId',
  authenticate,
  requireRoles('ADMIN'),
  asyncHandler(async (req, res) => {
    const { documentId } = req.params as { documentId: string };
    const doc = await resolveVerificationDocument(documentId);
    if (!doc) throw new AppError(404, 'NOT_FOUND', 'Document not found');
    streamFile(res, verificationKey(doc.documentUrl));
  })
);

export default router;
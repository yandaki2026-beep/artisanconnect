import { Router } from 'express';
import { z } from 'zod';
import { AvailabilityStatus, DocumentType, PreferredContact } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/authenticate';
import { requireRoles } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../errors';
import {
  avatarUpload,
  portfolioImageUpload,
  verificationUpload,
} from '../middleware/upload';
import {
  addPortfolioItem,
  deletePortfolioItem,
  getArtisanProfileByUserId,
  getMyVerification,
  listCategories,
  listLocations,
  setAvailability,
  submitVerification,
  updateArtisanProfile,
  uploadAvatar,
} from '../services/artisan.service';

const router = Router();

router.use(authenticate, requireRoles('ARTISAN'));

const profileUpdateSchema = z.object({
  firstName: z.string().trim().min(1).max(100).optional(),
  lastName: z.string().trim().min(1).max(100).optional(),
  businessName: z.string().trim().min(1).max(120).optional(),
  bio: z.string().trim().max(1000).optional(),
  phone: z.string().trim().min(6).max(20).optional(),
  yearsOfExperience: z.number().int().min(0).max(80).optional(),
  hourlyRate: z.number().int().min(0).optional(),
  minimumCharge: z.number().int().min(0).optional(),
  maxChargeRate: z.number().int().min(0).optional(),
  availability: z.nativeEnum(AvailabilityStatus).optional(),
  preferredContact: z.nativeEnum(PreferredContact).optional(),
  stateId: z.string().uuid().optional(),
  categoryIds: z.array(z.string().uuid()).max(20).optional(),
  skillIds: z.array(z.string().uuid()).max(50).optional(),
  cityIds: z.array(z.string().uuid()).max(50).optional(),
});

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const profile = await getArtisanProfileByUserId(auth.user.id);
    res.status(200).json({ data: { profile } });
  })
);

router.patch(
  '/profile',
  validate(profileUpdateSchema),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const profile = await updateArtisanProfile(auth.user.id, req.body, { ip: req.ip });
    res.status(200).json({ data: { profile } });
  })
);

router.post(
  '/avatar',
  avatarUpload,
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    if (!req.file) throw new AppError(400, 'VALIDATION_ERROR', 'avatar field is required');
    const profile = await uploadAvatar(auth.user.id, req.file, { ip: req.ip });
    res.status(200).json({ data: { avatarUrl: profile.avatarUrl } });
  })
);

router.get(
  '/portfolio',
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const profile = await getArtisanProfileByUserId(auth.user.id);
    res.status(200).json({ data: { portfolio: profile.portfolio } });
  })
);

const portfolioItemSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
});

router.post(
  '/portfolio',
  portfolioImageUpload,
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const parsed = portfolioItemSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid portfolio item payload');
    if (!req.file) throw new AppError(400, 'VALIDATION_ERROR', 'image field is required');
    const item = await addPortfolioItem(auth.user.id, parsed.data, req.file, { ip: req.ip });
    res.status(201).json({ data: { item } });
  })
);

router.delete(
  '/portfolio/:id',
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    await deletePortfolioItem(auth.user.id, req.params.id, { ip: req.ip });
    res.status(204).send();
  })
);

const availabilitySchema = z.object({
  availability: z.nativeEnum(AvailabilityStatus),
});

router.patch(
  '/availability',
  validate(availabilitySchema),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const profile = await setAvailability(auth.user.id, req.body.availability, { ip: req.ip });
    res.status(200).json({ data: { availability: profile.availability } });
  })
);

router.post(
  '/verification/submit',
  verificationUpload,
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const files = req.files as Express.Multer.File[] | undefined;
    if (!files || files.length === 0) {
      throw new AppError(400, 'VALIDATION_ERROR', 'documents field with at least one file is required');
    }
    // Multer stores non-file fields as strings on req.body. Each uploaded file
    // maps positionally to a `type` value supplied in the same order.
    const typesRaw = req.body?.types;
    const declaredTypes: string[] = Array.isArray(typesRaw) ? typesRaw : typesRaw ? [typesRaw] : [];

    if (declaredTypes.length !== files.length) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Each document must declare a type');
    }
    const documents = files.map((file, i) => {
      const type = declaredTypes[i] as DocumentType;
      if (!Object.values(DocumentType).includes(type)) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Invalid document type');
      }
      return { type, file };
    });
    const request = await submitVerification(auth.user.id, documents, { ip: req.ip });
    res.status(201).json({ data: { request } });
  })
);

router.get(
  '/verification',
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const result = await getMyVerification(auth.user.id);
    res.status(200).json({ data: result });
  })
);

// Taxonomy used by onboarding (categories + their skills, states + cities).
router.get(
  '/meta/categories',
  asyncHandler(async (_req, res) => {
    const categories = await listCategories();
    res.status(200).json({ data: { categories } });
  })
);

router.get(
  '/meta/locations',
  asyncHandler(async (_req, res) => {
    const states = await listLocations();
    res.status(200).json({ data: { states } });
  })
);

export default router;
import { AvailabilityStatus, DocumentType, PreferredContact, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../errors';
import { logAudit } from './audit.service';
import { getStorageAdapter, generateStorageKey } from '../storage';
import { normalizeUpload } from '../storage/uploadValidation';
import { env } from '../config/env';

type UploadFile = { buffer: Buffer; mimetype: string; size: number };

export async function getArtisanProfileByUserId(userId: string) {
  const profile = await prisma.artisanProfile.findUnique({
    where: { userId },
    include: {
      user: { select: { id: true, email: true, phone: true, isEmailVerified: true, isActive: true, createdAt: true } },
      categories: { include: { category: true }, orderBy: { createdAt: 'asc' } },
      skills: { include: { skill: { include: { category: true } } }, orderBy: { createdAt: 'asc' } },
      serviceAreas: { include: { city: { include: { state: true } } }, orderBy: { createdAt: 'asc' } },
      portfolio: { orderBy: { createdAt: 'desc' } },
      verifications: { include: { documents: true }, orderBy: { createdAt: 'desc' }, take: 1 },
    },
  });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Artisan profile not found');
  return profile;
}

export interface UpdateProfileInput {
  businessName?: string;
  bio?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  yearsOfExperience?: number;
  hourlyRate?: number;
  minimumCharge?: number;
  maxChargeRate?: number;
  availability?: AvailabilityStatus;
  preferredContact?: PreferredContact;
  stateId?: string;
  categoryIds?: string[];
  skillIds?: string[];
  cityIds?: string[];
}

export async function updateArtisanProfile(userId: string, input: UpdateProfileInput, meta: { ip?: string }) {
  const profile = await prisma.artisanProfile.findUnique({ where: { userId } });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Artisan profile not found');

  const { categoryIds, skillIds, cityIds, ...fields } = input;

  if (fields.stateId) {
    const state = await prisma.state.findUnique({ where: { id: fields.stateId } });
    if (!state) throw new AppError(400, 'VALIDATION_ERROR', 'Unknown state');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const data: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) data[key] = value;
    }

    const saved = await tx.artisanProfile.update({
      where: { userId },
      data,
    });

    if (categoryIds) {
      if (categoryIds.length === 0) {
        await tx.artisanCategory.deleteMany({ where: { artisanId: saved.id } });
      } else {
        const count = await tx.category.count({ where: { id: { in: categoryIds } } });
        if (count !== categoryIds.length) {
          throw new AppError(400, 'VALIDATION_ERROR', 'One or more categories do not exist');
        }
        await tx.artisanCategory.deleteMany({ where: { artisanId: saved.id } });
        await tx.artisanCategory.createMany({
          data: categoryIds.map((categoryId) => ({ artisanId: saved.id, categoryId })),
        });
      }
    }

    if (skillIds) {
      if (skillIds.length === 0) {
        await tx.artisanSkill.deleteMany({ where: { artisanId: saved.id } });
      } else {
        const count = await tx.skill.count({ where: { id: { in: skillIds } } });
        if (count !== skillIds.length) {
          throw new AppError(400, 'VALIDATION_ERROR', 'One or more skills do not exist');
        }
        await tx.artisanSkill.deleteMany({ where: { artisanId: saved.id } });
        await tx.artisanSkill.createMany({
          data: skillIds.map((skillId) => ({ artisanId: saved.id, skillId })),
        });
      }
    }

    if (cityIds) {
      if (cityIds.length === 0) {
        await tx.artisanServiceArea.deleteMany({ where: { artisanId: saved.id } });
      } else {
        const count = await tx.city.count({ where: { id: { in: cityIds } } });
        if (count !== cityIds.length) {
          throw new AppError(400, 'VALIDATION_ERROR', 'One or more service areas do not exist');
        }
        await tx.artisanServiceArea.deleteMany({ where: { artisanId: saved.id } });
        await tx.artisanServiceArea.createMany({
          data: cityIds.map((cityId) => ({ artisanId: saved.id, cityId })),
        });
      }
    }

    // Recompute onboarding completion from the current persisted state.
    await refreshOnboardingCompleted(tx, saved.id);
    return tx.artisanProfile.findUniqueOrThrow({
      where: { userId },
      include: {
        categories: { include: { category: true }, orderBy: { createdAt: 'asc' } },
        skills: { include: { skill: { include: { category: true } } }, orderBy: { createdAt: 'asc' } },
        serviceAreas: { include: { city: { include: { state: true } } }, orderBy: { createdAt: 'asc' } },
      },
    });
  });

  await logAudit({ action: 'ARTISAN.PROFILE.UPDATE', userId, ip: meta.ip });
  return updated;
}

/**
 * Business rule (RULE-ART-003): a profile is "ready to book" only once the
 * onboarding essentials are present — business identity, at least one
 * category, at least one skill, pricing and a service area.
 */
export async function refreshOnboardingCompleted(
  tx: Prisma.TransactionClient,
  artisanId: string
): Promise<boolean> {
  const profile = await tx.artisanProfile.findUnique({
    where: { id: artisanId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      hourlyRate: true,
      minimumCharge: true,
      businessName: true,
      _count: { select: { categories: true, skills: true, serviceAreas: true } },
    },
  });
  if (!profile) return false;
  const complete =
    Boolean(profile.firstName && profile.lastName && profile.businessName) &&
    profile.hourlyRate != null &&
    profile.minimumCharge != null &&
    profile._count.categories > 0 &&
    profile._count.skills > 0 &&
    profile._count.serviceAreas > 0;
  await tx.artisanProfile.update({
    where: { id: artisanId },
    data: { onboardingCompleted: complete },
  });
  return complete;
}

export async function uploadAvatar(userId: string, file: UploadFile, meta: { ip?: string }) {
  const profile = await prisma.artisanProfile.findUnique({ where: { userId } });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Artisan profile not found');

  const upload = normalizeUpload(file as Express.Multer.File, 'image', env.MAX_UPLOAD_BYTES);
  const stored = await getStorageAdapter().save({
    buffer: upload.buffer,
    mimeType: upload.mimeType,
    key: generateStorageKey(upload.extension),
    folder: 'avatar',
  });

  if (profile.avatarUrl) {
    const oldKey = profile.avatarUrl.replace(/^\/media\//, '');
    await getStorageAdapter().delete(oldKey).catch(() => undefined);
  }

  const saved = await prisma.artisanProfile.update({
    where: { userId },
    data: { avatarUrl: stored.url },
  });
  await logAudit({ action: 'ARTISAN.AVATAR.UPLOAD', userId, ip: meta.ip });
  return saved;
}

export async function addPortfolioItem(
  userId: string,
  input: { title: string; description?: string },
  file: UploadFile,
  meta: { ip?: string }
) {
  const profile = await prisma.artisanProfile.findUnique({ where: { userId } });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Artisan profile not found');

  // Portfolio is capped at 20 items (FR-ART-007).
  const itemCount = await prisma.portfolioItem.count({ where: { artisanId: profile.id } });
  if (itemCount >= 20) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Portfolio is limited to 20 items');
  }

  const upload = normalizeUpload(file as Express.Multer.File, 'image', env.MAX_UPLOAD_BYTES);
  const stored = await getStorageAdapter().save({
    buffer: upload.buffer,
    mimeType: upload.mimeType,
    key: generateStorageKey(upload.extension),
    folder: 'portfolio',
  });

  const item = await prisma.portfolioItem.create({
    data: {
      artisanId: profile.id,
      title: input.title,
      description: input.description ?? null,
      imageUrl: stored.url,
    },
  });
  await logAudit({ action: 'ARTISAN.PORTFOLIO.CREATE', userId, ip: meta.ip, details: { portfolioItemId: item.id } });
  return item;
}

export async function deletePortfolioItem(userId: string, itemId: string, meta: { ip?: string }) {
  const profile = await prisma.artisanProfile.findUnique({ where: { userId } });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Artisan profile not found');

  const item = await prisma.portfolioItem.findUnique({ where: { id: itemId } });
  if (!item || item.artisanId !== profile.id) {
    throw new AppError(404, 'NOT_FOUND', 'Portfolio item not found');
  }
  await prisma.portfolioItem.delete({ where: { id: itemId } });
  if (item.imageUrl) {
    const oldKey = item.imageUrl.replace(/^\/media\//, '');
    await getStorageAdapter().delete(oldKey).catch(() => undefined);
  }
  await logAudit({ action: 'ARTISAN.PORTFOLIO.DELETE', userId, ip: meta.ip, details: { portfolioItemId: itemId } });
}

export async function setAvailability(
  userId: string,
  availability: AvailabilityStatus,
  meta: { ip?: string }
) {
  const profile = await prisma.artisanProfile.findUnique({ where: { userId } });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Artisan profile not found');
  const saved = await prisma.artisanProfile.update({ where: { userId }, data: { availability } });
  await logAudit({ action: 'ARTISAN.AVAILABILITY.UPDATE', userId, ip: meta.ip, details: { availability } });
  return saved;
}

export async function submitVerification(
  userId: string,
  documents: Array<{ type: DocumentType; file: UploadFile }>,
  meta: { ip?: string }
) {
  const profile = await prisma.artisanProfile.findUnique({ where: { userId } });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Artisan profile not found');

  if (!documents.length) {
    throw new AppError(400, 'VALIDATION_ERROR', 'At least one document is required');
  }

  // One pending request at a time (RULE-ART-004).
  const activeRequest = await prisma.verificationRequest.findFirst({
    where: { artisanId: profile.id, status: 'PENDING' },
  });
  if (activeRequest) {
    throw new AppError(409, 'CONFLICT', 'You already have a pending verification request');
  }

  const storedDocs = await Promise.all(
    documents.map(async ({ type, file }) => {
      const upload = normalizeUpload(file as Express.Multer.File, 'document', env.MAX_UPLOAD_BYTES);
      const stored = await getStorageAdapter().save({
        buffer: upload.buffer,
        mimeType: upload.mimeType,
        key: generateStorageKey(upload.extension),
        folder: 'verification',
      });
      return { type, url: stored.url };
    })
  );

  const request = await prisma.$transaction(async (tx) => {
    const created = await tx.verificationRequest.create({
      data: {
        artisanId: profile.id,
        status: 'PENDING',
        documents: {
          create: storedDocs.map((d) => ({ type: d.type, documentUrl: d.url })),
        },
      },
      include: { documents: true },
    });
    return created;
  });

  await logAudit({ action: 'ARTISAN.VERIFICATION.SUBMIT', userId, ip: meta.ip, details: { requestId: request.id } });
  return request;
}

export async function getMyVerification(userId: string) {
  const profile = await prisma.artisanProfile.findUnique({ where: { userId } });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Artisan profile not found');
  const latest = await prisma.verificationRequest.findFirst({
    where: { artisanId: profile.id },
    include: { documents: true },
    orderBy: { createdAt: 'desc' },
  });
  return { latest, profile: { isVerified: profile.isVerified } };
}

export async function listCategories() {
  return prisma.category.findMany({ include: { skills: { orderBy: { name: 'asc' } } }, orderBy: { name: 'asc' } });
}

export async function listLocations() {
  return prisma.state.findMany({ include: { cities: { orderBy: { name: 'asc' } } }, orderBy: { name: 'asc' } });
}
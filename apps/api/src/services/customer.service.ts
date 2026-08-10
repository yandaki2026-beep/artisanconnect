import { prisma } from '../lib/prisma';
import { AppError } from '../errors';
import { logAudit } from './audit.service';

const PROFILE_INCLUDE = {
  user: {
    select: {
      id: true,
      email: true,
      phone: true,
      isEmailVerified: true,
      isActive: true,
      createdAt: true,
    },
  },
} as const;

export async function getCustomerProfile(userId: string) {
  const profile = await prisma.customerProfile.findUnique({
    where: { userId },
    include: PROFILE_INCLUDE,
  });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Customer profile not found');
  return profile;
}

export async function updateCustomerProfile(
  userId: string,
  input: { firstName?: string; lastName?: string; phone?: string },
  meta: { ip?: string }
) {
  const profile = await prisma.customerProfile.findUnique({ where: { userId } });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Customer profile not found');

  const updated = await prisma.$transaction(async (tx) => {
    if (input.firstName !== undefined || input.lastName !== undefined) {
      await tx.customerProfile.update({
        where: { userId },
        data: {
          firstName: input.firstName ?? profile.firstName,
          lastName: input.lastName ?? profile.lastName,
        },
      });
    }
    if (input.phone !== undefined) {
      await tx.user.update({ where: { id: userId }, data: { phone: input.phone || null } });
    }
    return tx.customerProfile.findUniqueOrThrow({
      where: { userId },
      include: PROFILE_INCLUDE,
    });
  });

  await logAudit({ action: 'CUSTOMER.PROFILE.UPDATE', userId, ip: meta.ip });
  return updated;
}
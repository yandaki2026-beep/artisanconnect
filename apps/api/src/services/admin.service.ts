import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../errors';
import { upsertSetting, listKnownSettings } from './settings.service';

export interface UserListQuery {
  role?: UserRole;
  status?: 'ACTIVE' | 'SUSPENDED';
  search?: string;
  page?: number;
  pageSize?: number;
}

export async function listUsers(query: UserListQuery) {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, query.pageSize ?? 10));

  const where = {
    role: query.role,
    isActive: query.status ? query.status === 'ACTIVE' : undefined,
    OR: query.search
      ? [
          { email: { contains: query.search, mode: 'insensitive' as const } },
          { customerProfile: { firstName: { contains: query.search, mode: 'insensitive' as const } } },
          { customerProfile: { lastName: { contains: query.search, mode: 'insensitive' as const } } },
          { artisanProfile: { firstName: { contains: query.search, mode: 'insensitive' as const } } },
          { artisanProfile: { lastName: { contains: query.search, mode: 'insensitive' as const } } },
          { artisanProfile: { businessName: { contains: query.search, mode: 'insensitive' as const } } },
        ]
      : undefined,
  };

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        isEmailVerified: true,
        createdAt: true,
        customerProfile: { select: { id: true, firstName: true, lastName: true } },
        artisanProfile: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            businessName: true,
            isVerified: true,
          },
        },
      },
    }),
  ]);

  return { users, total, page, pageSize };
}

export async function getUserDetail(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      isEmailVerified: true,
      createdAt: true,
      updatedAt: true,
      customerProfile: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          avatarUrl: true,
          _count: { select: { bookings: true, reviews: true } },
        },
      },
      artisanProfile: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          businessName: true,
          bio: true,
          avatarUrl: true,
          hourlyRate: true,
          isVerified: true,
          averageRating: true,
          totalReviews: true,
          yearsOfExperience: true,
          onboardingCompleted: true,
          availability: true,
          _count: { select: { bookings: true, verifications: true, portfolio: true } },
        },
      },
    },
  });
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  return user;
}

export async function setUserActive(
  userId: string,
  isActive: boolean,
  adminUserId: string
): Promise<{
  id: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}> {
  if (adminUserId === userId) {
    throw new AppError(
      409,
      'CANNOT_SUSPEND_SELF',
      isActive ? 'You cannot reactivate yourself through this action' : 'You cannot suspend your own account'
    );
  }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  if (user.role === UserRole.ADMIN) {
    throw new AppError(409, 'CANNOT_SUSPEND_ADMIN', 'Administrator accounts cannot be suspended');
  }
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { isActive },
    select: { id: true, email: true, role: true, isActive: true },
  });
  if (!isActive) {
    await prisma.userSession.deleteMany({ where: { userId } });
  }
  return updated;
}

export async function listAuditLogs(filter: {
  action?: string;
  userId?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, filter.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filter.pageSize ?? 10));
  const where: Record<string, unknown> = {
    action: filter.action ? { contains: filter.action, mode: 'insensitive' } : undefined,
    userId: filter.userId ?? undefined,
    createdAt: {
      gte: filter.from ? new Date(filter.from) : undefined,
      lte: filter.to ? new Date(filter.to) : undefined,
    },
  };
  const [total, logs] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        action: true,
        details: true,
        ipAddress: true,
        createdAt: true,
        user: { select: { id: true, email: true } },
      },
    }),
  ]);
  return { logs, total, page, pageSize };
}

export async function listCategories(includeInactive = false) {
  return prisma.category.findMany({
    where: includeInactive ? {} : { isActive: true },
    select: {
      id: true,
      name: true,
      description: true,
      iconUrl: true,
      isActive: true,
      skills: {
        where: includeInactive ? {} : { isActive: true },
        select: { id: true, name: true, isActive: true },
        orderBy: { name: 'asc' },
      },
    },
    orderBy: { name: 'asc' },
  });
}

export async function createCategory(input: { name: string; description?: string; iconUrl?: string }) {
  const existing = await prisma.category.findUnique({ where: { name: input.name } });
  if (existing) throw new AppError(409, 'NAME_IN_USE', 'A category with this name already exists');
  return prisma.category.create({
    data: { name: input.name, description: input.description ?? null, iconUrl: input.iconUrl ?? null },
  });
}

export async function updateCategory(
  id: string,
  input: { name?: string; description?: string; iconUrl?: string | null; isActive?: boolean }
) {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) throw new AppError(404, 'NOT_FOUND', 'Category not found');
  if (input.name && input.name !== category.name) {
    const existing = await prisma.category.findUnique({ where: { name: input.name } });
    if (existing) throw new AppError(409, 'NAME_IN_USE', 'A category with this name already exists');
  }
  return prisma.category.update({
    where: { id },
    data: {
      name: input.name,
      description: input.description !== undefined ? input.description : undefined,
      iconUrl: input.iconUrl !== undefined ? input.iconUrl : undefined,
      isActive: input.isActive,
    },
  });
}

export async function createSkill(input: { categoryId: string; name: string }) {
  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  if (!category) throw new AppError(404, 'NOT_FOUND', 'Category not found');
  const existing = await prisma.skill.findUnique({
    where: { name_categoryId: { name: input.name, categoryId: input.categoryId } },
  });
  if (existing) throw new AppError(409, 'NAME_IN_USE', 'This skill already exists in the category');
  return prisma.skill.create({ data: { categoryId: input.categoryId, name: input.name } });
}

export async function updateSkill(
  id: string,
  input: { name?: string; isActive?: boolean }
) {
  const skill = await prisma.skill.findUnique({ where: { id } });
  if (!skill) throw new AppError(404, 'NOT_FOUND', 'Skill not found');
  if (input.name && input.name !== skill.name) {
    const existing = await prisma.skill.findUnique({
      where: { name_categoryId: { name: input.name, categoryId: skill.categoryId } },
    });
    if (existing) throw new AppError(409, 'NAME_IN_USE', 'This skill already exists in the category');
  }
  return prisma.skill.update({
    where: { id },
    data: { name: input.name, isActive: input.isActive },
  });
}

export async function getStats() {
  const [users, customers, artisans, admins, bookings, reviews, pendingVerifications] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.user.count({ where: { role: 'ARTISAN' } }),
      prisma.user.count({ where: { role: 'ADMIN' } }),
      prisma.booking.count(),
      prisma.review.count(),
      prisma.verificationRequest.count({ where: { status: 'PENDING' } }),
    ]);
  return { users, customers: customers, artisans: artisans, admins: admins, bookings, reviews: reviews, pendingVerifications };
}

export async function listSettings() {
  const rows = await prisma.applicationSetting.findMany({ orderBy: { key: 'asc' } });
  const known = listKnownSettings();
  const merged = known.map((k) => ({
    key: k.key,
    description: k.description,
    value: rows.find((r) => r.key === k.key)?.value ?? '',
  }));
  return merged;
}

export async function updateSetting(key: string, value: string, description?: string) {
  const known = listKnownSettings();
  if (!known.some((k) => k.key === key)) {
    throw new AppError(404, 'SETTING_NOT_FOUND', 'Unknown application setting');
  }
  await upsertSetting(key, value, description);
  return { key, value };
}
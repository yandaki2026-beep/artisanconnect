import { BookingStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../errors';
import { recentNotifications, unreadNotificationCount } from './notification.service';

// ============================================================================
// Dashboard summaries (Prompt 5)
//
// Every query is scoped to the caller's own profile. Cross-account data is
// never aggregated: the customer summary only ever reads rows where
// customerId matches the caller's CustomerProfile, and the artisan summary
// only rows where artisanId matches the caller's ArtisanProfile.
// ============================================================================

export async function getCustomerDashboard(userId: string) {
  const profile = await prisma.customerProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      avatarUrl: true,
      user: { select: { email: true, phone: true, isEmailVerified: true } },
    },
  });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Customer profile not found');

  const [grouped, reviewReminders, recentBookings, notifications, unreadCount] =
    await Promise.all([
      prisma.booking.groupBy({
        by: ['status'],
        where: { customerId: profile.id },
        _count: { _all: true },
      }),
      prisma.booking.count({
        where: { customerId: profile.id, status: BookingStatus.COMPLETED, review: null },
      }),
      prisma.booking.findMany({
        where: { customerId: profile.id },
        select: {
          id: true,
          reference: true,
          status: true,
          description: true,
          scheduledStart: true,
          scheduledEnd: true,
          estimatedCost: true,
          finalCost: true,
          createdAt: true,
          artisan: {
            select: {
              id: true,
              businessName: true,
              firstName: true,
              lastName: true,
              avatarUrl: true,
            },
          },
          address: {
            include: { city: { select: { name: true, state: { select: { name: true } } } } },
          },
          review: { select: { id: true, rating: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      recentNotifications(userId, 5),
      unreadNotificationCount(userId),
    ]);

  const statusCounts = Object.fromEntries(
    grouped.map((row) => [row.status, row._count._all])
  ) as Record<BookingStatus, number>;

  const now = new Date();
  const upcoming = recentBookings.filter(
    (b) =>
      (b.status === BookingStatus.PENDING ||
        b.status === BookingStatus.ACCEPTED ||
        b.status === BookingStatus.IN_PROGRESS) &&
      b.scheduledStart > now
  );

  return {
    profile: {
      id: profile.id,
      firstName: profile.firstName,
      lastName: profile.lastName,
      avatarUrl: profile.avatarUrl,
      email: profile.user.email,
      phone: profile.user.phone,
      isEmailVerified: profile.user.isEmailVerified,
    },
    stats: {
      totalBookings: grouped.reduce((sum, row) => sum + row._count._all, 0),
      pending: statusCounts[BookingStatus.PENDING] ?? 0,
      upcoming: upcoming.length,
      inProgress: statusCounts[BookingStatus.IN_PROGRESS] ?? 0,
      completed: statusCounts[BookingStatus.COMPLETED] ?? 0,
      cancelled: (statusCounts[BookingStatus.CANCELLED] ?? 0) + (statusCounts[BookingStatus.REJECTED] ?? 0),
      disputed: statusCounts[BookingStatus.DISPUTED] ?? 0,
      reviewReminders,
    },
    recentBookings,
    notifications,
    unreadCount,
  };
}

export async function getArtisanDashboard(userId: string) {
  const profile = await prisma.artisanProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      businessName: true,
      avatarUrl: true,
      isVerified: true,
      onboardingCompleted: true,
      availability: true,
      hourlyRate: true,
      minimumCharge: true,
      maxChargeRate: true,
      phone: true,
      user: { select: { email: true, isEmailVerified: true } },
      _count: { select: { categories: true, skills: true, serviceAreas: true, portfolio: true } },
      verifications: { orderBy: { createdAt: 'desc' }, take: 1, select: { status: true, createdAt: true } },
    },
  });
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'Artisan profile not found');

  const [grouped, reviewAgg, recentBookings, notifications, unreadCount] =
    await Promise.all([
      prisma.booking.groupBy({
        by: ['status'],
        where: { artisanId: profile.id },
        _count: { _all: true },
      }),
      prisma.review.aggregate({
        where: { artisanId: profile.id, isHidden: false },
        _avg: { rating: true },
        _count: true,
      }),
      prisma.booking.findMany({
        where: { artisanId: profile.id },
        select: {
          id: true,
          reference: true,
          status: true,
          description: true,
          scheduledStart: true,
          estimatedCost: true,
          finalCost: true,
          createdAt: true,
          customer: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      recentNotifications(userId, 5),
      unreadNotificationCount(userId),
    ]);

  const statusCounts = Object.fromEntries(
    grouped.map((row) => [row.status, row._count._all])
  ) as Record<BookingStatus, number>;

  const pendingQueue = statusCounts[BookingStatus.PENDING] ?? 0;
  const upcoming =
    (statusCounts[BookingStatus.ACCEPTED] ?? 0) + (statusCounts[BookingStatus.IN_PROGRESS] ?? 0);

  const earningsResult = await prisma.booking.aggregate({
    where: { artisanId: profile.id, status: BookingStatus.COMPLETED },
    _sum: { finalCost: true },
  });

  const essentials = {
    businessName: Boolean(profile.businessName),
    pricing: profile.hourlyRate != null && profile.minimumCharge != null,
    categories: profile._count.categories > 0,
    skills: profile._count.skills > 0,
    serviceAreas: profile._count.serviceAreas > 0,
  };
  const completedEssentials = Object.values(essentials).filter(Boolean).length;

  return {
    profile: {
      id: profile.id,
      firstName: profile.firstName,
      lastName: profile.lastName,
      businessName: profile.businessName,
      avatarUrl: profile.avatarUrl,
      isVerified: profile.isVerified,
      onboardingCompleted: profile.onboardingCompleted,
      availability: profile.availability,
      hourlyRate: profile.hourlyRate,
      minimumCharge: profile.minimumCharge,
      maxChargeRate: profile.maxChargeRate,
      phone: profile.phone,
      email: profile.user.email,
      isEmailVerified: profile.user.isEmailVerified,
      verificationStatus: profile.verifications[0]?.status ?? 'NOT_SUBMITTED',
    },
    stats: {
      pendingQueue,
      upcoming,
      inProgress: statusCounts[BookingStatus.IN_PROGRESS] ?? 0,
      completed: statusCounts[BookingStatus.COMPLETED] ?? 0,
      totalBookings: grouped.reduce((sum, row) => sum + row._count._all, 0),
      totalEarnings: earningsResult._sum.finalCost ?? 0,
      averageRating: reviewAgg._avg.rating ?? 0,
      totalReviews: reviewAgg._count,
      portfolioCount: profile._count.portfolio,
    },
    completeness: {
      essentials,
      completed: completedEssentials,
      total: Object.keys(essentials).length,
    },
    recentBookings,
    notifications,
    unreadCount,
  };
}
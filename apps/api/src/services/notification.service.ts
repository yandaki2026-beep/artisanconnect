import { prisma } from '../lib/prisma';
import { AppError } from '../errors';

const NOTIFICATION_SELECT = {
  id: true,
  type: true,
  title: true,
  message: true,
  isRead: true,
  createdAt: true,
} as const;

export async function listNotifications(
  userId: string,
  pagination: { page: number; pageSize: number }
) {
  const { page, pageSize } = pagination;
  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      select: NOTIFICATION_SELECT,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.notification.count({ where: { userId } }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);

  return {
    notifications,
    total,
    unreadCount,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function unreadNotificationCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, isRead: false } });
}

export async function recentNotifications(userId: string, take: number) {
  return prisma.notification.findMany({
    where: { userId },
    select: NOTIFICATION_SELECT,
    orderBy: { createdAt: 'desc' },
    take,
  });
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
    select: { id: true, userId: true },
  });
  if (!notification) throw new AppError(404, 'NOT_FOUND', 'Notification not found');
  if (notification.userId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this notification');
  }
  return prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
    select: NOTIFICATION_SELECT,
  });
}

export async function markAllNotificationsRead(userId: string) {
  const result = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  return { updated: result.count };
}

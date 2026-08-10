import { Router } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/authenticate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notification.service';

const router = Router();

router.use(authenticate);

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const parsed = paginationSchema.safeParse(req.query);
    const pagination = parsed.success ? parsed.data : { page: 1, pageSize: 20 };
    res.status(200).json({ data: await listNotifications(auth.user.id, pagination) });
  })
);

router.post(
  '/read-all',
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    res.status(200).json({ data: await markAllNotificationsRead(auth.user.id) });
  })
);

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const notification = await markNotificationRead(auth.user.id, req.params.id);
    res.status(200).json({ data: { notification } });
  })
);

export default router;
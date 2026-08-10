import { Router } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/authenticate';
import { requireRoles } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  getCustomerProfile,
  updateCustomerProfile,
} from '../services/customer.service';

const router = Router();

router.use(authenticate, requireRoles('CUSTOMER'));

const profileUpdateSchema = z.object({
  firstName: z.string().trim().min(1).max(100).optional(),
  lastName: z.string().trim().min(1).max(100).optional(),
  phone: z.string().trim().min(6).max(20).nullable().optional(),
});

router.get(
  '/profile',
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    res.status(200).json({ data: { profile: await getCustomerProfile(auth.user.id) } });
  })
);

router.patch(
  '/profile',
  validate(profileUpdateSchema),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const profile = await updateCustomerProfile(auth.user.id, req.body, { ip: req.ip });
    res.status(200).json({ data: { profile } });
  })
);

export default router;
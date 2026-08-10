import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/authenticate';
import { requireRoles } from '../middleware/authorize';
import { asyncHandler } from '../utils/asyncHandler';
import { getArtisanDashboard, getCustomerDashboard } from '../services/dashboard.service';

const router = Router();

router.get(
  '/customer',
  authenticate,
  requireRoles('CUSTOMER'),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    res.status(200).json({ data: { dashboard: await getCustomerDashboard(auth.user.id) } });
  })
);

router.get(
  '/artisan',
  authenticate,
  requireRoles('ARTISAN'),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    res.status(200).json({ data: { dashboard: await getArtisanDashboard(auth.user.id) } });
  })
);

export default router;
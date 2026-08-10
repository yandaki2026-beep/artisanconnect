import { Router } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { validate } from '../middleware/validate';
import {
  loginLimiter,
  passwordLimiter,
  refreshLimiter,
  registerLimiter,
} from '../middleware/rateLimit';
import { authenticate } from '../middleware/authenticate';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../errors';
import {
  register,
  login,
  refreshSession,
  logout,
  logoutAll,
  getCurrentUser,
  verifyEmail,
  forgotPassword,
  resetPassword,
  changePassword,
  resendVerificationEmail,
} from '../services/auth.service';
import {
  clearRefreshCookie,
  REFRESH_COOKIE_NAME,
  setRefreshCookie,
} from '../utils/cookies';
import type { AuthRequest } from '../middleware/authenticate';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const EMAIL_SCHEMA = z.string().trim().toLowerCase().email();

const registerSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: EMAIL_SCHEMA,
  phone: z.string().trim().min(6).max(20).optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(
      PASSWORD_REGEX,
      'Password must contain uppercase, lowercase, a number and a special character'
    ),
});

const artisanRegisterSchema = registerSchema.extend({
  businessName: z.string().trim().min(1).max(120).optional(),
  bio: z.string().trim().max(500).optional(),
});

const loginSchema = z.object({
  email: EMAIL_SCHEMA,
  password: z.string().min(1),
});

const verifyEmailSchema = z.object({ token: z.string().min(1) });
const forgotPasswordSchema = z.object({ email: EMAIL_SCHEMA });
const resetPasswordSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8).regex(PASSWORD_REGEX),
});
const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).regex(PASSWORD_REGEX),
});

const router = Router();

router.post(
  '/register/customer',
  registerLimiter,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const user = await register(req.body, UserRole.CUSTOMER, null);
    res.status(201).json({ data: { user } });
  })
);

router.post(
  '/register/artisan',
  registerLimiter,
  validate(artisanRegisterSchema),
  asyncHandler(async (req, res) => {
    const user = await register(req.body, UserRole.ARTISAN, {
      businessName: req.body.businessName,
      bio: req.body.bio,
    });
    res.status(201).json({ data: { user } });
  })
);

router.post(
  '/login',
  loginLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const ip = req.ip;
    const result = await login(req.body.email, req.body.password, {
      ip,
      userAgent: req.headers['user-agent'],
    });
    setRefreshCookie(res, result.refreshToken);
    res.status(200).json({ data: { accessToken: result.accessToken, user: result.user } });
  })
);

router.post(
  '/refresh',
  refreshLimiter,
  asyncHandler(async (req, res) => {
    const token = req.cookies[REFRESH_COOKIE_NAME] as string | undefined;
    if (!token || typeof token !== 'string') {
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token not provided');
    }
    const result = await refreshSession(token, { ip: req.ip, userAgent: req.headers['user-agent'] });
    setRefreshCookie(res, result.refreshToken);
    res.status(200).json({ data: { accessToken: result.accessToken, user: result.user } });
  })
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const token = req.cookies[REFRESH_COOKIE_NAME] as string | undefined;
    if (token) await logout(token);
    clearRefreshCookie(res);
    res.status(204).send();
  })
);

router.post(
  '/logout-all',
  refreshLimiter,
  authenticate,
  asyncHandler(async (req, res) => {
    const reqAuth = req as AuthRequest;
    await logoutAll(reqAuth.user.id);
    clearRefreshCookie(res);
    res.status(204).send();
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const reqAuth = req as AuthRequest;
    const user = await getCurrentUser(reqAuth.user.id);
    res.status(200).json({ data: { user } });
  })
);

router.post(
  '/send-verification',
  authenticate,
  asyncHandler(async (req, res) => {
    const reqAuth = req as AuthRequest;
    await resendVerificationEmail(reqAuth.user.id);
    res.status(200).json({ data: { sent: true } });
  })
);

router.post(
  '/verify-email',
  validate(verifyEmailSchema),
  asyncHandler(async (req, res) => {
    await verifyEmail(req.body.token);
    res.status(200).json({ data: { verified: true } });
  })
);

router.post(
  '/forgot-password',
  passwordLimiter,
  validate(forgotPasswordSchema),
  asyncHandler(async (req, res) => {
    await forgotPassword(req.body.email, req.ip);
    res.status(200).json({ data: { sent: true } });
  })
);

router.post(
  '/reset-password',
  passwordLimiter,
  validate(resetPasswordSchema),
  asyncHandler(async (req, res) => {
    await resetPassword(req.body.token, req.body.newPassword);
    clearRefreshCookie(res);
    res.status(200).json({ data: { reset: true } });
  })
);

router.post(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  asyncHandler(async (req, res) => {
    const reqAuth = req as AuthRequest;
    await changePassword(reqAuth.user.id, req.body.currentPassword, req.body.newPassword, req.ip);
    res.status(200).json({ data: { changed: true } });
  })
);

export default router;
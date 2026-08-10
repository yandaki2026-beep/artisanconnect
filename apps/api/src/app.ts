import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { requestLogger } from './middleware/requestLogger';
import { errorHandler } from './middleware/errorHandler';
import { isTrustProxy, apiLimiter } from './middleware/rateLimit';
import authRoutes from './routes/auth.routes';
import publicRoutes from './routes/public.routes';
import discoveryRoutes from './routes/discovery.routes';
import artisanRoutes from './routes/artisan.routes';
import adminRoutes from './routes/admin.routes';
import mediaRoutes from './routes/media.routes';
import bookingRoutes from './routes/booking.routes';
import reviewRoutes from './routes/review.routes';
import customerRoutes from './routes/customer.routes';
import dashboardRoutes from './routes/dashboard.routes';
import notificationRoutes from './routes/notifications.routes';
import { prisma } from './lib/prisma';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (isTrustProxy) {
    app.set('trust proxy', 1);
  }

  // Helmet defaults are fine except the static-resource policy: avatars and
  // portfolio images served by the API are intentionally embedded from the
  // frontend origin (cross-origin).
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );
  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());
  app.use(requestLogger);
  app.use(apiLimiter);

  const v1Router = express.Router();

  v1Router.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  v1Router.get('/ready', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({ status: 'ready', database: 'connected' });
    } catch {
      res.status(503).json({ status: 'unavailable', database: 'disconnected' });
    }
  });

  v1Router.use('/auth', authRoutes);
  v1Router.use('/', publicRoutes);
  v1Router.use('/search', discoveryRoutes);
  v1Router.use('/artisan', artisanRoutes);
  v1Router.use('/bookings', bookingRoutes);
  v1Router.use('/reviews', reviewRoutes);
  v1Router.use('/admin', adminRoutes);
  v1Router.use('/customer', customerRoutes);
  v1Router.use('/dashboard', dashboardRoutes);
  v1Router.use('/notifications', notificationRoutes);
  v1Router.use('/', mediaRoutes);

  app.use('/api/v1', v1Router);
  app.use(errorHandler);

  return app;
}
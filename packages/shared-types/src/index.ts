import { z } from 'zod';

export const UserRole = z.enum(['CUSTOMER', 'ARTISAN', 'ADMIN']);
export type UserRoleType = z.infer<typeof UserRole>;

export const BookingStatus = z.enum([
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'CANCELLED',
  'IN_PROGRESS',
  'COMPLETED',
  'DISPUTED'
]);
export type BookingStatusType = z.infer<typeof BookingStatus>;

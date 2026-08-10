import { NextFunction, Response, Request } from 'express';
import { UserRole } from '@prisma/client';
import { AppError } from '../errors';
import { AuthRequest } from './authenticate';

export function requireRoles(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = (req as AuthRequest).user;
    if (!user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }
    if (!roles.includes(user.role)) {
      next(
        new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action')
      );
      return;
    }
    next();
  };
}

export function assertOwner(userId: string, currentUser: { id: string } | undefined): void {
  if (!currentUser || currentUser.id !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not own this resource');
  }
}
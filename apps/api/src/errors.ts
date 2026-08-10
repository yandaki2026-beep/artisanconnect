export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'EMAIL_IN_USE'
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_DISABLED'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'INVALID_REFRESH_TOKEN'
  | 'REUSED_REFRESH_TOKEN'
  | 'TOKEN_EXPIRED'
  | 'TOKEN_NOT_FOUND'
  | 'INVALID_EMAIL_TOKEN'
  | 'INVALID_PASSWORD_RESET_TOKEN'
  | 'CONFLICT'
  | 'NOT_FOUND'
  | 'INTERNAL'
  | 'SELF_BOOKING'
  | 'UNAVAILABLE_ARTISAN'
  | 'INVALID_TRANSITION'
  | 'REASON_REQUIRED'
  | 'REASON_TOO_LONG'
  | 'DISPUTE_WINDOW_EXPIRED'
  | 'BOOKING_NOT_COMPLETED'
  | 'REVIEW_ALREADY_EXISTS'
  | 'INVALID_RATING'
  | 'NOT_REVIEW_OWNER'
  | 'REVIEW_EDIT_EXPIRED'
  | 'REVIEW_HIDDEN'
  | 'INVALID_FILE'
  | 'NAME_IN_USE'
  | 'SETTING_NOT_FOUND'
  | 'CANNOT_SUSPEND_SELF'
  | 'CANNOT_SUSPEND_ADMIN';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: ErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}

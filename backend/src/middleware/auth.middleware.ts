import { NextFunction, Request, Response } from 'express';
import { User, UserRole, IUser } from '../models/User.model';
import { AppError } from '../utils/AppError';
import { verifyAccessToken } from '../utils/jwt';
import { asyncHandler } from '../utils/asyncHandler';

export interface AuthenticatedRequest extends Request {
  user?: IUser;
}

const extractToken = (req: Request): string | null => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies?.lc_token) {
    return String(req.cookies.lc_token);
  }
  return null;
};

export const protect = asyncHandler(
  async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    const token = extractToken(req);
    if (!token) {
      throw new AppError('Authentication required. Please log in.', 401);
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      throw new AppError('Invalid or expired session token. Please log in again.', 401);
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      throw new AppError('User account no longer exists.', 401);
    }

    if (user.isSuspended) {
      throw new AppError(
        `Your account has been suspended${user.suspensionReason ? `: ${user.suspensionReason}` : '.'}`,
        403
      );
    }

    req.user = user;
    next();
  }
);

export const optionalAuth = asyncHandler(
  async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    const token = extractToken(req);
    if (!token) {
      next();
      return;
    }
    try {
      const decoded = verifyAccessToken(token);
      const user = await User.findById(decoded.userId);
      if (user && !user.isSuspended) {
        req.user = user;
      }
    } catch {
      // Ignore invalid token for optional auth
    }
    next();
  }
);

export const authorize = (...roles: UserRole[]) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new AppError('You do not have permission to perform this action.', 403));
      return;
    }
    next();
  };
};

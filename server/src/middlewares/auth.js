import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/token.js';
import User from '../models/User.js';

/** Requires a valid access token. Attaches req.user. */
export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : req.cookies?.accessToken;

  if (!token) throw ApiError.unauthorized('You are not logged in');

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) throw ApiError.unauthorized('User no longer active');

  req.user = user;
  next();
});

/** Role gate: restrictTo(ROLES.ADMIN, ROLES.SUPER_ADMIN) */
export const restrictTo =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(ApiError.forbidden('You do not have permission for this action'));
    }
    next();
  };

/** Attaches req.user when a token is present, but never blocks. */
export const optionalAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : req.cookies?.accessToken;
  if (!token) return next();

  try {
    const decoded = verifyAccessToken(token);
    req.user = await User.findById(decoded.sub);
  } catch {
    /* ignore — public request */
  }
  next();
});

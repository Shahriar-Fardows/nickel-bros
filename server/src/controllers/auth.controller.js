import { randomInt } from 'node:crypto';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/response.js';
import User from '../models/User.js';
import { ROLES } from '../config/constants.js';
import { sendResetOTPEmail } from '../utils/mailer.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  refreshCookieOptions,
} from '../utils/token.js';

const issueTokens = (user, res) => {
  const payload = { sub: user._id.toString(), role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  res.cookie('refreshToken', refreshToken, refreshCookieOptions);
  return accessToken;
};

/** POST /auth/login — admin panel only, there is no public signup. */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Incorrect email or password');
  }
  if (!user.isActive) throw ApiError.forbidden('This account is disabled');

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const accessToken = issueTokens(user, res);
  user.password = undefined;

  return sendResponse(res, { message: 'Logged in', data: { user, accessToken } });
});

/** POST /auth/refresh — rotates the access token from the httpOnly cookie. */
export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) throw ApiError.unauthorized('No refresh token');

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw ApiError.unauthorized('Invalid refresh token');
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) throw ApiError.unauthorized('User no longer active');

  const accessToken = issueTokens(user, res);
  return sendResponse(res, { message: 'Token refreshed', data: { accessToken } });
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie('refreshToken', { ...refreshCookieOptions, maxAge: 0 });
  return sendResponse(res, { message: 'Logged out' });
});

export const me = asyncHandler(async (req, res) =>
  sendResponse(res, { data: req.user })
);

export const updateMe = asyncHandler(async (req, res) => {
  const allowed = ['name', 'avatar', 'phone'];
  const payload = Object.fromEntries(
    Object.entries(req.body).filter(([key]) => allowed.includes(key))
  );

  const user = await User.findByIdAndUpdate(req.user._id, payload, {
    new: true,
    runValidators: true,
  });
  return sendResponse(res, { message: 'Profile updated', data: user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw ApiError.unauthorized('Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  const accessToken = issueTokens(user, res);
  return sendResponse(res, { message: 'Password changed', data: { accessToken } });
});

/**
 * GET /auth/bootstrap-status — public.
 *
 * Tells the login screen whether this deployment still has no accounts, so it
 * can offer first-run setup instead of a password form. Returns nothing but a
 * boolean; it never leaks whether a *particular* account exists.
 */
export const bootstrapStatus = asyncHandler(async (req, res) => {
  const userCount = await User.estimatedDocumentCount();
  return sendResponse(res, {
    message: 'Bootstrap status',
    data: { needsSetup: userCount === 0 },
  });
});

/**
 * POST /auth/bootstrap — public, but only while the users collection is empty.
 *
 * Creates the first super admin and signs them in. The guard is re-checked
 * inside the write via a unique index on email plus a count check, so a race
 * between two visitors cannot produce two owners: the second request finds a
 * user and is refused.
 */
export const bootstrap = asyncHandler(async (req, res) => {
  if ((await User.estimatedDocumentCount()) > 0) {
    throw ApiError.forbidden('Setup has already been completed');
  }

  const { name, email, password } = req.body;

  let user;
  try {
    user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: ROLES.SUPER_ADMIN,
      isActive: true,
    });
  } catch (err) {
    // Unique index on email — another visitor won the race.
    if (err?.code === 11000) throw ApiError.forbidden('Setup has already been completed');
    throw err;
  }

  // Anyone who slipped in behind the count check must not keep the account.
  if ((await User.countDocuments()) > 1) {
    await User.deleteOne({ _id: user._id });
    throw ApiError.forbidden('Setup has already been completed');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const accessToken = issueTokens(user, res);
  user.password = undefined;

  return sendResponse(res, {
    statusCode: 201,
    message: 'Super admin created',
    data: { user, accessToken },
  });
});

/** POST /auth/forgot-password — Send 4-digit OTP to user's email */
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user || !user.isActive) {
    // For security, don't reveal if email exists or not, but return standard message
    return sendResponse(res, {
      message: 'If that account exists, a 4-digit verification code has been sent.',
    });
  }

  // Generate 4-digit OTP code (1000 - 9999)
  const otp = randomInt(1000, 10000).toString();

  user.resetPasswordOTP = otp;
  // OTP expires in 5 minutes
  user.resetPasswordExpires = new Date(Date.now() + 5 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const sent = await sendResetOTPEmail(user.email, otp);
  if (!sent) {
    await User.updateOne({ _id: user._id, resetPasswordOTP: otp }, {
      $unset: { resetPasswordOTP: 1, resetPasswordExpires: 1 },
    });
    throw new ApiError(503, 'Unable to send verification email. Please try again later.');
  }

  return sendResponse(res, {
    message: 'If that account exists, a 4-digit verification code has been sent.',
  });
});

/** POST /auth/verify-otp — Verify that 4-digit OTP is valid and not expired */
export const verifyOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    '+resetPasswordOTP +resetPasswordExpires'
  );

  if (
    !user ||
    user.resetPasswordOTP !== otp ||
    !user.resetPasswordExpires ||
    user.resetPasswordExpires < new Date()
  ) {
    throw ApiError.badRequest('Invalid or expired verification code');
  }

  return sendResponse(res, {
    message: 'Verification code confirmed successfully.',
  });
});

/** POST /auth/reset-password — Reset user password with valid OTP */
export const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    '+resetPasswordOTP +resetPasswordExpires'
  );

  if (
    !user ||
    user.resetPasswordOTP !== otp ||
    !user.resetPasswordExpires ||
    user.resetPasswordExpires < new Date()
  ) {
    throw ApiError.badRequest('Invalid or expired verification code');
  }

  user.password = newPassword;
  user.resetPasswordOTP = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  return sendResponse(res, {
    message: 'Password updated successfully.',
  });
});


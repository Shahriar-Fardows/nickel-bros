import express from 'express';
import rateLimit from 'express-rate-limit';
import * as authController from '../controllers/auth.controller.js';
import { protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  loginSchema,
  changePasswordSchema,
  updateMeSchema,
  bootstrapSchema,
  forgotPasswordSchema,
  verifyOtpSchema,
  resetPasswordSchema,
} from '../validators/auth.validator.js';

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many login attempts, try again later' },
});

const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many requests, try again later' },
});

const bootstrapLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: { success: false, message: 'Too many setup attempts, try again later' },
});

router.get('/bootstrap-status', authController.bootstrapStatus);
router.post(
  '/bootstrap',
  bootstrapLimiter,
  validate({ body: bootstrapSchema }),
  authController.bootstrap
);

router.post('/login', loginLimiter, validate({ body: loginSchema }), authController.login);
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validate({ body: forgotPasswordSchema }),
  authController.forgotPassword
);
router.post(
  '/verify-otp',
  forgotPasswordLimiter,
  validate({ body: verifyOtpSchema }),
  authController.verifyOtp
);
router.post(
  '/reset-password',
  forgotPasswordLimiter,
  validate({ body: resetPasswordSchema }),
  authController.resetPassword
);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);

router.use(protect);
router.get('/me', authController.me);
router.patch('/me', validate({ body: updateMeSchema }), authController.updateMe);
router.patch(
  '/change-password',
  validate({ body: changePasswordSchema }),
  authController.changePassword
);

export default router;

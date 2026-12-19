import { Router } from 'express';
import {
  changePassword,
  forgotPassword,
  getMe,
  login,
  logout,
  registerCustomer,
  resendVerificationEmail,
  resetPassword,
  updateProfile,
  uploadProfileImage,
  verifyEmail,
} from '../controllers/auth.controller';
import { protect } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { authRateLimiter } from '../middleware/security.middleware';
import { uploadMiddleware } from '../services/cloudinary.service';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerCustomerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../validators/auth.validator';

const router = Router();

router.post('/register', authRateLimiter, validateBody(registerCustomerSchema), registerCustomer);
router.post('/login', authRateLimiter, validateBody(loginSchema), login);
router.post('/logout', logout);
router.post('/verify-email', verifyEmail);
router.get('/verify-email', verifyEmail);
router.post('/resend-verification', protect, resendVerificationEmail);
router.post('/forgot-password', authRateLimiter, validateBody(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', authRateLimiter, validateBody(resetPasswordSchema), resetPassword);

router.get('/me', protect, getMe);
router.patch('/profile', protect, validateBody(updateProfileSchema), updateProfile);
router.post('/profile/image', protect, uploadMiddleware.single('image'), uploadProfileImage);
router.patch('/change-password', protect, validateBody(changePasswordSchema), changePassword);

export default router;

import { Router } from 'express';
import {
  createProviderService,
  deleteProviderService,
  getMyProviderProfile,
  getProviderById,
  getProviderDashboard,
  listProviders,
  registerProvider,
  updateMyAvailability,
  updateMyProviderProfile,
  updateProviderService,
  uploadProviderMedia,
} from '../controllers/provider.controller';
import { authorize, optionalAuth, protect } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { authRateLimiter } from '../middleware/security.middleware';
import { uploadMiddleware } from '../services/cloudinary.service';
import {
  providerServiceSchema,
  registerProviderSchema,
  updateAvailabilitySchema,
  updateProviderProfileSchema,
} from '../validators/provider.validator';

const router = Router();

// Provider onboarding
router.post('/register', authRateLimiter, validateBody(registerProviderSchema), registerProvider);

// Provider authenticated self-management (must precede /:id)
router.get('/me/profile', protect, authorize('provider'), getMyProviderProfile);
router.get('/me/dashboard', protect, authorize('provider'), getProviderDashboard);
router.patch(
  '/me/profile',
  protect,
  authorize('provider'),
  validateBody(updateProviderProfileSchema),
  updateMyProviderProfile
);
router.patch(
  '/me/availability',
  protect,
  authorize('provider'),
  validateBody(updateAvailabilitySchema),
  updateMyAvailability
);
router.post(
  '/me/media',
  protect,
  authorize('provider'),
  uploadMiddleware.array('files', 5),
  uploadProviderMedia
);
router.post(
  '/me/services',
  protect,
  authorize('provider'),
  validateBody(providerServiceSchema),
  createProviderService
);
router.patch(
  '/me/services/:serviceId',
  protect,
  authorize('provider'),
  validateBody(providerServiceSchema.partial()),
  updateProviderService
);
router.delete('/me/services/:serviceId', protect, authorize('provider'), deleteProviderService);

// Public service discovery
router.get('/', listProviders);
router.get('/:id', optionalAuth, getProviderById);

export default router;

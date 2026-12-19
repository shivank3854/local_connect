import { Router } from 'express';
import {
  categorySchema,
  createCategory,
  deleteCategory,
  getAdminAnalytics,
  listAdminBookings,
  listAdminPayments,
  listAdminProviders,
  listAdminReviews,
  listAdminUsers,
  moderateReview,
  moderateReviewSchema,
  reviewProviderApplication,
  reviewProviderSchema,
  suspendUserSchema,
  toggleUserSuspension,
  updateCategory,
} from '../controllers/admin.controller';
import { authorize, protect } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/analytics', getAdminAnalytics);

router.get('/users', listAdminUsers);
router.patch('/users/:id/suspend', validateBody(suspendUserSchema), toggleUserSuspension);

router.get('/providers', listAdminProviders);
router.patch(
  '/providers/:id/review',
  validateBody(reviewProviderSchema),
  reviewProviderApplication
);

router.post('/categories', validateBody(categorySchema), createCategory);
router.patch('/categories/:id', validateBody(categorySchema.partial()), updateCategory);
router.delete('/categories/:id', deleteCategory);

router.get('/bookings', listAdminBookings);
router.get('/payments', listAdminPayments);

router.get('/reviews', listAdminReviews);
router.patch('/reviews/:id/moderate', validateBody(moderateReviewSchema), moderateReview);

export default router;

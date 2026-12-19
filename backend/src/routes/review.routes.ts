import { Router } from 'express';
import {
  createReview,
  getMyReviews,
  getProviderReviews,
  getPublicTestimonials,
  replyToReview,
} from '../controllers/review.controller';
import { authorize, protect } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { createReviewSchema, replyReviewSchema } from '../validators/booking.validator';

const router = Router();

router.get('/public/recent', getPublicTestimonials);
router.get('/provider/:providerId', getProviderReviews);

router.get('/my', protect, getMyReviews);
router.post('/', protect, authorize('customer'), validateBody(createReviewSchema), createReview);
router.patch(
  '/:id/reply',
  protect,
  authorize('provider'),
  validateBody(replyReviewSchema),
  replyToReview
);

export default router;

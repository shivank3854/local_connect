import { Router } from 'express';
import {
  createBooking,
  getBookingById,
  getProviderSlotAvailability,
  listMyBookings,
  updateBookingStatus,
} from '../controllers/booking.controller';
import { protect } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { createBookingSchema, updateBookingStatusSchema } from '../validators/booking.validator';

const router = Router();

router.get('/availability/:providerId', getProviderSlotAvailability);

router.use(protect);
router.post('/', validateBody(createBookingSchema), createBooking);
router.get('/my', listMyBookings);
router.get('/:id', getBookingById);
router.patch('/:id/status', validateBody(updateBookingStatusSchema), updateBookingStatus);

export default router;

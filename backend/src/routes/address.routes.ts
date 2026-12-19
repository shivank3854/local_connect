import { Router } from 'express';
import {
  createAddress,
  deleteAddress,
  listMyAddresses,
  updateAddress,
} from '../controllers/address.controller';
import { protect } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { addressSchema } from '../validators/auth.validator';

const router = Router();

router.use(protect);

router.get('/', listMyAddresses);
router.post('/', validateBody(addressSchema), createAddress);
router.patch('/:id', validateBody(addressSchema.partial()), updateAddress);
router.delete('/:id', deleteAddress);

export default router;

import { Router } from 'express';
import {
  completeSandboxCheckout,
  createOrderSchema,
  createPaymentOrder,
  getMyPayments,
  handleRazorpayWebhook,
  initiateRefund,
  sandboxCheckoutSchema,
  verifyPayment,
  verifyPaymentSchema,
} from '../controllers/payment.controller';
import { protect } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';

const router = Router();

// Webhook endpoint verified via HMAC signature header (no JWT)
router.post('/webhook/razorpay', handleRazorpayWebhook);

router.use(protect);
router.get('/my', getMyPayments);
router.post('/create-order', validateBody(createOrderSchema), createPaymentOrder);
router.post('/verify', validateBody(verifyPaymentSchema), verifyPayment);
router.post('/sandbox-checkout', validateBody(sandboxCheckoutSchema), completeSandboxCheckout);
router.post('/:id/refund', initiateRefund);

export default router;

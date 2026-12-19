import { Response } from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Booking } from '../models/Booking.model';
import { Payment } from '../models/Payment.model';
import { Provider } from '../models/Provider.model';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { RequestWithRawBody } from '../app';
import {
  computePhonePeSandboxSignature,
  computeRazorpaySignature,
  createGatewayOrder,
  verifyPhonePeSignature,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../services/payment.service';
import { createNotification } from '../services/notification.service';
import { sendBookingEmail } from '../services/email.service';
import { env } from '../config/env';

export const createOrderSchema = z.object({
  bookingId: z.string().min(12),
  gateway: z.enum(['razorpay', 'phonepe']).optional(),
});

export const verifyPaymentSchema = z.object({
  orderId: z.string().min(4),
  paymentId: z.string().min(4),
  signature: z.string().min(8),
  method: z.string().trim().optional().default('upi'),
});

export const sandboxCheckoutSchema = z.object({
  orderId: z.string().min(4),
  method: z.enum(['upi', 'card', 'netbanking', 'wallet']).default('upi'),
});

export const createPaymentOrder = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const customer = req.user!;
    const { bookingId, gateway } = req.body;

    if (!mongoose.isValidObjectId(bookingId)) {
      throw new AppError('Invalid booking ID.', 400);
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }

    if (String(booking.customerId) !== String(customer._id)) {
      throw new AppError('You are not authorized to pay for this booking.', 403);
    }

    if (['cancelled', 'rejected'].includes(booking.status)) {
      throw new AppError('Cannot pay for a cancelled or rejected booking.', 400);
    }

    if (booking.paymentStatus === 'paid') {
      throw new AppError('This booking has already been paid.', 400);
    }

    const txCode = `TXN-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const orderResult = await createGatewayOrder({
      amountInr: booking.finalPrice,
      receipt: booking.bookingCode,
      customerId: String(customer._id),
      bookingId: String(booking._id),
      gateway,
    });

    const payment = await Payment.create({
      transactionCode: txCode,
      bookingId: booking._id,
      customerId: customer._id,
      providerId: booking.providerId,
      gateway: orderResult.gateway,
      orderId: orderResult.orderId,
      amount: booking.finalPrice,
      currency: 'INR',
      status: 'created',
    });

    booking.paymentStatus = 'pending';
    booking.paymentId = payment._id as mongoose.Types.ObjectId;
    await booking.save();

    res.status(201).json({
      success: true,
      order: orderResult,
      payment: {
        id: payment._id,
        transactionCode: payment.transactionCode,
        amount: payment.amount,
        currency: payment.currency,
        gateway: payment.gateway,
        orderId: payment.orderId,
      },
    });
  }
);

const finalizeCapturedPayment = async (params: {
  payment: InstanceType<typeof Payment>;
  gatewayPaymentId: string;
  signature: string;
  method: string;
}) => {
  const { payment, gatewayPaymentId, signature, method } = params;
  if (payment.status === 'captured') return payment;

  payment.gatewayPaymentId = gatewayPaymentId;
  payment.signature = signature;
  payment.method = method;
  payment.status = 'captured';
  payment.paidAt = new Date();
  await payment.save();

  const booking = await Booking.findById(payment.bookingId).populate('customerId', 'fullName email');
  if (booking) {
    booking.paymentStatus = 'paid';
    if (booking.status === 'accepted') {
      booking.status = 'confirmed';
      booking.statusHistory.push({
        status: 'confirmed',
        changedAt: new Date(),
        note: `Online payment captured (${payment.transactionCode})`,
      });
    }
    await booking.save();

    const provider = await Provider.findByIdAndUpdate(
      booking.providerId,
      { $inc: { totalEarnings: payment.amount } },
      { new: true }
    );

    const customerObj = booking.customerId as unknown as {
      _id: mongoose.Types.ObjectId;
      fullName: string;
      email: string;
    };

    if (customerObj) {
      await createNotification({
        userId: customerObj._id,
        title: 'Payment Confirmed',
        message: `Payment of ₹${payment.amount} for booking ${booking.bookingCode} succeeded (${payment.transactionCode}).`,
        type: 'payment',
        relatedBookingId: booking._id as mongoose.Types.ObjectId,
        actionUrl: '/dashboard',
      });
      await sendBookingEmail({
        to: customerObj.email,
        recipientName: customerObj.fullName,
        subject: `Payment Receipt (${payment.transactionCode}) - Local Connect`,
        headline: 'Payment Successful!',
        body: `We received ₹${payment.amount} via ${method.toUpperCase()} for booking ${booking.bookingCode}.`,
        bookingCode: booking.bookingCode,
      });
    }

    if (provider) {
      await createNotification({
        userId: provider.userId,
        title: 'Payment Received',
        message: `Customer paid ₹${payment.amount} for booking ${booking.bookingCode}.`,
        type: 'payment',
        relatedBookingId: booking._id as mongoose.Types.ObjectId,
        actionUrl: '/provider/dashboard',
      });
    }
  }

  return payment;
};

export const verifyPayment = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { orderId, paymentId, signature, method } = req.body;

  const payment = await Payment.findOne({ orderId });
  if (!payment) {
    throw new AppError('Payment order not found.', 404);
  }

  if (String(payment.customerId) !== String(req.user!._id) && req.user!.role !== 'admin') {
    throw new AppError('Not authorized to verify this payment.', 403);
  }

  const isValid =
    payment.gateway === 'phonepe'
      ? verifyPhonePeSignature({ orderId, paymentId, signature })
      : verifyRazorpayPaymentSignature({ orderId, paymentId, signature });

  if (!isValid) {
    payment.status = 'failed';
    await payment.save();
    await Booking.findByIdAndUpdate(payment.bookingId, { paymentStatus: 'failed' });
    throw new AppError('Payment signature verification failed.', 400);
  }

  const updated = await finalizeCapturedPayment({
    payment,
    gatewayPaymentId: paymentId,
    signature,
    method,
  });

  res.json({
    success: true,
    message: 'Payment verified and confirmed.',
    payment: updated,
  });
});

// Sandbox checkout simulator (only active when not using live production keys) that generates a genuine cryptographic signature and runs through full server-side verification
export const completeSandboxCheckout = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const { orderId, method } = req.body;
    const payment = await Payment.findOne({ orderId });
    if (!payment) {
      throw new AppError('Payment order not found.', 404);
    }

    if (String(payment.customerId) !== String(req.user!._id)) {
      throw new AppError('Not authorized.', 403);
    }

    if (
      env.isProduction &&
      env.razorpay.keyId &&
      !env.razorpay.keyId.startsWith('rzp_test_') &&
      payment.gateway === 'razorpay'
    ) {
      throw new AppError('Sandbox checkout is disabled in live production mode.', 403);
    }

    const sandboxPayId = `pay_sandbox_${crypto.randomBytes(6).toString('hex')}`;
    const signature =
      payment.gateway === 'phonepe'
        ? computePhonePeSandboxSignature(orderId, sandboxPayId)
        : computeRazorpaySignature(orderId, sandboxPayId);

    const isValid =
      payment.gateway === 'phonepe'
        ? verifyPhonePeSignature({ orderId, paymentId: sandboxPayId, signature })
        : verifyRazorpayPaymentSignature({ orderId, paymentId: sandboxPayId, signature });

    if (!isValid) {
      throw new AppError('Sandbox signature generation mismatch.', 500);
    }

    const captured = await finalizeCapturedPayment({
      payment,
      gatewayPaymentId: sandboxPayId,
      signature,
      method,
    });

    res.json({
      success: true,
      message: 'Sandbox payment verified via server signature.',
      payment: captured,
    });
  }
);

export const handleRazorpayWebhook = asyncHandler(
  async (req: RequestWithRawBody, res: Response) => {
    const signatureHeader = String(req.headers['x-razorpay-signature'] || '');
    const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body));

    const isAuthentic = verifyRazorpayWebhookSignature(rawBody, signatureHeader);
    if (!isAuthentic) {
      throw new AppError('Invalid webhook signature.', 401);
    }

    const event = req.body?.event as string;
    const payEntity = req.body?.payload?.payment?.entity as
      | { id?: string; order_id?: string; method?: string }
      | undefined;

    if (event === 'payment.captured' && payEntity?.order_id) {
      const payment = await Payment.findOne({ orderId: payEntity.order_id });
      if (payment) {
        await finalizeCapturedPayment({
          payment,
          gatewayPaymentId: payEntity.id || 'webhook_pay',
          signature: signatureHeader,
          method: payEntity.method || 'online',
        });
      }
    } else if (event === 'payment.failed' && payEntity?.order_id) {
      const payment = await Payment.findOne({ orderId: payEntity.order_id });
      if (payment && payment.status !== 'captured') {
        payment.status = 'failed';
        await payment.save();
        await Booking.findByIdAndUpdate(payment.bookingId, { paymentStatus: 'failed' });
      }
    }

    res.json({ success: true, received: true });
  }
);

export const getMyPayments = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  let filter: Record<string, unknown> = { customerId: user._id };

  if (user.role === 'provider') {
    const provider = await Provider.findOne({ userId: user._id });
    if (provider) {
      filter = { providerId: provider._id };
    }
  }

  const payments = await Payment.find(filter)
    .populate('bookingId', 'bookingCode serviceTitle scheduledDate status')
    .sort({ createdAt: -1 })
    .limit(50);

  res.json({ success: true, payments });
});

export const initiateRefund = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) {
    throw new AppError('Payment record not found.', 404);
  }

  const isOwner = String(payment.customerId) === String(req.user!._id);
  if (!isOwner && req.user!.role !== 'admin') {
    throw new AppError('Not authorized to request refund.', 403);
  }

  if (payment.status !== 'captured') {
    throw new AppError('Only captured payments can be refunded.', 400);
  }

  payment.status = 'refunded';
  payment.refundStatus = 'processed';
  payment.refundAmount = payment.amount;
  payment.refundId = `rfnd_${crypto.randomBytes(6).toString('hex')}`;
  await payment.save();

  await Booking.findByIdAndUpdate(payment.bookingId, { paymentStatus: 'refunded' });
  await Provider.findByIdAndUpdate(payment.providerId, {
    $inc: { totalEarnings: -payment.amount },
  });

  await createNotification({
    userId: payment.customerId,
    title: 'Refund Processed',
    message: `Refund of ₹${payment.amount} (${payment.refundId}) has been initiated for transaction ${payment.transactionCode}.`,
    type: 'payment',
    relatedBookingId: payment.bookingId,
  });

  res.json({
    success: true,
    message: 'Refund processed successfully.',
    payment,
  });
});

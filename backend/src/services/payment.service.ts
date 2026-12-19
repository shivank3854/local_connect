import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

export interface CreateOrderResult {
  gateway: 'razorpay' | 'phonepe';
  orderId: string;
  amountPaise: number;
  currency: string;
  keyId?: string;
  sandboxMode: boolean;
  phonepePayload?: {
    merchantId: string;
    merchantTransactionId: string;
    checksum: string;
    redirectUrl: string;
  };
}

let razorpayClient: Razorpay | null = null;

const getRazorpayClient = (): Razorpay | null => {
  if (razorpayClient) return razorpayClient;
  const hasRealKeys =
    env.razorpay.keyId &&
    env.razorpay.keySecret &&
    !env.razorpay.keyId.includes('your_key_id') &&
    !env.razorpay.keySecret.includes('your_razorpay');

  if (!hasRealKeys) return null;
  razorpayClient = new Razorpay({
    key_id: env.razorpay.keyId,
    key_secret: env.razorpay.keySecret,
  });
  return razorpayClient;
};

const getEffectiveRazorpaySecret = (): string => {
  if (
    env.razorpay.keySecret &&
    !env.razorpay.keySecret.includes('your_razorpay')
  ) {
    return env.razorpay.keySecret;
  }
  if (!env.isProduction) {
    return 'local_connect_sandbox_rzp_secret';
  }
  throw new AppError('Razorpay secret is not configured on the server.', 503);
};

export const createGatewayOrder = async (params: {
  amountInr: number;
  receipt: string;
  customerId: string;
  bookingId: string;
  gateway?: 'razorpay' | 'phonepe';
}): Promise<CreateOrderResult> => {
  const gateway = params.gateway || env.paymentGateway;
  const amountPaise = Math.round(params.amountInr * 100);

  if (gateway === 'phonepe') {
    const merchantId = env.phonepe.merchantId || 'PGTESTPAYUAT';
    const saltKey = env.phonepe.saltKey || '099eb0cd-02cf-4e2a-8aca-3e6c6aff0399';
    const saltIndex = env.phonepe.saltIndex || '1';
    const merchantTransactionId = `PP_${params.receipt}_${Date.now()}`;

    const payloadObj = {
      merchantId,
      merchantTransactionId,
      merchantUserId: params.customerId,
      amount: amountPaise,
      redirectUrl: `${env.clientUrl}/dashboard?payment=phonepe&tx=${merchantTransactionId}`,
      redirectMode: 'REDIRECT',
      callbackUrl: `${env.clientUrl}/api/payments/webhook/phonepe`,
      paymentInstrument: { type: 'PAY_PAGE' },
    };

    const base64Payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64');
    const checksum =
      crypto
        .createHash('sha256')
        .update(`${base64Payload}/pg/v1/pay${saltKey}`)
        .digest('hex') + `###${saltIndex}`;

    return {
      gateway: 'phonepe',
      orderId: merchantTransactionId,
      amountPaise,
      currency: 'INR',
      sandboxMode: env.phonepe.env === 'sandbox' || !env.isProduction,
      phonepePayload: {
        merchantId,
        merchantTransactionId,
        checksum,
        redirectUrl: payloadObj.redirectUrl,
      },
    };
  }

  // Razorpay
  const client = getRazorpayClient();
  if (client && !env.isTest) {
    const order = await client.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: params.receipt,
      notes: {
        bookingId: params.bookingId,
        customerId: params.customerId,
      },
    });
    return {
      gateway: 'razorpay',
      orderId: order.id,
      amountPaise: Number(order.amount),
      currency: order.currency,
      keyId: env.razorpay.keyId,
      sandboxMode: env.razorpay.keyId.startsWith('rzp_test_'),
    };
  }

  if (env.isProduction) {
    throw new AppError('Razorpay credentials are not configured on the server.', 503);
  }

  // Sandbox/Test deterministic order creation
  const sandboxOrderId = `order_sandbox_${crypto.randomBytes(6).toString('hex')}`;
  return {
    gateway: 'razorpay',
    orderId: sandboxOrderId,
    amountPaise,
    currency: 'INR',
    keyId: env.razorpay.keyId || 'rzp_test_sandbox',
    sandboxMode: true,
  };
};

export const computeRazorpaySignature = (orderId: string, paymentId: string): string => {
  const secret = getEffectiveRazorpaySecret();
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
};

export const verifyRazorpayPaymentSignature = (params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean => {
  if (!params.orderId || !params.paymentId || !params.signature) return false;
  const expected = computeRazorpaySignature(params.orderId, params.paymentId);
  const sigBuf = Buffer.from(params.signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
};

export const verifyRazorpayWebhookSignature = (rawBody: Buffer, signatureHeader: string): boolean => {
  const secret = env.razorpay.webhookSecret || (!env.isProduction ? 'local_connect_sandbox_webhook_secret' : '');
  if (!secret || !signatureHeader) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const sigBuf = Buffer.from(signatureHeader, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
};

export const verifyPhonePeSignature = (params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean => {
  const saltKey = env.phonepe.saltKey || '099eb0cd-02cf-4e2a-8aca-3e6c6aff0399';
  const saltIndex = env.phonepe.saltIndex || '1';
  const expected =
    crypto
      .createHash('sha256')
      .update(`${params.orderId}|${params.paymentId}|${saltKey}`)
      .digest('hex') + `###${saltIndex}`;
  const sigBuf = Buffer.from(params.signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
};

export const computePhonePeSandboxSignature = (orderId: string, paymentId: string): string => {
  const saltKey = env.phonepe.saltKey || '099eb0cd-02cf-4e2a-8aca-3e6c6aff0399';
  const saltIndex = env.phonepe.saltIndex || '1';
  return (
    crypto
      .createHash('sha256')
      .update(`${orderId}|${paymentId}|${saltKey}`)
      .digest('hex') + `###${saltIndex}`
  );
};

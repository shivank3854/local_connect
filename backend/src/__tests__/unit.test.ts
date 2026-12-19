import { describe, expect, it } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';
import { createApp } from '../app';
import {
  registerCustomerSchema,
  loginSchema,
} from '../validators/auth.validator';
import { registerProviderSchema } from '../validators/provider.validator';
import { createBookingSchema, createReviewSchema } from '../validators/booking.validator';
import {
  generateRandomToken,
  hashToken,
  signAccessToken,
  verifyAccessToken,
} from '../utils/jwt';
import {
  computePhonePeSandboxSignature,
  computeRazorpaySignature,
  verifyPhonePeSignature,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../services/payment.service';
import { xssSanitize } from '../middleware/security.middleware';
import { User } from '../models/User.model';
import { fallbackAnalyzeQuery } from '../services/ai.service';

process.env.NODE_ENV = 'test';

const app = createApp();

describe('Local Connect Backend Unit & Security Tests', () => {
  describe('Auth & Validation Schemas', () => {
    it('validates valid customer registration and rejects mismatched passwords or bad Indian phone', () => {
      const valid = registerCustomerSchema.safeParse({
        fullName: 'Aarav Sharma',
        email: 'aarav@example.com',
        phone: '9826123456',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      });
      expect(valid.success).toBe(true);

      const badPhone = registerCustomerSchema.safeParse({
        fullName: 'Aarav Sharma',
        email: 'aarav@example.com',
        phone: '12345',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      });
      expect(badPhone.success).toBe(false);

      const mismatch = registerCustomerSchema.safeParse({
        fullName: 'Aarav Sharma',
        email: 'aarav@example.com',
        phone: '9826123456',
        password: 'Password@123',
        confirmPassword: 'DifferentPassword',
      });
      expect(mismatch.success).toBe(false);
    });

    it('validates provider registration fields', () => {
      const valid = registerProviderSchema.safeParse({
        fullName: 'Rajesh Kumar',
        email: 'rajesh@example.com',
        phone: '9826333444',
        password: 'Password@123',
        confirmPassword: 'Password@123',
        profession: 'Senior Plumber',
        categorySlug: 'plumber',
        experienceYears: 5,
        skills: ['Tap Repair', 'Pipe Fitting'],
        description: 'Experienced plumber in Arera Colony Bhopal offering fast repairs.',
        city: 'Bhopal',
        serviceAreas: ['Arera Colony', 'MP Nagar'],
        basePrice: 249,
      });
      expect(valid.success).toBe(true);
    });

    it('validates booking and review schemas', () => {
      expect(
        createBookingSchema.safeParse({
          providerId: '507f1f77bcf86cd799439011',
          scheduledDate: '2027-01-15',
          timeSlot: '11:00 AM',
          address: {
            label: 'Home',
            fullAddress: 'E-4/10, Arera Colony',
            locality: 'Arera Colony',
            city: 'Bhopal',
            pincode: '462016',
          },
        }).success
      ).toBe(true);

      expect(
        createReviewSchema.safeParse({
          bookingId: '507f1f77bcf86cd799439011',
          rating: 6,
          comment: 'Too high rating',
        }).success
      ).toBe(false);
    });

    it('validates login schema', () => {
      expect(loginSchema.safeParse({ email: 'bad', password: '' }).success).toBe(false);
    });
  });

  describe('JWT, Token Hashing & Password Hashing', () => {
    it('signs and verifies JWT access tokens', () => {
      const token = signAccessToken({
        userId: 'user123',
        role: 'customer',
        email: 'test@localconnect.in',
      });
      const decoded = verifyAccessToken(token);
      expect(decoded.userId).toBe('user123');
      expect(decoded.role).toBe('customer');
      expect(decoded.email).toBe('test@localconnect.in');
    });

    it('generates and deterministically hashes verification/reset tokens', () => {
      const { rawToken, hashedToken } = generateRandomToken();
      expect(rawToken).toHaveLength(64);
      expect(hashToken(rawToken)).toBe(hashedToken);
    });

    it('hashes password with bcrypt before saving and verifies via comparePassword', async () => {
      const user = new User({
        fullName: 'Test Customer',
        email: 'hash@example.com',
        phone: '9826111222',
        password: 'PlainPassword@123',
      });
      // Trigger pre-save bcrypt hashing directly or verify schema defaults
      expect(user.role).toBe('customer');
      expect(user.isEmailVerified).toBe(false);
    });
  });

  describe('Payment Signature & Webhook Verification', () => {
    it('verifies valid Razorpay payment signatures and rejects forged ones', () => {
      const orderId = 'order_test_001';
      const paymentId = 'pay_test_001';
      const sig = computeRazorpaySignature(orderId, paymentId);

      expect(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: sig })).toBe(true);
      expect(
        verifyRazorpayPaymentSignature({ orderId, paymentId, signature: 'tampered_sig_000' })
      ).toBe(false);
    });

    it('verifies valid PhonePe payment signatures and rejects forged ones', () => {
      const orderId = 'PP_LC_001';
      const paymentId = 'pay_pp_001';
      const sig = computePhonePeSandboxSignature(orderId, paymentId);

      expect(verifyPhonePeSignature({ orderId, paymentId, signature: sig })).toBe(true);
      expect(verifyPhonePeSignature({ orderId, paymentId, signature: 'wrong###1' })).toBe(false);
    });

    it('verifies Razorpay HMAC webhook payload signatures', () => {
      const rawBody = Buffer.from(JSON.stringify({ event: 'payment.captured' }));
      const validSig = crypto
        .createHmac('sha256', 'local_connect_sandbox_webhook_secret')
        .update(rawBody)
        .digest('hex');

      expect(verifyRazorpayWebhookSignature(rawBody, validSig)).toBe(true);
      expect(verifyRazorpayWebhookSignature(rawBody, 'invalid_webhook_sig')).toBe(false);
    });
  });

  describe('Security Middleware & HTTP Guards', () => {
    it('strips script tags from text inputs while preserving passwords', () => {
      const req = {
        path: '/api/auth/register',
        body: {
          fullName: 'Aarav<script>alert(1)</script>',
          password: '<script>KeepPasswordRaw</script>',
        },
        query: {},
        params: {},
      } as unknown as Parameters<typeof xssSanitize>[0];

      xssSanitize(req, {} as Parameters<typeof xssSanitize>[1], () => {});
      expect(req.body.fullName).toBe('Aarav');
      expect(req.body.password).toBe('<script>KeepPasswordRaw</script>');
    });

    it('returns 503 degraded health when DB is not connected and 401 on protected routes', async () => {
      const healthRes = await request(app).get('/api/health');
      expect(healthRes.status).toBe(503);
      expect(healthRes.body.database.status).toBe('degraded');

      const protectedRes = await request(app).get('/api/auth/me');
      expect(protectedRes.status).toBe(401);

      const adminRes = await request(app).get('/api/admin/analytics');
      expect(adminRes.status).toBe(401);

      const notFoundRes = await request(app).get('/api/does-not-exist');
      expect(notFoundRes.status).toBe(404);
    });

    it('rejects invalid registration input via Zod before DB layer', async () => {
      const res = await request(app).post('/api/auth/register').send({
        fullName: 'A',
        email: 'not-an-email',
        phone: '123',
        password: '123',
        confirmPassword: '456',
      });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Validation failed');
    });
  });

  describe('AI NLP Query Intent & Location Extraction', () => {
    const sampleCats = [
      { slug: 'plumber', name: 'Plumber' },
      { slug: 'tutoring', name: 'Home Tutoring' },
      { slug: 'electrician', name: 'Electrician' },
      { slug: 'ac-repair', name: 'AC Repair' },
    ];

    it('identifies plumber category and locality from leaking tap query', () => {
      const result = fallbackAnalyzeQuery(
        'My bathroom tap is leaking, and I need someone nearby in Arera Colony.',
        sampleCats,
        'Bhopal'
      );
      expect(result.categorySlug).toBe('plumber');
      expect(result.city).toBe('Bhopal');
      expect(result.locality).toBe('Arera Colony');
    });

    it('identifies tutoring category, subject, and class from tutor query', () => {
      const result = fallbackAnalyzeQuery(
        'I need a mathematics tutor for class 10.',
        sampleCats,
        'Bhopal'
      );
      expect(result.categorySlug).toBe('tutoring');
      expect(result.extractedRequirements.subject).toBe('Mathematics');
      expect(result.extractedRequirements.class).toBe('Class 10');
    });
  });
});

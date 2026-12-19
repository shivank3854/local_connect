import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../app';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { seedCategoriesAndAdmin } from '../scripts/seed';
import { User } from '../models/User.model';
import { Admin } from '../models/Admin.model';
import { computeRazorpaySignature } from '../services/payment.service';

process.env.NODE_ENV = 'test';

let mongoServer: MongoMemoryServer | undefined;
const app = createApp();

describe('Local Connect End-to-End API Integration Tests', () => {
  beforeAll(async () => {
    if (process.env.TEST_MONGODB_URI) {
      await connectDatabase(process.env.TEST_MONGODB_URI);
    } else {
      mongoServer = await MongoMemoryServer.create();
      await connectDatabase(mongoServer.getUri());
    }
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    const collections = mongoose.connection.collections;
    for (const key of Object.keys(collections)) {
      await collections[key].deleteMany({});
    }
    await seedCategoriesAndAdmin();
  });

  const createAdminAndToken = async () => {
    const adminUser = await User.create({
      fullName: 'Test Admin',
      email: 'admin@localconnect.in',
      phone: '9826000001',
      password: 'AdminPassword123',
      role: 'admin',
      isEmailVerified: true,
    });
    await Admin.create({ userId: adminUser._id, provisionedBy: 'test' });
    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@localconnect.in',
      password: 'AdminPassword123',
    });
    return res.body.token as string;
  };

  it('GET /api/health returns healthy status when database is connected', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.database.status).toBe('up');
  });

  it('registers customer, logs in, prevents unauthorized admin access, and supports saved addresses', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      fullName: 'Aarav Sharma',
      email: 'aarav@example.com',
      phone: '9826123456',
      password: 'Password@123',
      confirmPassword: 'Password@123',
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.user.role).toBe('customer');
    expect(regRes.body.token).toBeTruthy();

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'aarav@example.com',
      password: 'Password@123',
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.token as string;

    // Customer cannot access admin analytics
    const adminAttempt = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${token}`);
    expect(adminAttempt.status).toBe(403);

    // Saved address creation
    const addrRes = await request(app)
      .post('/api/addresses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        label: 'Home',
        fullAddress: 'E-4/112, Arera Colony',
        locality: 'Arera Colony',
        city: 'Bhopal',
        pincode: '462016',
      });
    expect(addrRes.status).toBe(201);
    expect(addrRes.body.address.isDefault).toBe(true);
  });

  it('runs full provider onboarding, admin approval, discovery, booking, double-booking guard, payment verification, review & AI recommendation', async () => {
    const adminToken = await createAdminAndToken();

    // 1. Register Customer
    const custReg = await request(app).post('/api/auth/register').send({
      fullName: 'Priya Verma',
      email: 'priya@example.com',
      phone: '9826111222',
      password: 'Password@123',
      confirmPassword: 'Password@123',
    });
    const customerToken = custReg.body.token as string;

    // 2. Register Plumber Provider
    const provReg = await request(app).post('/api/providers/register').send({
      fullName: 'Rajesh Kumar',
      email: 'rajesh.plumber@example.com',
      phone: '9826333444',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      profession: 'Senior Plumber',
      categorySlug: 'plumber',
      experienceYears: 7,
      skills: ['Tap Leak Repair', 'Bathroom Fitting', 'Pipe Replacement'],
      description: 'Experienced plumber serving Arera Colony, MP Nagar and Kolar Road in Bhopal.',
      city: 'Bhopal',
      serviceAreas: ['Arera Colony', 'MP Nagar', 'Kolar Road'],
      basePrice: 299,
      pricingUnit: 'per visit',
    });
    expect(provReg.status).toBe(201);
    const providerId = provReg.body.provider._id as string;
    const providerToken = provReg.body.token as string;

    // Pending provider must NOT appear in public discovery
    const beforeApprovalSearch = await request(app).get('/api/providers?category=plumber&city=Bhopal');
    expect(beforeApprovalSearch.status).toBe(200);
    expect(beforeApprovalSearch.body.providers).toHaveLength(0);

    // 3. Admin approves provider
    const approveRes = await request(app)
      .patch(`/api/admin/providers/${providerId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.provider.verificationStatus).toBe('approved');

    // Now visible in search & filtering
    const afterApprovalSearch = await request(app).get(
      '/api/providers?category=plumber&city=Bhopal&locality=Arera%20Colony&maxPrice=400'
    );
    expect(afterApprovalSearch.status).toBe(200);
    expect(afterApprovalSearch.body.providers).toHaveLength(1);
    expect(afterApprovalSearch.body.providers[0].profession).toBe('Senior Plumber');

    // 4. AI Recommendation matches real DB provider
    const aiRes = await request(app).post('/api/ai/suggest').send({
      query: 'My bathroom tap is leaking in Arera Colony Bhopal',
    });
    expect(aiRes.status).toBe(200);
    expect(aiRes.body.analysis.categorySlug).toBe('plumber');
    expect(aiRes.body.recommendations).toHaveLength(1);
    expect(aiRes.body.recommendations[0].provider._id).toBe(providerId);

    // AI returns empty gracefully when no provider matches category
    const aiNoMatch = await request(app).post('/api/ai/suggest').send({
      query: 'I need a mathematics tutor for class 10 in Bhopal',
    });
    expect(aiNoMatch.status).toBe(200);
    expect(aiNoMatch.body.analysis.categorySlug).toBe('tutoring');
    expect(aiNoMatch.body.recommendations).toHaveLength(0);

    // 5. Create Booking
    const futureDate = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const bookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        providerId,
        scheduledDate: futureDate,
        timeSlot: '11:00 AM',
        address: {
          label: 'Home',
          fullAddress: 'Flat 204, Emerald Park, Arera Colony',
          locality: 'Arera Colony',
          city: 'Bhopal',
          pincode: '462016',
        },
        requirements: 'Bathroom sink tap leaking continuously.',
      });
    expect(bookingRes.status).toBe(201);
    const bookingId = bookingRes.body.booking._id as string;

    // Prevent double booking on same slot
    const doubleBookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        providerId,
        scheduledDate: futureDate,
        timeSlot: '11:00 AM',
        address: {
          label: 'Home',
          fullAddress: 'B-12, MP Nagar',
          locality: 'MP Nagar',
          city: 'Bhopal',
          pincode: '462011',
        },
      });
    expect(doubleBookRes.status).toBe(409);

    // 6. Provider accepts booking
    const acceptRes = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${providerToken}`)
      .send({ status: 'accepted', note: 'Will arrive on time.' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.booking.status).toBe('accepted');

    // 7. Payment order & signature verification
    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId });
    expect(orderRes.status).toBe(201);
    const orderId = orderRes.body.order.orderId as string;

    // Reject invalid signature
    const badVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        orderId,
        paymentId: 'pay_test_123',
        signature: 'forged_signature_value',
      });
    expect(badVerify.status).toBe(400);

    // Accept valid HMAC signature
    const validSig = computeRazorpaySignature(orderId, 'pay_test_valid_123');
    const goodVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        orderId,
        paymentId: 'pay_test_valid_123',
        signature: validSig,
        method: 'upi',
      });
    expect(goodVerify.status).toBe(200);
    expect(goodVerify.body.payment.status).toBe('captured');

    // 8. Provider completes booking
    const completeRes = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${providerToken}`)
      .send({ status: 'completed' });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.booking.status).toBe('completed');

    // 9. Customer submits review & prevents duplicate review
    const reviewRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        bookingId,
        rating: 5,
        comment: 'Fixed the tap quickly and neatly.',
      });
    expect(reviewRes.status).toBe(201);

    const dupReviewRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        bookingId,
        rating: 4,
        comment: 'Trying duplicate review.',
      });
    expect(dupReviewRes.status).toBe(409);

    // Provider profile dynamically reflects rating 5
    const provProfile = await request(app).get(`/api/providers/${providerId}`);
    expect(provProfile.body.provider.averageRating).toBe(5);
    expect(provProfile.body.provider.totalReviews).toBe(1);

    // 10. Webhook verification test
    const webhookPayload = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_wh_1', order_id: orderId, method: 'upi' } } },
    });
    const whSig = crypto
      .createHmac('sha256', 'local_connect_sandbox_webhook_secret')
      .update(Buffer.from(webhookPayload))
      .digest('hex');

    const whRes = await request(app)
      .post('/api/payments/webhook/razorpay')
      .set('Content-Type', 'application/json')
      .set('X-Razorpay-Signature', whSig)
      .send(webhookPayload);
    expect(whRes.status).toBe(200);

    // 11. Admin analytics reflects real counts
    const analyticsRes = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.analytics.totalCustomers).toBe(1);
    expect(analyticsRes.body.analytics.approvedProviders).toBe(1);
    expect(analyticsRes.body.analytics.totalBookings).toBe(1);
    expect(analyticsRes.body.analytics.totalRevenue).toBe(299);
  });

  it('allows customer to cancel a pending booking', async () => {
    const adminToken = await createAdminAndToken();
    const custReg = await request(app).post('/api/auth/register').send({
      fullName: 'Neha Singh',
      email: 'neha@example.com',
      phone: '9826555666',
      password: 'Password@123',
      confirmPassword: 'Password@123',
    });
    const provReg = await request(app).post('/api/providers/register').send({
      fullName: 'Vikram Joshi',
      email: 'vikram@example.com',
      phone: '9826777888',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      profession: 'Home Electrician',
      categorySlug: 'electrician',
      experienceYears: 5,
      skills: ['Wiring', 'Fan Repair'],
      description: 'Certified electrician in Bhopal for home repairs and wiring.',
      city: 'Bhopal',
      serviceAreas: ['Kolar Road'],
      basePrice: 199,
    });
    await request(app)
      .patch(`/api/admin/providers/${provReg.body.provider._id}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved' });

    const futureDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${custReg.body.token}`)
      .send({
        providerId: provReg.body.provider._id,
        scheduledDate: futureDate,
        timeSlot: '09:00 AM',
        address: {
          label: 'Home',
          fullAddress: '14 Kolar Road',
          locality: 'Kolar Road',
          city: 'Bhopal',
          pincode: '462042',
        },
      });
    expect(bookRes.status).toBe(201);

    const cancelRes = await request(app)
      .patch(`/api/bookings/${bookRes.body.booking._id}/status`)
      .set('Authorization', `Bearer ${custReg.body.token}`)
      .send({ status: 'cancelled', note: 'Rescheduling for next week' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('cancelled');
  });
});

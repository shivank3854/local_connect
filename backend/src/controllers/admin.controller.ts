import { Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { User } from '../models/User.model';
import { Provider } from '../models/Provider.model';
import { ServiceCategory } from '../models/ServiceCategory.model';
import { Booking } from '../models/Booking.model';
import { Payment } from '../models/Payment.model';
import { Review } from '../models/Review.model';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { createNotification } from '../services/notification.service';
import { sendEmail } from '../services/email.service';
import { recalculateProviderRating } from './review.controller';

export const reviewProviderSchema = z.object({
  status: z.enum(['approved', 'rejected', 'suspended', 'pending']),
  reason: z.string().trim().max(400).optional().default(''),
});

export const suspendUserSchema = z.object({
  isSuspended: z.boolean(),
  reason: z.string().trim().max(300).optional().default(''),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  nameHi: z.string().trim().optional().default(''),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens'),
  description: z.string().trim().min(5).max(300),
  icon: z.string().trim().default('Wrench'),
  startingPrice: z.coerce.number().min(0).default(199),
  isPopular: z.boolean().optional().default(true),
  isActive: z.boolean().optional().default(true),
  displayOrder: z.coerce.number().optional().default(0),
});

export const moderateReviewSchema = z.object({
  isHiddenByAdmin: z.boolean(),
  moderationNote: z.string().trim().max(300).optional().default(''),
});

export const getAdminAnalytics = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
  const [
    totalCustomers,
    totalProviders,
    pendingProviders,
    approvedProviders,
    totalBookings,
    bookingBreakdown,
    revenueAgg,
    recentBookings,
    categoryStats,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Provider.countDocuments(),
    Provider.countDocuments({ verificationStatus: 'pending' }),
    Provider.countDocuments({ verificationStatus: 'approved' }),
    Booking.countDocuments(),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Payment.aggregate([
      { $match: { status: 'captured' } },
      { $group: { _id: null, totalRevenue: { $sum: '$amount' }, totalTransactions: { $sum: 1 } } },
    ]),
    Booking.find()
      .populate('customerId', 'fullName email')
      .populate({
        path: 'providerId',
        select: 'profession city userId',
        populate: { path: 'userId', select: 'fullName' },
      })
      .sort({ createdAt: -1 })
      .limit(10),
    Booking.aggregate([
      {
        $lookup: {
          from: 'servicecategories',
          localField: 'categoryId',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$category.name',
          bookings: { $sum: 1 },
          revenue: { $sum: '$finalPrice' },
        },
      },
      { $sort: { bookings: -1 } },
      { $limit: 8 },
    ]),
  ]);

  const totalRevenue = revenueAgg.length > 0 ? revenueAgg[0].totalRevenue : 0;
  const totalTransactions = revenueAgg.length > 0 ? revenueAgg[0].totalTransactions : 0;

  res.json({
    success: true,
    analytics: {
      totalCustomers,
      totalProviders,
      pendingProviders,
      approvedProviders,
      totalBookings,
      totalRevenue,
      totalTransactions,
      bookingBreakdown,
      categoryStats,
      recentBookings,
    },
  });
});

export const listAdminUsers = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const role = req.query.role ? String(req.query.role) : undefined;
  const search = req.query.search ? String(req.query.search).trim() : '';

  const filter: Record<string, unknown> = {};
  if (role && role !== 'all') filter.role = role;
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, users });
});

export const toggleUserSuspension = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const { isSuspended, reason } = req.body;
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      throw new AppError('User not found.', 404);
    }
    if (targetUser.role === 'admin') {
      throw new AppError('Administrator accounts cannot be suspended here.', 403);
    }

    targetUser.isSuspended = isSuspended;
    targetUser.suspensionReason = isSuspended ? reason || 'Suspended by administrator' : '';
    await targetUser.save();

    if (targetUser.role === 'provider') {
      await Provider.findOneAndUpdate(
        { userId: targetUser._id },
        { verificationStatus: isSuspended ? 'suspended' : 'approved' }
      );
    }

    await createNotification({
      userId: targetUser._id,
      title: isSuspended ? 'Account Suspended' : 'Account Reinstated',
      message: isSuspended
        ? `Your Local Connect account has been suspended${reason ? `: ${reason}` : '.'}`
        : 'Your Local Connect account has been reinstated by the administrator.',
      type: 'system',
    });

    res.json({
      success: true,
      message: isSuspended ? 'Account suspended.' : 'Account reinstated.',
      user: targetUser,
    });
  }
);

export const listAdminProviders = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const status = req.query.status ? String(req.query.status) : undefined;
  const filter: Record<string, unknown> = {};
  if (status && status !== 'all') {
    filter.verificationStatus = status;
  }

  const providers = await Provider.find(filter)
    .populate('userId', 'fullName email phone profileImage isSuspended isEmailVerified')
    .populate('categoryId', 'name slug')
    .sort({ createdAt: -1 })
    .limit(100);

  res.json({ success: true, providers });
});

export const reviewProviderApplication = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const { status, reason } = req.body;
    const provider = await Provider.findById(req.params.id).populate('userId', 'fullName email');

    if (!provider) {
      throw new AppError('Provider not found.', 404);
    }

    provider.verificationStatus = status;
    provider.rejectionReason = status === 'rejected' || status === 'suspended' ? reason : '';
    if (status === 'approved') {
      provider.approvedAt = new Date();
      provider.approvedBy = req.user!._id as mongoose.Types.ObjectId;
    }
    await provider.save();

    const owner = provider.userId as unknown as {
      _id: mongoose.Types.ObjectId;
      fullName: string;
      email: string;
    };

    if (owner) {
      const titleMap: Record<string, string> = {
        approved: 'Provider Profile Approved!',
        rejected: 'Provider Application Needs Updates',
        suspended: 'Provider Account Suspended',
        pending: 'Provider Profile Under Review',
      };
      const msg =
        status === 'approved'
          ? 'Congratulations! Your provider profile is now live and visible to customers on Local Connect.'
          : `Your provider status was updated to "${status}"${reason ? `. Reason: ${reason}` : '.'}`;

      await createNotification({
        userId: owner._id,
        title: titleMap[status] || 'Application Status Updated',
        message: msg,
        type: 'provider_status',
        actionUrl: '/provider/dashboard',
      });

      await sendEmail({
        to: owner.email,
        subject: `${titleMap[status] || 'Provider Update'} - Local Connect`,
        text: `Hello ${owner.fullName}, ${msg}`,
        html: `<p>Hello ${owner.fullName},</p><p>${msg}</p>`,
      });
    }

    res.json({
      success: true,
      message: `Provider application ${status}.`,
      provider,
    });
  }
);

export const createCategory = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const category = await ServiceCategory.create(req.body);
  res.status(201).json({ success: true, message: 'Category created.', category });
});

export const updateCategory = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const category = await ServiceCategory.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!category) {
    throw new AppError('Category not found.', 404);
  }
  res.json({ success: true, message: 'Category updated.', category });
});

export const deleteCategory = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const inUse = await Provider.countDocuments({ categoryId: req.params.id });
  if (inUse > 0) {
    const category = await ServiceCategory.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    res.json({
      success: true,
      message: 'Category has active providers, so it was deactivated instead of deleted.',
      category,
    });
    return;
  }

  const deleted = await ServiceCategory.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new AppError('Category not found.', 404);
  }
  res.json({ success: true, message: 'Category deleted.' });
});

export const listAdminBookings = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const status = req.query.status ? String(req.query.status) : undefined;
  const filter: Record<string, unknown> = {};
  if (status && status !== 'all') filter.status = status;

  const bookings = await Booking.find(filter)
    .populate('customerId', 'fullName email phone')
    .populate({
      path: 'providerId',
      select: 'profession city userId',
      populate: { path: 'userId', select: 'fullName phone' },
    })
    .sort({ createdAt: -1 })
    .limit(100);

  res.json({ success: true, bookings });
});

export const listAdminPayments = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
  const payments = await Payment.find()
    .populate('customerId', 'fullName email')
    .populate('bookingId', 'bookingCode serviceTitle scheduledDate status')
    .sort({ createdAt: -1 })
    .limit(100);

  res.json({ success: true, payments });
});

export const listAdminReviews = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
  const reviews = await Review.find()
    .populate('customerId', 'fullName email')
    .populate({
      path: 'providerId',
      select: 'profession city userId',
      populate: { path: 'userId', select: 'fullName' },
    })
    .sort({ createdAt: -1 })
    .limit(100);

  res.json({ success: true, reviews });
});

export const moderateReview = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { isHiddenByAdmin, moderationNote } = req.body;
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { isHiddenByAdmin, moderationNote },
    { new: true }
  );

  if (!review) {
    throw new AppError('Review not found.', 404);
  }

  await recalculateProviderRating(review.providerId);

  res.json({
    success: true,
    message: isHiddenByAdmin ? 'Review hidden from public display.' : 'Review restored.',
    review,
  });
});

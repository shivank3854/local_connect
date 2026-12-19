import { Response } from 'express';
import mongoose from 'mongoose';
import { Review } from '../models/Review.model';
import { Booking } from '../models/Booking.model';
import { Provider } from '../models/Provider.model';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { createNotification } from '../services/notification.service';

export const recalculateProviderRating = async (providerId: mongoose.Types.ObjectId) => {
  const stats = await Review.aggregate([
    { $match: { providerId, isHiddenByAdmin: false } },
    {
      $group: {
        _id: '$providerId',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const averageRating = stats.length > 0 ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const totalReviews = stats.length > 0 ? stats[0].count : 0;

  await Provider.findByIdAndUpdate(providerId, {
    averageRating,
    totalReviews,
  });
};

export const createReview = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const customer = req.user!;
  const { bookingId, rating, comment, images } = req.body;

  if (!mongoose.isValidObjectId(bookingId)) {
    throw new AppError('Invalid booking ID.', 400);
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError('Booking not found.', 404);
  }

  if (String(booking.customerId) !== String(customer._id)) {
    throw new AppError('You can only review your own completed bookings.', 403);
  }

  if (booking.status !== 'completed') {
    throw new AppError('You can submit a review only after the booking is completed.', 400);
  }

  const existing = await Review.findOne({ bookingId: booking._id });
  if (existing || booking.hasReview) {
    throw new AppError('A review has already been submitted for this booking.', 409);
  }

  const review = await Review.create({
    bookingId: booking._id,
    customerId: customer._id,
    providerId: booking.providerId,
    rating,
    comment,
    images: images || [],
  });

  booking.hasReview = true;
  await booking.save();

  await recalculateProviderRating(booking.providerId);

  const provider = await Provider.findById(booking.providerId);
  if (provider) {
    await createNotification({
      userId: provider.userId,
      title: 'New Customer Review',
      message: `${customer.fullName} rated your service ${rating}/5 stars.`,
      type: 'review',
      relatedBookingId: booking._id as mongoose.Types.ObjectId,
      actionUrl: '/provider/dashboard',
    });
  }

  res.status(201).json({
    success: true,
    message: 'Thank you for your review!',
    review,
  });
});

export const getProviderReviews = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { providerId } = req.params;
  if (!mongoose.isValidObjectId(providerId)) {
    throw new AppError('Invalid provider ID.', 400);
  }

  const reviews = await Review.find({
    providerId,
    isHiddenByAdmin: false,
  })
    .populate('customerId', 'fullName profileImage')
    .sort({ createdAt: -1 });

  res.json({ success: true, reviews });
});

export const getMyReviews = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const reviews = await Review.find({ customerId: req.user!._id })
    .populate({
      path: 'providerId',
      select: 'profession city userId',
      populate: { path: 'userId', select: 'fullName profileImage' },
    })
    .sort({ createdAt: -1 });

  res.json({ success: true, reviews });
});

export const getPublicTestimonials = asyncHandler(
  async (_req: AuthenticatedRequest, res: Response) => {
    const reviews = await Review.find({
      isHiddenByAdmin: false,
      rating: { $gte: 4 },
    })
      .populate('customerId', 'fullName profileImage')
      .populate({
        path: 'providerId',
        select: 'profession city userId',
        populate: { path: 'userId', select: 'fullName' },
      })
      .sort({ createdAt: -1 })
      .limit(6);

    res.json({ success: true, testimonials: reviews });
  }
);

export const replyToReview = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { reply } = req.body;

  const provider = await Provider.findOne({ userId: req.user!._id });
  if (!provider) {
    throw new AppError('Provider profile not found.', 404);
  }

  const review = await Review.findOne({ _id: id, providerId: provider._id });
  if (!review) {
    throw new AppError('Review not found for your profile.', 404);
  }

  review.providerReply = reply;
  review.providerRepliedAt = new Date();
  await review.save();

  res.json({
    success: true,
    message: 'Reply posted.',
    review,
  });
});

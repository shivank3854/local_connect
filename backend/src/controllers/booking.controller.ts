import { Response } from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { Booking, BookingStatus } from '../models/Booking.model';
import { Provider } from '../models/Provider.model';
import { Service } from '../models/Service.model';
import { Address } from '../models/Address.model';
import { User } from '../models/User.model';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { createNotification } from '../services/notification.service';
import { sendBookingEmail } from '../services/email.service';

const ACTIVE_SLOT_STATUSES: BookingStatus[] = ['pending', 'accepted', 'confirmed', 'in_progress'];

const generateBookingCode = (): string => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `LC-${datePart}-${randPart}`;
};

export const getProviderSlotAvailability = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const { providerId } = req.params;
    const date = String(req.query.date || '');

    if (!mongoose.isValidObjectId(providerId)) {
      throw new AppError('Invalid provider ID.', 400);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new AppError('Please provide date in YYYY-MM-DD format.', 400);
    }

    const provider = await Provider.findById(providerId).select('availability isAvailable verificationStatus');
    if (!provider || provider.verificationStatus !== 'approved') {
      throw new AppError('Provider not found.', 404);
    }

    const existingBookings = await Booking.find({
      providerId: provider._id,
      scheduledDate: date,
      status: { $in: ACTIVE_SLOT_STATUSES },
    })
      .select('timeSlot')
      .lean();

    const bookedSlots = existingBookings.map((b) => b.timeSlot);
    const availableSlots = (provider.availability?.slots || []).filter(
      (slot) => !bookedSlots.includes(slot)
    );

    res.json({
      success: true,
      date,
      isAvailable: provider.isAvailable,
      configuredDays: provider.availability?.days || [],
      configuredSlots: provider.availability?.slots || [],
      bookedSlots,
      availableSlots,
    });
  }
);

export const createBooking = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const customer = req.user!;
  const { providerId, serviceId, scheduledDate, timeSlot, addressId, address, requirements } =
    req.body;

  if (!mongoose.isValidObjectId(providerId)) {
    throw new AppError('Invalid provider ID.', 400);
  }

  const provider = await Provider.findById(providerId).populate('userId', 'fullName email phone');
  if (!provider || provider.verificationStatus !== 'approved') {
    throw new AppError('Selected service provider is not available.', 404);
  }

  if (!provider.isAvailable) {
    throw new AppError('This provider is currently not accepting new bookings.', 400);
  }

  const providerUser = provider.userId as unknown as {
    _id: mongoose.Types.ObjectId;
    fullName: string;
    email: string;
  };

  if (String(providerUser._id) === String(customer._id)) {
    throw new AppError('You cannot book your own provider profile.', 400);
  }

  // Validate date is today or future
  const todayStr = new Date().toISOString().slice(0, 10);
  if (scheduledDate < todayStr) {
    throw new AppError('Cannot book a service for a past date.', 400);
  }

  // Resolve address
  let addressSnapshot;
  if (addressId) {
    const savedAddress = await Address.findOne({ _id: addressId, userId: customer._id });
    if (!savedAddress) {
      throw new AppError('Saved address not found.', 404);
    }
    addressSnapshot = {
      label: savedAddress.label,
      fullAddress: savedAddress.fullAddress,
      landmark: savedAddress.landmark || '',
      locality: savedAddress.locality,
      city: savedAddress.city,
      pincode: savedAddress.pincode,
    };
  } else if (address) {
    addressSnapshot = address;
  } else {
    throw new AppError('Please provide a service address.', 400);
  }

  // Resolve service & pricing
  let serviceTitle = provider.profession;
  let estimatedPrice = provider.basePrice;
  let resolvedServiceId: mongoose.Types.ObjectId | undefined;

  if (serviceId) {
    if (!mongoose.isValidObjectId(serviceId)) {
      throw new AppError('Invalid service ID.', 400);
    }
    const service = await Service.findOne({
      _id: serviceId,
      providerId: provider._id,
      isActive: true,
    });
    if (!service) {
      throw new AppError('Selected service option not found for this provider.', 404);
    }
    serviceTitle = service.title;
    estimatedPrice = service.price;
    resolvedServiceId = service._id as mongoose.Types.ObjectId;
  }

  // Check double booking
  const conflict = await Booking.findOne({
    providerId: provider._id,
    scheduledDate,
    timeSlot,
    status: { $in: ACTIVE_SLOT_STATUSES },
  });
  if (conflict) {
    throw new AppError(
      'This time slot is already booked for the selected date. Please choose another slot.',
      409
    );
  }

  const booking = await Booking.create({
    bookingCode: generateBookingCode(),
    customerId: customer._id,
    providerId: provider._id,
    serviceId: resolvedServiceId,
    categoryId: provider.categoryId,
    serviceTitle,
    scheduledDate,
    timeSlot,
    addressSnapshot,
    requirements: requirements || '',
    estimatedPrice,
    finalPrice: estimatedPrice,
    status: 'pending',
    paymentStatus: 'unpaid',
    statusHistory: [
      {
        status: 'pending',
        changedAt: new Date(),
        note: 'Booking created by customer',
      },
    ],
  });

  await Provider.findByIdAndUpdate(provider._id, { $inc: { totalBookings: 1 } });

  await Promise.all([
    createNotification({
      userId: providerUser._id,
      title: 'New Booking Request',
      message: `${customer.fullName} requested ${serviceTitle} on ${scheduledDate} at ${timeSlot} (${addressSnapshot.locality}).`,
      type: 'booking',
      relatedBookingId: booking._id as mongoose.Types.ObjectId,
      actionUrl: '/provider/dashboard',
    }),
    createNotification({
      userId: customer._id,
      title: 'Booking Requested',
      message: `Your booking ${booking.bookingCode} with ${providerUser.fullName} is pending confirmation.`,
      type: 'booking',
      relatedBookingId: booking._id as mongoose.Types.ObjectId,
      actionUrl: '/dashboard',
    }),
    sendBookingEmail({
      to: providerUser.email,
      recipientName: providerUser.fullName,
      subject: `New Booking Request (${booking.bookingCode}) - Local Connect`,
      headline: 'You have a new service booking request!',
      body: `${customer.fullName} booked ${serviceTitle} for ${scheduledDate} at ${timeSlot} in ${addressSnapshot.locality}, ${addressSnapshot.city}.`,
      bookingCode: booking.bookingCode,
    }),
    sendBookingEmail({
      to: customer.email,
      recipientName: customer.fullName,
      subject: `Booking Confirmation (${booking.bookingCode}) - Local Connect`,
      headline: 'Your service booking request has been placed',
      body: `We have notified ${providerUser.fullName} for ${serviceTitle} on ${scheduledDate} at ${timeSlot}. Estimated fee: ₹${estimatedPrice}.`,
      bookingCode: booking.bookingCode,
    }),
  ]);

  res.status(201).json({
    success: true,
    message: 'Booking created successfully.',
    booking,
  });
});

export const listMyBookings = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const status = req.query.status ? String(req.query.status) : undefined;
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '20'), 10) || 20));

  const filter: Record<string, unknown> = {};
  if (status && status !== 'all') {
    filter.status = status;
  }

  if (user.role === 'provider') {
    const provider = await Provider.findOne({ userId: user._id });
    if (!provider) {
      throw new AppError('Provider profile not found.', 404);
    }
    filter.providerId = provider._id;
  } else {
    filter.customerId = user._id;
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('customerId', 'fullName phone email profileImage')
      .populate({
        path: 'providerId',
        select: 'profession city basePrice pricingUnit userId averageRating',
        populate: { path: 'userId', select: 'fullName phone profileImage' },
      })
      .populate('categoryId', 'name slug')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  res.json({
    success: true,
    bookings,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

export const getBookingById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid booking ID.', 400);
  }

  const booking = await Booking.findById(id)
    .populate('customerId', 'fullName phone email profileImage')
    .populate({
      path: 'providerId',
      select: 'profession city basePrice pricingUnit userId averageRating',
      populate: { path: 'userId', select: 'fullName phone email profileImage' },
    })
    .populate('categoryId', 'name slug')
    .populate('paymentId');

  if (!booking) {
    throw new AppError('Booking not found.', 404);
  }

  const user = req.user!;
  const isCustomer = String((booking.customerId as unknown as { _id: string })._id) === String(user._id);
  const providerDoc = booking.providerId as unknown as { userId?: { _id: string } };
  const isProvider = providerDoc?.userId && String(providerDoc.userId._id) === String(user._id);

  if (!isCustomer && !isProvider && user.role !== 'admin') {
    throw new AppError('You are not authorized to view this booking.', 403);
  }

  res.json({ success: true, booking });
});

export const updateBookingStatus = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { status: nextStatus, note } = req.body as { status: BookingStatus; note?: string };
    const user = req.user!;

    if (!mongoose.isValidObjectId(id)) {
      throw new AppError('Invalid booking ID.', 400);
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }

    const provider = await Provider.findById(booking.providerId);
    const isCustomer = String(booking.customerId) === String(user._id);
    const isProvider = provider && String(provider.userId) === String(user._id);
    const isAdmin = user.role === 'admin';

    if (!isCustomer && !isProvider && !isAdmin) {
      throw new AppError('Not authorized to modify this booking.', 403);
    }

    // Role & transition enforcement
    const providerAllowed: Record<BookingStatus, BookingStatus[]> = {
      pending: ['accepted', 'rejected'],
      accepted: ['confirmed', 'in_progress', 'completed', 'cancelled'],
      confirmed: ['in_progress', 'completed', 'cancelled'],
      in_progress: ['completed', 'cancelled'],
      rejected: [],
      completed: [],
      cancelled: [],
    };

    if (isCustomer && !isAdmin) {
      if (nextStatus !== 'cancelled') {
        throw new AppError('Customers can only cancel eligible bookings.', 403);
      }
      if (!['pending', 'accepted', 'confirmed'].includes(booking.status)) {
        throw new AppError(`Cannot cancel a booking that is already ${booking.status}.`, 400);
      }
    } else if (isProvider && !isAdmin) {
      const allowed = providerAllowed[booking.status] || [];
      if (!allowed.includes(nextStatus)) {
        throw new AppError(
          `Cannot transition booking from "${booking.status}" to "${nextStatus}".`,
          400
        );
      }
    }

    booking.status = nextStatus;
    if (nextStatus === 'cancelled') {
      booking.cancellationReason = note || 'Cancelled';
      booking.cancelledBy = isAdmin ? 'admin' : isProvider ? 'provider' : 'customer';
    } else if (note) {
      booking.providerNote = note;
    }

    booking.statusHistory.push({
      status: nextStatus,
      changedAt: new Date(),
      note: note || `Status updated to ${nextStatus}`,
    });

    await booking.save();

    if (nextStatus === 'completed' && provider) {
      provider.completedBookings += 1;
      await provider.save();
    }

    const [customerUser, providerUser] = await Promise.all([
      User.findById(booking.customerId),
      provider ? User.findById(provider.userId) : null,
    ]);

    const statusLabelMap: Record<BookingStatus, string> = {
      pending: 'Pending',
      accepted: 'Accepted',
      rejected: 'Rejected',
      confirmed: 'Confirmed',
      in_progress: 'In Progress',
      completed: 'Completed',
      cancelled: 'Cancelled',
    };

    const label = statusLabelMap[nextStatus];

    if (customerUser) {
      await createNotification({
        userId: customerUser._id,
        title: `Booking ${label}`,
        message: `Booking ${booking.bookingCode} (${booking.serviceTitle}) is now ${label}.${
          note ? ` Note: ${note}` : ''
        }`,
        type: 'booking',
        relatedBookingId: booking._id as mongoose.Types.ObjectId,
        actionUrl: '/dashboard',
      });
      await sendBookingEmail({
        to: customerUser.email,
        recipientName: customerUser.fullName,
        subject: `Booking ${label} (${booking.bookingCode}) - Local Connect`,
        headline: `Your booking is ${label}`,
        body: `Your booking for ${booking.serviceTitle} on ${booking.scheduledDate} at ${booking.timeSlot} has been updated to ${label}.`,
        bookingCode: booking.bookingCode,
      });
    }

    if (providerUser && isCustomer) {
      await createNotification({
        userId: providerUser._id,
        title: `Booking ${label}`,
        message: `Customer updated booking ${booking.bookingCode} to ${label}.`,
        type: 'booking',
        relatedBookingId: booking._id as mongoose.Types.ObjectId,
        actionUrl: '/provider/dashboard',
      });
    }

    res.json({
      success: true,
      message: `Booking status updated to ${label}.`,
      booking,
    });
  }
);

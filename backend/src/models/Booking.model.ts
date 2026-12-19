import mongoose, { Document, Schema } from 'mongoose';

export type BookingStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type BookingPaymentStatus = 'unpaid' | 'pending' | 'paid' | 'refunded' | 'failed';

export interface IBooking extends Document {
  bookingCode: string;
  customerId: mongoose.Types.ObjectId;
  providerId: mongoose.Types.ObjectId;
  serviceId?: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;
  serviceTitle: string;
  scheduledDate: string; // YYYY-MM-DD
  timeSlot: string;
  addressSnapshot: {
    label: string;
    fullAddress: string;
    landmark?: string;
    locality: string;
    city: string;
    pincode: string;
  };
  requirements?: string;
  estimatedPrice: number;
  finalPrice: number;
  status: BookingStatus;
  paymentStatus: BookingPaymentStatus;
  paymentId?: mongoose.Types.ObjectId;
  cancellationReason?: string;
  cancelledBy?: 'customer' | 'provider' | 'admin';
  providerNote?: string;
  hasReview: boolean;
  statusHistory: Array<{
    status: BookingStatus;
    changedAt: Date;
    note?: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    providerId: {
      type: Schema.Types.ObjectId,
      ref: 'Provider',
      required: true,
      index: true,
    },
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: 'Service',
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'ServiceCategory',
      required: true,
    },
    serviceTitle: {
      type: String,
      required: true,
      trim: true,
    },
    scheduledDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
      index: true,
    },
    timeSlot: {
      type: String,
      required: true,
      trim: true,
    },
    addressSnapshot: {
      label: { type: String, default: 'Home' },
      fullAddress: { type: String, required: true },
      landmark: { type: String, default: '' },
      locality: { type: String, required: true },
      city: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    requirements: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    estimatedPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    finalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'confirmed', 'in_progress', 'completed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'pending', 'paid', 'refunded', 'failed'],
      default: 'unpaid',
      index: true,
    },
    paymentId: {
      type: Schema.Types.ObjectId,
      ref: 'Payment',
    },
    cancellationReason: {
      type: String,
      default: '',
    },
    cancelledBy: {
      type: String,
      enum: ['customer', 'provider', 'admin'],
    },
    providerNote: {
      type: String,
      default: '',
    },
    hasReview: {
      type: Boolean,
      default: false,
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        changedAt: { type: Date, default: Date.now },
        note: { type: String },
      },
    ],
  },
  { timestamps: true }
);

// Prevent double booking an active slot for the same provider
bookingSchema.index(
  { providerId: 1, scheduledDate: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['pending', 'accepted', 'confirmed', 'in_progress'] },
    },
  }
);

export const Booking = mongoose.model<IBooking>('Booking', bookingSchema);

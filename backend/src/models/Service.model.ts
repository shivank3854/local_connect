import mongoose, { Document, Schema } from 'mongoose';

export interface IService extends Document {
  providerId: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  price: number;
  pricingUnit: string;
  estimatedDurationMins: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const serviceSchema = new Schema<IService>(
  {
    providerId: {
      type: Schema.Types.ObjectId,
      ref: 'Provider',
      required: true,
      index: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'ServiceCategory',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Service title is required'],
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    price: {
      type: Number,
      required: [true, 'Service price is required'],
      min: [50, 'Minimum service price is ₹50'],
    },
    pricingUnit: {
      type: String,
      enum: ['per visit', 'per hour', 'per job', 'per session', 'per day'],
      default: 'per job',
    },
    estimatedDurationMins: {
      type: Number,
      default: 60,
      min: 15,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

export const Service = mongoose.model<IService>('Service', serviceSchema);

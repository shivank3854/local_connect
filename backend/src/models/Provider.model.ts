import mongoose, { Document, Schema } from 'mongoose';

export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface IProvider extends Document {
  userId: mongoose.Types.ObjectId;
  profession: string;
  categoryId: mongoose.Types.ObjectId;
  categorySlug: string;
  experienceYears: number;
  skills: string[];
  description: string;
  city: string;
  serviceAreas: string[];
  basePrice: number;
  pricingUnit: string;
  availability: {
    days: string[];
    slots: string[];
  };
  isAvailable: boolean;
  profileImage: string;
  portfolioImages: string[];
  verificationDocuments: Array<{
    docType: string;
    docNumberMasked?: string;
    url: string;
  }>;
  verificationStatus: VerificationStatus;
  rejectionReason?: string;
  approvedAt?: Date;
  approvedBy?: mongoose.Types.ObjectId;
  averageRating: number;
  totalReviews: number;
  totalBookings: number;
  completedBookings: number;
  totalEarnings: number;
  createdAt: Date;
  updatedAt: Date;
}

const providerSchema = new Schema<IProvider>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    profession: {
      type: String,
      required: [true, 'Profession title is required'],
      trim: true,
      maxlength: 100,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'ServiceCategory',
      required: [true, 'Service category is required'],
      index: true,
    },
    categorySlug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    experienceYears: {
      type: Number,
      required: true,
      min: [0, 'Experience cannot be negative'],
      max: [60, 'Experience seems invalid'],
      default: 1,
    },
    skills: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      required: [true, 'Service description is required'],
      trim: true,
      maxlength: 1500,
    },
    city: {
      type: String,
      required: [true, 'Service city is required'],
      trim: true,
      default: 'Bhopal',
      index: true,
    },
    serviceAreas: {
      type: [String],
      required: [true, 'At least one service area is required'],
      validate: {
        validator: (arr: string[]) => Array.isArray(arr) && arr.length > 0,
        message: 'Provide at least one service locality/area',
      },
    },
    basePrice: {
      type: Number,
      required: [true, 'Base price is required'],
      min: [50, 'Minimum base price is ₹50'],
      index: true,
    },
    pricingUnit: {
      type: String,
      enum: ['per visit', 'per hour', 'per job', 'per session', 'per day'],
      default: 'per visit',
    },
    availability: {
      days: {
        type: [String],
        default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      },
      slots: {
        type: [String],
        default: ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM', '06:00 PM'],
      },
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    profileImage: {
      type: String,
      default: '',
    },
    portfolioImages: {
      type: [String],
      default: [],
    },
    verificationDocuments: [
      {
        docType: { type: String, required: true, trim: true },
        docNumberMasked: { type: String, trim: true, default: '' },
        url: { type: String, required: true },
      },
    ],
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
      index: true,
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    approvedAt: {
      type: Date,
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      index: true,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalBookings: {
      type: Number,
      default: 0,
      min: 0,
    },
    completedBookings: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalEarnings: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

providerSchema.index({ city: 1, categorySlug: 1, verificationStatus: 1, isAvailable: 1 });
providerSchema.index({ serviceAreas: 1 });
providerSchema.index({
  profession: 'text',
  description: 'text',
  skills: 'text',
  city: 'text',
  serviceAreas: 'text',
});

export const Provider = mongoose.model<IProvider>('Provider', providerSchema);

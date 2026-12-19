import mongoose, { Document, Schema } from 'mongoose';

export interface IAdmin extends Document {
  userId: mongoose.Types.ObjectId;
  permissions: string[];
  department: string;
  lastLoginAt?: Date;
  provisionedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const adminSchema = new Schema<IAdmin>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    permissions: {
      type: [String],
      default: [
        'manage_users',
        'manage_providers',
        'manage_categories',
        'manage_bookings',
        'manage_payments',
        'moderate_reviews',
        'view_analytics',
      ],
    },
    department: {
      type: String,
      default: 'Platform Operations',
    },
    lastLoginAt: {
      type: Date,
    },
    provisionedBy: {
      type: String,
      default: 'secure-seed',
    },
  },
  { timestamps: true }
);

export const Admin = mongoose.model<IAdmin>('Admin', adminSchema);

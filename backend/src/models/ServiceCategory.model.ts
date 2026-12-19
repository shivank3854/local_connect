import mongoose, { Document, Schema } from 'mongoose';

export interface IServiceCategory extends Document {
  name: string;
  nameHi?: string;
  slug: string;
  description: string;
  icon: string;
  imageUrl?: string;
  startingPrice: number;
  isPopular: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const serviceCategorySchema = new Schema<IServiceCategory>(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      unique: true,
      maxlength: 80,
    },
    nameHi: {
      type: String,
      trim: true,
      default: '',
    },
    slug: {
      type: String,
      required: [true, 'Category slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 300,
    },
    icon: {
      type: String,
      default: 'Wrench',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    startingPrice: {
      type: Number,
      required: true,
      min: [0, 'Starting price cannot be negative'],
      default: 199,
    },
    isPopular: {
      type: Boolean,
      default: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export const ServiceCategory = mongoose.model<IServiceCategory>(
  'ServiceCategory',
  serviceCategorySchema
);

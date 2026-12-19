import { Response } from 'express';
import { Address } from '../models/Address.model';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

export const listMyAddresses = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const addresses = await Address.find({ userId: req.user!._id }).sort({ isDefault: -1, createdAt: -1 });
  res.json({ success: true, addresses });
});

export const createAddress = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!._id;
  const existingCount = await Address.countDocuments({ userId });
  const shouldBeDefault = req.body.isDefault || existingCount === 0;

  if (shouldBeDefault) {
    await Address.updateMany({ userId }, { isDefault: false });
  }

  const address = await Address.create({
    ...req.body,
    userId,
    isDefault: shouldBeDefault,
  });

  res.status(201).json({
    success: true,
    message: 'Address saved successfully.',
    address,
  });
});

export const updateAddress = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!._id;
  const address = await Address.findOne({ _id: req.params.id, userId });
  if (!address) {
    throw new AppError('Address not found.', 404);
  }

  if (req.body.isDefault) {
    await Address.updateMany({ userId }, { isDefault: false });
  }

  Object.assign(address, req.body);
  await address.save();

  res.json({
    success: true,
    message: 'Address updated successfully.',
    address,
  });
});

export const deleteAddress = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!._id;
  const address = await Address.findOneAndDelete({ _id: req.params.id, userId });
  if (!address) {
    throw new AppError('Address not found.', 404);
  }

  if (address.isDefault) {
    const nextAddress = await Address.findOne({ userId }).sort({ createdAt: -1 });
    if (nextAddress) {
      nextAddress.isDefault = true;
      await nextAddress.save();
    }
  }

  res.json({
    success: true,
    message: 'Address deleted.',
  });
});

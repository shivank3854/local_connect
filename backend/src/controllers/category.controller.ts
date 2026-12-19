import { Request, Response } from 'express';
import { ServiceCategory } from '../models/ServiceCategory.model';
import { Provider } from '../models/Provider.model';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

export const listCategories = asyncHandler(async (req: Request, res: Response) => {
  const onlyActive = req.query.includeInactive !== 'true';
  const filter = onlyActive ? { isActive: true } : {};
  const categories = await ServiceCategory.find(filter).sort({ displayOrder: 1, name: 1 });

  // Attach approved provider counts per category
  const counts = await Provider.aggregate([
    { $match: { verificationStatus: 'approved' } },
    { $group: { _id: '$categoryId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map<string, number>(counts.map((c) => [String(c._id), c.count]));

  const data = categories.map((cat) => ({
    ...cat.toObject(),
    providerCount: countMap.get(String(cat._id)) || 0,
  }));

  res.json({ success: true, categories: data });
});

export const getCategoryBySlug = asyncHandler(async (req: Request, res: Response) => {
  const category = await ServiceCategory.findOne({ slug: String(req.params.slug).toLowerCase(), isActive: true });
  if (!category) {
    throw new AppError('Service category not found.', 404);
  }
  const providerCount = await Provider.countDocuments({
    categoryId: category._id,
    verificationStatus: 'approved',
  });
  res.json({
    success: true,
    category: {
      ...category.toObject(),
      providerCount,
    },
  });
});

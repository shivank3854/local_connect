import { Response } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User.model';
import { Provider } from '../models/Provider.model';
import { ServiceCategory } from '../models/ServiceCategory.model';
import { Service } from '../models/Service.model';
import { Booking } from '../models/Booking.model';
import { Review } from '../models/Review.model';
import { Payment } from '../models/Payment.model';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { generateRandomToken, signAccessToken } from '../utils/jwt';
import { sendVerificationEmail } from '../services/email.service';
import { createNotification } from '../services/notification.service';
import { uploadBufferToCloudinary } from '../services/cloudinary.service';

export const registerProvider = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const {
    fullName,
    email,
    phone,
    password,
    profession,
    categoryId,
    categorySlug,
    experienceYears,
    skills,
    description,
    city,
    serviceAreas,
    basePrice,
    pricingUnit,
    availability,
    profileImage,
    portfolioImages,
    verificationDocuments,
  } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const category = categoryId
    ? await ServiceCategory.findById(categoryId)
    : await ServiceCategory.findOne({ slug: String(categorySlug || '').toLowerCase() });

  if (!category || !category.isActive) {
    throw new AppError('Selected service category does not exist or is inactive.', 400);
  }

  const { rawToken, hashedToken } = generateRandomToken();

  const user = await User.create({
    fullName,
    email,
    phone,
    password,
    role: 'provider',
    profileImage: profileImage || '',
    emailVerificationToken: hashedToken,
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const provider = await Provider.create({
    userId: user._id,
    profession,
    categoryId: category._id,
    categorySlug: category.slug,
    experienceYears,
    skills,
    description,
    city: city || 'Bhopal',
    serviceAreas,
    basePrice,
    pricingUnit: pricingUnit || 'per visit',
    availability: availability || {
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      slots: ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM', '06:00 PM'],
    },
    profileImage: profileImage || '',
    portfolioImages: portfolioImages || [],
    verificationDocuments: verificationDocuments || [],
    verificationStatus: 'pending',
  });

  await Service.create({
    providerId: provider._id,
    categoryId: category._id,
    title: `${profession} - Standard Service`,
    description,
    price: basePrice,
    pricingUnit: pricingUnit || 'per visit',
    estimatedDurationMins: 60,
    isActive: true,
  });

  await sendVerificationEmail(user.email, user.fullName, rawToken);
  await createNotification({
    userId: user._id,
    title: 'Provider Application Submitted',
    message:
      'Your profile is under review by our verification team. You will be notified once approved.',
    type: 'provider_status',
    actionUrl: '/provider/dashboard',
  });

  const token = signAccessToken({
    userId: String(user._id),
    role: user.role,
    email: user.email,
  });

  res.status(201).json({
    success: true,
    message: 'Provider registration submitted. Your application is pending admin approval.',
    token,
    user: {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      profileImage: user.profileImage,
      isEmailVerified: user.isEmailVerified,
      preferredLanguage: user.preferredLanguage,
    },
    provider,
  });
});

export const listProviders = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const {
    category,
    city,
    locality,
    search,
    minPrice,
    maxPrice,
    minRating,
    available,
    sort = 'popular',
    page = '1',
    limit = '12',
  } = req.query as Record<string, string | undefined>;

  const filter: Record<string, unknown> = {
    verificationStatus: 'approved',
  };

  if (category) {
    if (mongoose.isValidObjectId(category)) {
      filter.categoryId = new mongoose.Types.ObjectId(category);
    } else {
      filter.categorySlug = category.toLowerCase();
    }
  }

  if (city && city.toLowerCase() !== 'all') {
    filter.city = { $regex: new RegExp(`^${city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') };
  }

  if (locality) {
    filter.serviceAreas = {
      $regex: new RegExp(locality.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
    };
  }

  if (available === 'true') {
    filter.isAvailable = true;
  }

  if (minPrice || maxPrice) {
    const priceCond: Record<string, number> = {};
    if (minPrice && !Number.isNaN(Number(minPrice))) priceCond.$gte = Number(minPrice);
    if (maxPrice && !Number.isNaN(Number(maxPrice))) priceCond.$lte = Number(maxPrice);
    if (Object.keys(priceCond).length > 0) filter.basePrice = priceCond;
  }

  if (minRating && !Number.isNaN(Number(minRating))) {
    filter.averageRating = { $gte: Number(minRating) };
  }

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const matchingUsers = await User.find({ fullName: regex, role: 'provider', isSuspended: false })
      .select('_id')
      .lean();
    const userIds = matchingUsers.map((u) => u._id);

    filter.$or = [
      { profession: regex },
      { description: regex },
      { skills: regex },
      { serviceAreas: regex },
      { city: regex },
      ...(userIds.length > 0 ? [{ userId: { $in: userIds } }] : []),
    ];
  }

  // Exclude suspended user accounts
  const suspendedUsers = await User.find({ isSuspended: true, role: 'provider' }).select('_id').lean();
  if (suspendedUsers.length > 0) {
    filter.userId = { $nin: suspendedUsers.map((u) => u._id) };
  }

  let sortStage: Record<string, 1 | -1> = { averageRating: -1, completedBookings: -1, createdAt: -1 };
  if (sort === 'price_asc') sortStage = { basePrice: 1, averageRating: -1 };
  else if (sort === 'price_desc') sortStage = { basePrice: -1, averageRating: -1 };
  else if (sort === 'rating') sortStage = { averageRating: -1, totalReviews: -1 };
  else if (sort === 'popular') sortStage = { completedBookings: -1, averageRating: -1 };

  const pageNum = Math.max(1, parseInt(page || '1', 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit || '12', 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [providers, total] = await Promise.all([
    Provider.find(filter)
      .select('-verificationDocuments -rejectionReason')
      .populate('userId', 'fullName profileImage isEmailVerified')
      .populate('categoryId', 'name slug icon')
      .sort(sortStage)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Provider.countDocuments(filter),
  ]);

  res.json({
    success: true,
    providers,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

export const getProviderById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid provider ID.', 400);
  }

  const provider = await Provider.findById(id)
    .select('-verificationDocuments')
    .populate('userId', 'fullName profileImage isEmailVerified isSuspended')
    .populate('categoryId', 'name slug icon description');

  if (!provider) {
    throw new AppError('Service provider not found.', 404);
  }

  const ownerUser = provider.userId as unknown as { _id: mongoose.Types.ObjectId; isSuspended?: boolean };
  const isOwnerOrAdmin =
    req.user &&
    (req.user.role === 'admin' || String(req.user._id) === String(ownerUser._id));

  if ((provider.verificationStatus !== 'approved' || ownerUser?.isSuspended) && !isOwnerOrAdmin) {
    throw new AppError('This provider profile is not currently available.', 404);
  }

  const [services, reviews] = await Promise.all([
    Service.find({ providerId: provider._id, isActive: true }).sort({ price: 1 }),
    Review.find({ providerId: provider._id, isHiddenByAdmin: false })
      .populate('customerId', 'fullName profileImage')
      .sort({ createdAt: -1 })
      .limit(25),
  ]);

  res.json({
    success: true,
    provider,
    services,
    reviews,
  });
});

export const getMyProviderProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const provider = await Provider.findOne({ userId: req.user!._id })
    .populate('userId', 'fullName email phone profileImage isEmailVerified')
    .populate('categoryId', 'name slug');

  if (!provider) {
    throw new AppError('Provider profile not found.', 404);
  }

  const services = await Service.find({ providerId: provider._id }).sort({ createdAt: -1 });
  res.json({ success: true, provider, services });
});

export const getProviderDashboard = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const provider = await Provider.findOne({ userId: req.user!._id }).populate(
    'categoryId',
    'name slug'
  );
  if (!provider) {
    throw new AppError('Provider profile not found.', 404);
  }

  const [bookingStats, recentBookings, services, reviews, payments] = await Promise.all([
    Booking.aggregate([
      { $match: { providerId: provider._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Booking.find({ providerId: provider._id })
      .populate('customerId', 'fullName phone profileImage')
      .sort({ createdAt: -1 })
      .limit(20),
    Service.find({ providerId: provider._id }).sort({ createdAt: -1 }),
    Review.find({ providerId: provider._id, isHiddenByAdmin: false })
      .populate('customerId', 'fullName profileImage')
      .sort({ createdAt: -1 })
      .limit(20),
    Payment.find({ providerId: provider._id, status: { $in: ['captured', 'refunded'] } })
      .sort({ createdAt: -1 })
      .limit(20),
  ]);

  const countsByStatus: Record<string, number> = {};
  for (const row of bookingStats) {
    countsByStatus[row._id] = row.count;
  }

  const totalBookings = Object.values(countsByStatus).reduce((acc, n) => acc + n, 0);

  res.json({
    success: true,
    provider,
    stats: {
      totalBookings,
      pendingBookings: countsByStatus.pending || 0,
      acceptedBookings: (countsByStatus.accepted || 0) + (countsByStatus.confirmed || 0),
      inProgressBookings: countsByStatus.in_progress || 0,
      completedBookings: countsByStatus.completed || 0,
      cancelledBookings: (countsByStatus.cancelled || 0) + (countsByStatus.rejected || 0),
      totalEarnings: provider.totalEarnings,
      averageRating: provider.averageRating,
      totalReviews: provider.totalReviews,
    },
    bookings: recentBookings,
    services,
    reviews,
    payments,
  });
});

export const updateMyProviderProfile = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const provider = await Provider.findOne({ userId: req.user!._id });
    if (!provider) {
      throw new AppError('Provider profile not found.', 404);
    }

    const {
      fullName,
      phone,
      profession,
      categoryId,
      categorySlug,
      experienceYears,
      skills,
      description,
      city,
      serviceAreas,
      basePrice,
      pricingUnit,
      profileImage,
      portfolioImages,
      verificationDocuments,
    } = req.body;

    if (fullName || phone || profileImage !== undefined) {
      const user = req.user!;
      if (fullName) user.fullName = fullName;
      if (phone) user.phone = phone;
      if (profileImage !== undefined) user.profileImage = profileImage;
      await user.save();
    }

    if (categoryId || categorySlug) {
      const cat = categoryId
        ? await ServiceCategory.findById(categoryId)
        : await ServiceCategory.findOne({ slug: String(categorySlug).toLowerCase() });
      if (!cat) {
        throw new AppError('Invalid service category.', 400);
      }
      provider.categoryId = cat._id;
      provider.categorySlug = cat.slug;
    }

    if (profession !== undefined) provider.profession = profession;
    if (experienceYears !== undefined) provider.experienceYears = experienceYears;
    if (skills !== undefined) provider.skills = skills;
    if (description !== undefined) provider.description = description;
    if (city !== undefined) provider.city = city;
    if (serviceAreas !== undefined) provider.serviceAreas = serviceAreas;
    if (basePrice !== undefined) provider.basePrice = basePrice;
    if (pricingUnit !== undefined) provider.pricingUnit = pricingUnit;
    if (profileImage !== undefined) provider.profileImage = profileImage;
    if (portfolioImages !== undefined) provider.portfolioImages = portfolioImages;
    if (verificationDocuments !== undefined) {
      provider.verificationDocuments = verificationDocuments;
      if (provider.verificationStatus === 'rejected') {
        provider.verificationStatus = 'pending';
        provider.rejectionReason = '';
      }
    }

    await provider.save();

    res.json({
      success: true,
      message: 'Provider profile updated successfully.',
      provider,
    });
  }
);

export const updateMyAvailability = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const provider = await Provider.findOne({ userId: req.user!._id });
    if (!provider) {
      throw new AppError('Provider profile not found.', 404);
    }

    if (req.body.isAvailable !== undefined) {
      provider.isAvailable = req.body.isAvailable;
    }
    if (req.body.availability) {
      provider.availability = req.body.availability;
    }
    await provider.save();

    res.json({
      success: true,
      message: 'Availability updated.',
      provider,
    });
  }
);

export const uploadProviderMedia = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const provider = await Provider.findOne({ userId: req.user!._id });
    if (!provider) {
      throw new AppError('Provider profile not found.', 404);
    }

    const files = (req.files as Express.Multer.File[]) || (req.file ? [req.file] : []);
    if (files.length === 0) {
      throw new AppError('Please select at least one file to upload.', 400);
    }

    const mediaType = String(req.body.type || 'portfolio');
    const uploadedUrls: string[] = [];

    for (const file of files) {
      const uploaded = await uploadBufferToCloudinary(
        file.buffer,
        mediaType === 'document' ? 'documents' : 'portfolio',
        file.mimetype
      );
      uploadedUrls.push(uploaded.url);
    }

    if (mediaType === 'document') {
      const docType = String(req.body.docType || 'Government ID');
      const docNumberMasked = String(req.body.docNumberMasked || '');
      for (const url of uploadedUrls) {
        provider.verificationDocuments.push({ docType, docNumberMasked, url });
      }
      if (provider.verificationStatus === 'rejected') {
        provider.verificationStatus = 'pending';
        provider.rejectionReason = '';
      }
    } else {
      provider.portfolioImages.push(...uploadedUrls);
    }

    await provider.save();

    res.json({
      success: true,
      message: 'Files uploaded successfully.',
      urls: uploadedUrls,
      provider,
    });
  }
);

export const createProviderService = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const provider = await Provider.findOne({ userId: req.user!._id });
    if (!provider) {
      throw new AppError('Provider profile not found.', 404);
    }

    const service = await Service.create({
      providerId: provider._id,
      categoryId: provider.categoryId,
      ...req.body,
    });

    res.status(201).json({
      success: true,
      message: 'Service added successfully.',
      service,
    });
  }
);

export const updateProviderService = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const provider = await Provider.findOne({ userId: req.user!._id });
    if (!provider) {
      throw new AppError('Provider profile not found.', 404);
    }

    const service = await Service.findOne({
      _id: req.params.serviceId,
      providerId: provider._id,
    });
    if (!service) {
      throw new AppError('Service not found.', 404);
    }

    Object.assign(service, req.body);
    await service.save();

    res.json({
      success: true,
      message: 'Service updated.',
      service,
    });
  }
);

export const deleteProviderService = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const provider = await Provider.findOne({ userId: req.user!._id });
    if (!provider) {
      throw new AppError('Provider profile not found.', 404);
    }

    const deleted = await Service.findOneAndDelete({
      _id: req.params.serviceId,
      providerId: provider._id,
    });
    if (!deleted) {
      throw new AppError('Service not found.', 404);
    }

    res.json({ success: true, message: 'Service removed.' });
  }
);

import { Response } from 'express';
import { IUser, User } from '../models/User.model';
import { Provider } from '../models/Provider.model';
import { Admin } from '../models/Admin.model';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { generateRandomToken, hashToken, signAccessToken } from '../utils/jwt';
import { sendPasswordResetEmail, sendVerificationEmail } from '../services/email.service';
import { createNotification } from '../services/notification.service';
import { uploadBufferToCloudinary } from '../services/cloudinary.service';
import { env } from '../config/env';

const formatSafeUser = (user: IUser) => ({
  id: user._id,
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  role: user.role,
  profileImage: user.profileImage,
  isEmailVerified: user.isEmailVerified,
  preferredLanguage: user.preferredLanguage,
  createdAt: user.createdAt,
});

export const registerCustomer = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { fullName, email, phone, password, preferredLanguage } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const { rawToken, hashedToken } = generateRandomToken();

  const user = await User.create({
    fullName,
    email,
    phone,
    password,
    role: 'customer',
    preferredLanguage: preferredLanguage || 'en',
    emailVerificationToken: hashedToken,
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  await sendVerificationEmail(user.email, user.fullName, rawToken);
  await createNotification({
    userId: user._id,
    title: 'Welcome to Local Connect!',
    message: 'Your customer account is ready. Explore verified local professionals near you.',
    type: 'auth',
    actionUrl: '/services',
  });

  const token = signAccessToken({
    userId: String(user._id),
    role: user.role,
    email: user.email,
  });

  res.status(201).json({
    success: true,
    message: 'Registration successful. Please verify your email address.',
    token,
    user: formatSafeUser(user),
  });
});

export const login = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (user.isSuspended) {
    throw new AppError(
      `Your account has been suspended${user.suspensionReason ? `: ${user.suspensionReason}` : '.'}`,
      403
    );
  }

  if (user.role === 'admin') {
    await Admin.findOneAndUpdate({ userId: user._id }, { lastLoginAt: new Date() });
  }

  let providerProfile = null;
  if (user.role === 'provider') {
    providerProfile = await Provider.findOne({ userId: user._id }).populate('categoryId', 'name slug');
  }

  const token = signAccessToken({
    userId: String(user._id),
    role: user.role,
    email: user.email,
  });

  res.cookie('lc_token', token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({
    success: true,
    message: 'Logged in successfully.',
    token,
    user: formatSafeUser(user),
    provider: providerProfile,
  });
});

export const logout = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
  res.clearCookie('lc_token', {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
  });
  res.json({ success: true, message: 'Logged out successfully.' });
});

export const getMe = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  let providerProfile = null;
  if (user.role === 'provider') {
    providerProfile = await Provider.findOne({ userId: user._id }).populate('categoryId', 'name slug');
  }

  res.json({
    success: true,
    user: formatSafeUser(user),
    provider: providerProfile,
  });
});

export const verifyEmail = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const token = String(req.body.token || req.query.token || '');
  if (!token) {
    throw new AppError('Verification token is required.', 400);
  }

  const hashed = hashToken(token);
  const user = await User.findOne({
    emailVerificationToken: hashed,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationToken +emailVerificationExpires');

  if (!user) {
    throw new AppError('Verification link is invalid or has expired.', 400);
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Email verified successfully.',
  });
});

export const resendVerificationEmail = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    if (user.isEmailVerified) {
      res.json({ success: true, message: 'Email is already verified.' });
      return;
    }

    const { rawToken, hashedToken } = generateRandomToken();
    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    await sendVerificationEmail(user.email, user.fullName, rawToken);
    res.json({
      success: true,
      message: 'Verification email sent.',
    });
  }
);

export const forgotPassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  // Always return neutral success message to avoid account enumeration
  if (user) {
    const { rawToken, hashedToken } = generateRandomToken();
    user.passwordResetToken = hashedToken;
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();
    await sendPasswordResetEmail(user.email, user.fullName, rawToken);
  }

  res.json({
    success: true,
    message: 'If an account exists for that email, a password reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { token, password } = req.body;
  const hashed = hashToken(token);

  const user = await User.findOne({
    passwordResetToken: hashed,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) {
    throw new AppError('Password reset token is invalid or has expired.', 400);
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  await createNotification({
    userId: user._id,
    title: 'Password Updated',
    message: 'Your Local Connect password was reset successfully.',
    type: 'auth',
  });

  res.json({
    success: true,
    message: 'Password reset successful. You can now log in with your new password.',
  });
});

export const updateProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const { fullName, phone, preferredLanguage, profileImage } = req.body;

  if (fullName !== undefined) user.fullName = fullName;
  if (phone !== undefined) user.phone = phone;
  if (preferredLanguage !== undefined) user.preferredLanguage = preferredLanguage;
  if (profileImage !== undefined) user.profileImage = profileImage;

  await user.save();

  if (user.role === 'provider' && profileImage !== undefined) {
    await Provider.findOneAndUpdate({ userId: user._id }, { profileImage });
  }

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: formatSafeUser(user),
  });
});

export const uploadProfileImage = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) {
    throw new AppError('Please choose an image file to upload.', 400);
  }

  const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'profiles', req.file.mimetype);
  const user = req.user!;
  user.profileImage = uploaded.url;
  await user.save();

  if (user.role === 'provider') {
    await Provider.findOneAndUpdate({ userId: user._id }, { profileImage: uploaded.url });
  }

  res.json({
    success: true,
    message: 'Profile photo updated.',
    imageUrl: uploaded.url,
    user: formatSafeUser(user),
  });
});

export const changePassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user!._id).select('+password');
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const isValid = await user.comparePassword(currentPassword);
  if (!isValid) {
    throw new AppError('Current password is incorrect.', 400);
  }

  user.password = newPassword;
  await user.save();

  res.json({
    success: true,
    message: 'Password changed successfully.',
  });
});

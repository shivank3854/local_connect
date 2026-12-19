import { Response } from 'express';
import { Notification } from '../models/Notification.model';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

export const getMyNotifications = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const notifications = await Notification.find({ userId: req.user!._id })
      .sort({ createdAt: -1 })
      .limit(40);
    const unreadCount = await Notification.countDocuments({
      userId: req.user!._id,
      isRead: false,
    });

    res.json({ success: true, notifications, unreadCount });
  }
);

export const markNotificationRead = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) {
      throw new AppError('Notification not found.', 404);
    }
    res.json({ success: true, notification });
  }
);

export const markAllNotificationsRead = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    await Notification.updateMany({ userId: req.user!._id, isRead: false }, { isRead: true });
    res.json({ success: true, message: 'All notifications marked as read.' });
  }
);

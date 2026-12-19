import mongoose from 'mongoose';
import { Notification, NotificationType } from '../models/Notification.model';

interface CreateNotificationInput {
  userId: string | mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: NotificationType;
  relatedBookingId?: string | mongoose.Types.ObjectId;
  actionUrl?: string;
}

export const createNotification = async (input: CreateNotificationInput) => {
  return Notification.create({
    userId: input.userId,
    title: input.title,
    message: input.message,
    type: input.type,
    relatedBookingId: input.relatedBookingId,
    actionUrl: input.actionUrl || '',
  });
};

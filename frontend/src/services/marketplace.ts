import { api } from './api';

export interface ServiceCategory {
  _id: string;
  name: string;
  nameHi?: string;
  slug: string;
  description: string;
  icon: string;
  startingPrice: number;
  isPopular: boolean;
  isActive: boolean;
  providerCount?: number;
}

export interface ProviderItem {
  _id: string;
  userId: {
    _id: string;
    fullName: string;
    profileImage?: string;
    isEmailVerified?: boolean;
    phone?: string;
    email?: string;
  };
  profession: string;
  categoryId: {
    _id: string;
    name: string;
    slug: string;
    icon?: string;
  };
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
  profileImage?: string;
  portfolioImages: string[];
  verificationStatus: 'pending' | 'approved' | 'rejected' | 'suspended';
  rejectionReason?: string;
  averageRating: number;
  totalReviews: number;
  totalBookings: number;
  completedBookings: number;
  totalEarnings?: number;
}

export interface ProviderService {
  _id: string;
  providerId: string;
  title: string;
  description: string;
  price: number;
  pricingUnit: string;
  estimatedDurationMins: number;
  isActive: boolean;
}

export interface AddressItem {
  _id: string;
  label: string;
  fullAddress: string;
  landmark?: string;
  locality: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface BookingItem {
  _id: string;
  bookingCode: string;
  serviceTitle: string;
  scheduledDate: string;
  timeSlot: string;
  addressSnapshot: {
    label: string;
    fullAddress: string;
    landmark?: string;
    locality: string;
    city: string;
    pincode: string;
  };
  requirements?: string;
  estimatedPrice: number;
  finalPrice: number;
  status: 'pending' | 'accepted' | 'rejected' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  paymentStatus: 'unpaid' | 'pending' | 'paid' | 'refunded' | 'failed';
  hasReview: boolean;
  providerNote?: string;
  cancellationReason?: string;
  createdAt: string;
  customerId?: {
    _id: string;
    fullName: string;
    phone?: string;
    email?: string;
  };
  providerId?: {
    _id: string;
    profession: string;
    city: string;
    basePrice: number;
    pricingUnit: string;
    userId?: {
      fullName: string;
      phone?: string;
      profileImage?: string;
    };
  };
}

export interface ReviewItem {
  _id: string;
  bookingId: string;
  rating: number;
  comment: string;
  images?: string[];
  providerReply?: string;
  isHiddenByAdmin?: boolean;
  createdAt: string;
  customerId?: {
    fullName: string;
    profileImage?: string;
  };
  providerId?: {
    _id: string;
    profession: string;
    city: string;
    userId?: { fullName: string };
  };
}

export interface PaymentItem {
  _id: string;
  transactionCode: string;
  gateway: 'razorpay' | 'phonepe';
  orderId: string;
  gatewayPaymentId?: string;
  amount: number;
  currency: string;
  method?: string;
  status: 'created' | 'authorized' | 'captured' | 'failed' | 'refunded';
  refundId?: string;
  refundStatus?: string;
  paidAt?: string;
  createdAt: string;
  bookingId?: {
    _id: string;
    bookingCode: string;
    serviceTitle: string;
    scheduledDate: string;
    status: string;
  };
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: string;
  actionUrl?: string;
  isRead: boolean;
  createdAt: string;
}

// Categories
export const getCategoriesApi = async () => {
  const { data } = await api.get('/categories');
  return data.categories as ServiceCategory[];
};

export const getCategoryBySlugApi = async (slug: string) => {
  const { data } = await api.get(`/categories/${slug}`);
  return data.category as ServiceCategory;
};

// Providers
export const getProvidersApi = async (params: Record<string, string | number | boolean | undefined>) => {
  const { data } = await api.get('/providers', { params });
  return data as {
    providers: ProviderItem[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  };
};

export const getProviderByIdApi = async (id: string) => {
  const { data } = await api.get(`/providers/${id}`);
  return data as {
    provider: ProviderItem;
    services: ProviderService[];
    reviews: ReviewItem[];
  };
};

// Testimonials
export const getPublicTestimonialsApi = async () => {
  const { data } = await api.get('/reviews/public/recent');
  return data.testimonials as ReviewItem[];
};

// AI Recommendations
export const getAiSuggestionsApi = async (payload: {
  query: string;
  city?: string;
  locality?: string;
}) => {
  const { data } = await api.post('/ai/suggest', payload);
  return data as {
    aiMode: string;
    analysis: {
      categorySlug: string | null;
      categoryName: string | null;
      city: string | null;
      locality: string | null;
      keywords: string[];
      extractedRequirements: Record<string, string>;
      summary: string;
    };
    message: string;
    recommendations: Array<{
      provider: ProviderItem;
      whyRecommended: string;
    }>;
  };
};

// Bookings
export const getSlotAvailabilityApi = async (providerId: string, date: string) => {
  const { data } = await api.get(`/bookings/availability/${providerId}`, { params: { date } });
  return data as {
    date: string;
    isAvailable: boolean;
    configuredSlots: string[];
    bookedSlots: string[];
    availableSlots: string[];
  };
};

export const createBookingApi = async (payload: {
  providerId: string;
  serviceId?: string;
  scheduledDate: string;
  timeSlot: string;
  addressId?: string;
  address?: Omit<AddressItem, '_id' | 'isDefault'>;
  requirements?: string;
}) => {
  const { data } = await api.post('/bookings', payload);
  return data.booking as BookingItem;
};

export const getMyBookingsApi = async (status?: string) => {
  const { data } = await api.get('/bookings/my', { params: { status } });
  return data.bookings as BookingItem[];
};

export const updateBookingStatusApi = async (id: string, status: string, note?: string) => {
  const { data } = await api.patch(`/bookings/${id}/status`, { status, note });
  return data.booking as BookingItem;
};

// Addresses
export const getAddressesApi = async () => {
  const { data } = await api.get('/addresses');
  return data.addresses as AddressItem[];
};

export const createAddressApi = async (payload: Partial<AddressItem>) => {
  const { data } = await api.post('/addresses', payload);
  return data.address as AddressItem;
};

export const deleteAddressApi = async (id: string) => {
  await api.delete(`/addresses/${id}`);
};

// Reviews
export const createReviewApi = async (payload: {
  bookingId: string;
  rating: number;
  comment: string;
}) => {
  const { data } = await api.post('/reviews', payload);
  return data.review as ReviewItem;
};

export const replyReviewApi = async (id: string, reply: string) => {
  const { data } = await api.patch(`/reviews/${id}/reply`, { reply });
  return data.review as ReviewItem;
};

// Notifications
export const getNotificationsApi = async () => {
  const { data } = await api.get('/notifications');
  return data as { notifications: NotificationItem[]; unreadCount: number };
};

export const markNotificationReadApi = async (id: string) => {
  await api.patch(`/notifications/${id}/read`);
};

export const markAllNotificationsReadApi = async () => {
  await api.patch('/notifications/read-all');
};

// Payments
export const createPaymentOrderApi = async (bookingId: string, gateway?: 'razorpay' | 'phonepe') => {
  const { data } = await api.post('/payments/create-order', { bookingId, gateway });
  return data;
};

export const verifyPaymentApi = async (payload: {
  orderId: string;
  paymentId: string;
  signature: string;
  method?: string;
}) => {
  const { data } = await api.post('/payments/verify', payload);
  return data.payment as PaymentItem;
};

export const sandboxCheckoutApi = async (payload: {
  orderId: string;
  method: 'upi' | 'card' | 'netbanking' | 'wallet';
}) => {
  const { data } = await api.post('/payments/sandbox-checkout', payload);
  return data.payment as PaymentItem;
};

export const getMyPaymentsApi = async () => {
  const { data } = await api.get('/payments/my');
  return data.payments as PaymentItem[];
};

export const initiateRefundApi = async (paymentId: string) => {
  const { data } = await api.post(`/payments/${paymentId}/refund`);
  return data.payment as PaymentItem;
};

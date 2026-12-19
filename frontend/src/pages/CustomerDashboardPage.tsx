import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CreditCard,
  MapPin,
  Plus,
  Star,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, extractErrorMessage } from '../services/api';
import {
  BookingItem,
  createAddressApi,
  createReviewApi,
  deleteAddressApi,
  getAddressesApi,
  getMyBookingsApi,
  getMyPaymentsApi,
  initiateRefundApi,
  updateBookingStatusApi,
} from '../services/marketplace';
import { StatusBadge } from '../components/common/StatusBadge';
import { PaymentModal } from '../components/payment/PaymentModal';
import { SUPPORTED_CITIES } from '../context/LanguageContext';

export const CustomerDashboardPage: React.FC = () => {
  const { user, refreshMe } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'bookings' | 'addresses' | 'payments' | 'profile'>('bookings');
  const [payingBooking, setPayingBooking] = useState<BookingItem | null>(null);
  const [reviewBooking, setReviewBooking] = useState<BookingItem | null>(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });

  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullAddress: '',
    locality: '',
    city: 'Bhopal',
    pincode: '',
  });

  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
  });

  const { data: bookings = [], isLoading: loadingBookings } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: () => getMyBookingsApi(),
  });

  const { data: addresses = [] } = useQuery({
    queryKey: ['addresses'],
    queryFn: getAddressesApi,
  });

  const { data: payments = [] } = useQuery({
    queryKey: ['my-payments'],
    queryFn: getMyPaymentsApi,
  });

  const handleCancelBooking = async (bookingId: string) => {
    try {
      await updateBookingStatusApi(bookingId, 'cancelled', 'Cancelled by customer');
      showToast('Booking cancelled.', 'info');
      void queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBooking) return;
    try {
      await createReviewApi({
        bookingId: reviewBooking._id,
        rating: reviewForm.rating,
        comment: reviewForm.comment,
      });
      showToast('Review submitted! Thank you.', 'success');
      setReviewBooking(null);
      setReviewForm({ rating: 5, comment: '' });
      void queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createAddressApi(addrForm);
      showToast('Address saved.', 'success');
      setAddrForm({ label: 'Home', fullAddress: '', locality: '', city: 'Bhopal', pincode: '' });
      void queryClient.invalidateQueries({ queryKey: ['addresses'] });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.patch('/auth/profile', profileForm);
      await refreshMe();
      showToast('Profile updated.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Welcome, {user?.fullName}
          </h1>
          <p className="text-sm text-slate-600">
            Manage your service bookings, saved addresses, payments & reviews.
          </p>
        </div>
        {!user?.isEmailVerified && (
          <button
            type="button"
            onClick={async () => {
              await api.post('/auth/resend-verification');
              showToast('Verification email dispatched.', 'info');
            }}
            className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold self-start"
          >
            Verify Email Address
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 border-b border-slate-200">
        {[
          { id: 'bookings', label: 'My Bookings', icon: Calendar },
          { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
          { id: 'payments', label: 'Payment History', icon: CreditCard },
          { id: 'profile', label: 'Profile Settings', icon: User },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold shrink-0 transition ${
                tab === item.id
                  ? 'bg-brand-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Bookings Tab */}
      {tab === 'bookings' && (
        <div className="space-y-4">
          {loadingBookings ? (
            <div className="h-40 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ) : bookings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              You have no bookings yet. Explore local services to book your first professional!
            </div>
          ) : (
            bookings.map((b) => (
              <div
                key={b._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-slate-500">
                      {b.bookingCode}
                    </span>
                    <StatusBadge status={b.status} />
                    <StatusBadge status={b.paymentStatus} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{b.serviceTitle}</h3>
                  <p className="text-sm text-slate-600">
                    Provider: <strong>{b.providerId?.userId?.fullName || b.providerId?.profession}</strong> •{' '}
                    {b.scheduledDate} at {b.timeSlot}
                  </p>
                  <p className="text-xs text-slate-500">
                    {b.addressSnapshot.fullAddress}, {b.addressSnapshot.locality}, {b.addressSnapshot.city}
                  </p>
                </div>

                <div className="flex flex-col sm:items-end gap-2">
                  <span className="text-xl font-extrabold text-brand-900">₹{b.finalPrice}</span>
                  <div className="flex flex-wrap gap-2">
                    {b.paymentStatus !== 'paid' &&
                      !['cancelled', 'rejected'].includes(b.status) && (
                        <button
                          type="button"
                          onClick={() => setPayingBooking(b)}
                          className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
                        >
                          Pay Online
                        </button>
                      )}
                    {['pending', 'accepted', 'confirmed'].includes(b.status) && (
                      <button
                        type="button"
                        onClick={() => void handleCancelBooking(b._id)}
                        className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold"
                      >
                        Cancel
                      </button>
                    )}
                    {b.status === 'completed' && !b.hasReview && (
                      <button
                        type="button"
                        onClick={() => setReviewBooking(b)}
                        className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Star className="h-3.5 w-3.5" /> Leave Review
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Addresses Tab */}
      {tab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="font-bold text-slate-900">Saved Addresses</h2>
            {addresses.length === 0 ? (
              <p className="text-sm text-slate-500 bg-white p-6 rounded-2xl border border-slate-200">
                No saved addresses yet.
              </p>
            ) : (
              addresses.map((addr) => (
                <div
                  key={addr._id}
                  className="bg-white p-4 rounded-2xl border border-slate-200 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{addr.label}</span>
                      {addr.isDefault && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-teal-50 text-teal-700">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      {addr.fullAddress}, {addr.locality}, {addr.city} - {addr.pincode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteAddressApi(addr._id);
                      void queryClient.invalidateQueries({ queryKey: ['addresses'] });
                      showToast('Address removed.', 'info');
                    }}
                    className="text-rose-500 hover:text-rose-700 p-1"
                    aria-label="Delete address"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3 h-fit"
          >
            <h2 className="font-bold text-slate-900 flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-teal-600" /> Add New Address
            </h2>
            <input
              type="text"
              required
              placeholder="Label (Home / Office)"
              value={addrForm.label}
              onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Full Street Address"
              value={addrForm.fullAddress}
              onChange={(e) => setAddrForm({ ...addrForm, fullAddress: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Locality"
                value={addrForm.locality}
                onChange={(e) => setAddrForm({ ...addrForm, locality: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <select
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {SUPPORTED_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              pattern="\d{6}"
              placeholder="6-digit Pincode"
              value={addrForm.pincode}
              onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brand-700 text-white font-bold text-sm"
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {/* Payments Tab */}
      {tab === 'payments' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {payments.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No payment transactions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Transaction ID</th>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Gateway / Method</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p._id}>
                      <td className="px-4 py-3 font-mono text-xs">{p.transactionCode}</td>
                      <td className="px-4 py-3">{p.bookingId?.bookingCode || '-'}</td>
                      <td className="px-4 py-3 uppercase text-xs">
                        {p.gateway} {p.method ? `(${p.method})` : ''}
                      </td>
                      <td className="px-4 py-3 font-bold">₹{p.amount}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-4 py-3">
                        {p.status === 'captured' && p.bookingId?.status === 'cancelled' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await initiateRefundApi(p._id);
                              showToast('Refund processed.', 'success');
                              void queryClient.invalidateQueries({ queryKey: ['my-payments'] });
                            }}
                            className="text-xs font-bold text-teal-700 hover:underline"
                          >
                            Request Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Profile Tab */}
      {tab === 'profile' && (
        <form
          onSubmit={handleProfileSave}
          className="max-w-lg bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
        >
          <h2 className="font-bold text-slate-900">Account Details</h2>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={profileForm.fullName}
              onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Phone Number</label>
            <input
              type="tel"
              required
              pattern="[6-9][0-9]{9}"
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-brand-700 text-white font-bold text-sm"
          >
            Save Changes
          </button>
        </form>
      )}

      {payingBooking && (
        <PaymentModal
          bookingId={payingBooking._id}
          bookingCode={payingBooking.bookingCode}
          amount={payingBooking.finalPrice}
          serviceTitle={payingBooking.serviceTitle}
          onClose={() => setPayingBooking(null)}
          onSuccess={() => {
            setPayingBooking(null);
            void queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
            void queryClient.invalidateQueries({ queryKey: ['my-payments'] });
          }}
        />
      )}

      {reviewBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg text-slate-900">Rate & Review Service</h3>
              <button type="button" onClick={() => setReviewBooking(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Rating</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setReviewForm({ ...reviewForm, rating: num })}
                      className={`p-2 rounded-lg border ${
                        reviewForm.rating >= num
                          ? 'bg-amber-50 border-amber-300 text-amber-500'
                          : 'border-slate-200 text-slate-300'
                      }`}
                    >
                      <Star className="h-5 w-5 fill-current" />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Feedback</label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder="Share how the service went..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-teal-600 text-white font-bold text-sm"
              >
                Submit Review
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

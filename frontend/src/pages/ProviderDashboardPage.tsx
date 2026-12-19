import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  IndianRupee,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import {
  BookingItem,
  PaymentItem,
  ProviderItem,
  ProviderService,
  replyReviewApi,
  ReviewItem,
  updateBookingStatusApi,
} from '../services/marketplace';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/common/StatusBadge';

export const ProviderDashboardPage: React.FC = () => {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'bookings' | 'services' | 'profile' | 'reviews' | 'earnings'>('bookings');
  const [newService, setNewService] = useState({
    title: '',
    description: '',
    price: 299,
    pricingUnit: 'per job',
    estimatedDurationMins: 60,
  });
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['provider-dashboard'],
    queryFn: async () => {
      const res = await api.get('/providers/me/dashboard');
      return res.data as {
        provider: ProviderItem;
        stats: {
          totalBookings: number;
          pendingBookings: number;
          acceptedBookings: number;
          inProgressBookings: number;
          completedBookings: number;
          cancelledBookings: number;
          totalEarnings: number;
          averageRating: number;
          totalReviews: number;
        };
        bookings: BookingItem[];
        services: ProviderService[];
        reviews: ReviewItem[];
        payments: PaymentItem[];
      };
    },
  });

  const [profileEdits, setProfileEdits] = useState<{
    basePrice?: number;
    description?: string;
    city?: string;
    serviceAreasText?: string;
  }>({});

  if (isLoading || !data) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 space-y-6">
        <div className="h-32 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  const { provider, stats, bookings, services, reviews, payments } = data;

  const handleStatusChange = async (bookingId: string, nextStatus: string) => {
    try {
      await updateBookingStatusApi(bookingId, nextStatus);
      showToast(`Booking updated to ${nextStatus.replace(/_/g, ' ')}.`, 'success');
      void queryClient.invalidateQueries({ queryKey: ['provider-dashboard'] });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleToggleAvailability = async () => {
    try {
      await api.patch('/providers/me/availability', { isAvailable: !provider.isAvailable });
      showToast(
        !provider.isAvailable ? 'You are now accepting bookings.' : 'Availability paused.',
        'info'
      );
      void queryClient.invalidateQueries({ queryKey: ['provider-dashboard'] });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/providers/me/services', newService);
      showToast('Service added!', 'success');
      setNewService({ title: '', description: '', price: 299, pricingUnit: 'per job', estimatedDurationMins: 60 });
      void queryClient.invalidateQueries({ queryKey: ['provider-dashboard'] });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = {};
      if (profileEdits.basePrice !== undefined) payload.basePrice = Number(profileEdits.basePrice);
      if (profileEdits.description !== undefined) payload.description = profileEdits.description;
      if (profileEdits.city !== undefined) payload.city = profileEdits.city;
      if (profileEdits.serviceAreasText !== undefined) {
        payload.serviceAreas = profileEdits.serviceAreasText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      await api.patch('/providers/me/profile', payload);
      showToast('Provider profile updated!', 'success');
      void queryClient.invalidateQueries({ queryKey: ['provider-dashboard'] });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      {/* Verification Status Banner */}
      {provider.verificationStatus !== 'approved' && (
        <div
          className={`rounded-2xl p-4 border flex items-start gap-3 ${
            provider.verificationStatus === 'pending'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold capitalize">
              Verification Status: {provider.verificationStatus}
            </p>
            <p className="text-xs mt-0.5">
              {provider.verificationStatus === 'pending'
                ? 'Your application is awaiting Admin review. Once approved, your profile will appear in customer searches.'
                : `Reason: ${provider.rejectionReason || 'Please update your profile details and resubmit.'}`}
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Provider Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            {provider.profession} • {provider.city}
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleAvailability}
          className={`px-4 py-2.5 rounded-xl text-sm font-bold border transition ${
            provider.isAvailable
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
              : 'bg-slate-100 border-slate-300 text-slate-700'
          }`}
        >
          {provider.isAvailable ? '● Accepting Bookings' : '○ Availability Paused'}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Total Bookings', value: stats.totalBookings },
          { label: 'Pending', value: stats.pendingBookings },
          { label: 'Accepted', value: stats.acceptedBookings },
          { label: 'Completed', value: stats.completedBookings },
          { label: 'Cancelled', value: stats.cancelledBookings },
          { label: 'Earnings', value: `₹${stats.totalEarnings}` },
          { label: 'Avg Rating', value: stats.averageRating > 0 ? `${stats.averageRating} ★` : 'New' },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-soft">
            <span className="text-[11px] font-bold uppercase text-slate-400">{kpi.label}</span>
            <p className="mt-1 text-xl font-extrabold text-slate-900">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-200">
        {[
          { id: 'bookings', label: 'Bookings', icon: Calendar },
          { id: 'services', label: 'Services & Pricing', icon: Plus },
          { id: 'reviews', label: 'Customer Reviews', icon: Star },
          { id: 'earnings', label: 'Earnings & Payouts', icon: IndianRupee },
          { id: 'profile', label: 'Edit Profile', icon: CheckCircle2 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold shrink-0 ${
                tab === item.id ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-100'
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
          {bookings.length === 0 ? (
            <p className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No bookings received yet.
            </p>
          ) : (
            bookings.map((b) => (
              <div
                key={b._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-500">{b.bookingCode}</span>
                    <StatusBadge status={b.status} />
                    <StatusBadge status={b.paymentStatus} />
                  </div>
                  <h3 className="font-bold text-slate-900">{b.serviceTitle}</h3>
                  <p className="text-sm text-slate-600">
                    Customer: <strong>{b.customerId?.fullName}</strong> ({b.customerId?.phone}) •{' '}
                    {b.scheduledDate} at {b.timeSlot}
                  </p>
                  <p className="text-xs text-slate-500">
                    Address: {b.addressSnapshot.fullAddress}, {b.addressSnapshot.locality},{' '}
                    {b.addressSnapshot.city}
                  </p>
                  {b.requirements && (
                    <p className="text-xs text-brand-700 bg-brand-50 px-2.5 py-1 rounded-lg w-fit">
                      Note: {b.requirements}
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:items-end gap-2">
                  <span className="text-xl font-extrabold text-slate-900">₹{b.finalPrice}</span>
                  <div className="flex flex-wrap gap-2">
                    {b.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleStatusChange(b._id, 'accepted')}
                          className="px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleStatusChange(b._id, 'rejected')}
                          className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {['accepted', 'confirmed'].includes(b.status) && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(b._id, 'in_progress')}
                        className="px-3.5 py-2 rounded-xl bg-brand-700 text-white text-xs font-bold"
                      >
                        Start Job
                      </button>
                    )}
                    {['accepted', 'confirmed', 'in_progress'].includes(b.status) && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(b._id, 'completed')}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                      >
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Services Tab */}
      {tab === 'services' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            {services.map((s) => (
              <div
                key={s._id}
                className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between gap-3"
              >
                <div>
                  <h3 className="font-bold text-slate-900">{s.title}</h3>
                  <p className="text-xs text-slate-500">
                    ₹{s.price} {s.pricingUnit} • {s.estimatedDurationMins} mins
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await api.delete(`/providers/me/services/${s._id}`);
                    showToast('Service deleted.', 'info');
                    void queryClient.invalidateQueries({ queryKey: ['provider-dashboard'] });
                  }}
                  className="text-rose-500 hover:text-rose-700 p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddService}
            className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3 h-fit"
          >
            <h3 className="font-bold text-slate-900">Add New Service Offering</h3>
            <input
              type="text"
              required
              placeholder="Service Title (e.g., Split AC Jet Cleaning)"
              value={newService.title}
              onChange={(e) => setNewService({ ...newService, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Short description..."
              value={newService.description}
              onChange={(e) => setNewService({ ...newService, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                min={50}
                value={newService.price}
                onChange={(e) => setNewService({ ...newService, price: Number(e.target.value) })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <select
                value={newService.pricingUnit}
                onChange={(e) => setNewService({ ...newService, pricingUnit: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="per job">per job</option>
                <option value="per visit">per visit</option>
                <option value="per hour">per hour</option>
                <option value="per session">per session</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-teal-600 text-white font-bold text-sm"
            >
              Add Service
            </button>
          </form>
        </div>
      )}

      {/* Reviews Tab */}
      {tab === 'reviews' && (
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <p className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No customer reviews yet.
            </p>
          ) : (
            reviews.map((rev) => (
              <div key={rev._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">{rev.customerId?.fullName || 'Customer'}</span>
                  <span className="text-amber-500 font-bold text-sm">{rev.rating} ★</span>
                </div>
                <p className="text-sm text-slate-700">{rev.comment}</p>
                {rev.providerReply ? (
                  <p className="text-xs text-teal-800 bg-teal-50 p-2.5 rounded-lg">
                    Your Reply: {rev.providerReply}
                  </p>
                ) : (
                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      placeholder="Write a public reply..."
                      value={replyText[rev._id] || ''}
                      onChange={(e) => setReplyText({ ...replyText, [rev._id]: e.target.value })}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!replyText[rev._id]) return;
                        await replyReviewApi(rev._id, replyText[rev._id]);
                        showToast('Reply posted.', 'success');
                        void queryClient.invalidateQueries({ queryKey: ['provider-dashboard'] });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-brand-700 text-white text-xs font-bold"
                    >
                      Reply
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Earnings Tab */}
      {tab === 'earnings' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {payments.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No payment records yet.</p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b">
                <tr>
                  <th className="px-4 py-3">Transaction</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Gateway</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="px-4 py-3 font-mono text-xs">{p.transactionCode}</td>
                    <td className="px-4 py-3 font-bold">₹{p.amount}</td>
                    <td className="px-4 py-3 uppercase text-xs">{p.gateway}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Edit Profile Tab */}
      {tab === 'profile' && (
        <form
          onSubmit={handleUpdateProfile}
          className="max-w-xl bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
        >
          <h3 className="font-bold text-slate-900">Update Pricing & Areas</h3>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Base Price (₹)</label>
            <input
              type="number"
              min={50}
              defaultValue={provider.basePrice}
              onChange={(e) => setProfileEdits({ ...profileEdits, basePrice: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Service Areas (comma-separated)
            </label>
            <input
              type="text"
              defaultValue={provider.serviceAreas.join(', ')}
              onChange={(e) => setProfileEdits({ ...profileEdits, serviceAreasText: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Description</label>
            <textarea
              rows={3}
              defaultValue={provider.description}
              onChange={(e) => setProfileEdits({ ...profileEdits, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-brand-700 text-white font-bold text-sm"
          >
            Save Profile
          </button>
        </form>
      )}
    </div>
  );
};

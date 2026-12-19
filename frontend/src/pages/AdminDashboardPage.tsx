import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Briefcase,
  Calendar,
  Check,
  CreditCard,
  EyeOff,
  FolderKanban,
  MessageSquareWarning,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  BookingItem,
  PaymentItem,
  ProviderItem,
  ReviewItem,
  ServiceCategory,
} from '../services/marketplace';

interface AdminUserRow {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  isSuspended: boolean;
}

export const AdminDashboardPage: React.FC = () => {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<
    'analytics' | 'providers' | 'users' | 'categories' | 'bookings' | 'payments' | 'reviews'
  >('analytics');

  const [newCategory, setNewCategory] = useState({
    name: '',
    slug: '',
    description: '',
    icon: 'Wrench',
    startingPrice: 199,
  });

  const { data: analytics } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => (await api.get('/admin/analytics')).data.analytics,
  });

  const { data: providers = [] } = useQuery({
    queryKey: ['admin-providers'],
    queryFn: async () => (await api.get('/admin/providers')).data.providers as ProviderItem[],
    enabled: tab === 'providers' || tab === 'analytics',
  });

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => (await api.get('/admin/users')).data.users as AdminUserRow[],
    enabled: tab === 'users',
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () =>
      (await api.get('/categories?includeInactive=true')).data.categories as ServiceCategory[],
    enabled: tab === 'categories',
  });

  const { data: bookings = [] } = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: async () => (await api.get('/admin/bookings')).data.bookings as BookingItem[],
    enabled: tab === 'bookings',
  });

  const { data: payments = [] } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: async () => (await api.get('/admin/payments')).data.payments as PaymentItem[],
    enabled: tab === 'payments',
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: async () => (await api.get('/admin/reviews')).data.reviews as ReviewItem[],
    enabled: tab === 'reviews',
  });

  const reviewProvider = async (id: string, status: 'approved' | 'rejected' | 'suspended') => {
    try {
      const reason =
        status === 'rejected' || status === 'suspended'
          ? window.prompt(`Enter reason for ${status}:`) || 'Does not meet verification criteria'
          : '';
      await api.patch(`/admin/providers/${id}/review`, { status, reason });
      showToast(`Provider marked as ${status}.`, 'success');
      void queryClient.invalidateQueries({ queryKey: ['admin-providers'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const toggleSuspendUser = async (u: AdminUserRow) => {
    try {
      await api.patch(`/admin/users/${u._id}/suspend`, {
        isSuspended: !u.isSuspended,
        reason: !u.isSuspended ? 'Suspended by admin' : '',
      });
      showToast(u.isSuspended ? 'User reinstated.' : 'User suspended.', 'info');
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/categories', newCategory);
      showToast('Category added!', 'success');
      setNewCategory({ name: '', slug: '', description: '', icon: 'Wrench', startingPrice: 199 });
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Admin Operations Dashboard</h1>
        <p className="text-sm text-slate-600">
          Approve providers, manage categories, monitor bookings & payments, and moderate reviews.
        </p>
      </div>

      {/* Nav Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-200">
        {[
          { id: 'analytics', label: 'Overview', icon: BarChart3 },
          { id: 'providers', label: 'Providers & Approvals', icon: Briefcase },
          { id: 'users', label: 'Users', icon: Users },
          { id: 'categories', label: 'Categories', icon: FolderKanban },
          { id: 'bookings', label: 'Bookings', icon: Calendar },
          { id: 'payments', label: 'Payments', icon: CreditCard },
          { id: 'reviews', label: 'Review Moderation', icon: MessageSquareWarning },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold shrink-0 ${
                tab === item.id ? 'bg-brand-800 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Analytics Overview */}
      {tab === 'analytics' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Customers', value: analytics.totalCustomers },
              { label: 'Approved Providers', value: analytics.approvedProviders },
              { label: 'Pending Approvals', value: analytics.pendingProviders },
              { label: 'Total Bookings', value: analytics.totalBookings },
              { label: 'Captured Revenue', value: `₹${analytics.totalRevenue}` },
            ].map((card) => (
              <div key={card.label} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-soft">
                <span className="text-xs font-bold uppercase text-slate-400">{card.label}</span>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="font-bold text-slate-900 mb-4">Pending Provider Applications</h2>
            {providers.filter((p) => p.verificationStatus === 'pending').length === 0 ? (
              <p className="text-sm text-slate-500">All provider applications are up to date.</p>
            ) : (
              <div className="space-y-3">
                {providers
                  .filter((p) => p.verificationStatus === 'pending')
                  .map((p) => (
                    <div
                      key={p._id}
                      className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <h3 className="font-bold text-slate-900">
                          {p.userId?.fullName} — {p.profession}
                        </h3>
                        <p className="text-xs text-slate-600">
                          {p.city} ({p.serviceAreas.join(', ')}) • ₹{p.basePrice} • {p.experienceYears} yrs exp
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void reviewProvider(p._id, 'approved')}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => void reviewProvider(p._id, 'rejected')}
                          className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1"
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Providers Tab */}
      {tab === 'providers' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b">
              <tr>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Category / City</th>
                <th className="px-4 py-3">Base Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {providers.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{p.userId?.fullName}</p>
                    <p className="text-xs text-slate-500">{p.userId?.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{p.profession}</p>
                    <p className="text-xs text-slate-500">{p.city}</p>
                  </td>
                  <td className="px-4 py-3 font-bold">₹{p.basePrice}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.verificationStatus} />
                  </td>
                  <td className="px-4 py-3 flex flex-wrap gap-2">
                    {p.verificationStatus !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => void reviewProvider(p._id, 'approved')}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                      >
                        Approve
                      </button>
                    )}
                    {p.verificationStatus === 'pending' && (
                      <button
                        type="button"
                        onClick={() => void reviewProvider(p._id, 'rejected')}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold"
                      >
                        Reject
                      </button>
                    )}
                    {p.verificationStatus === 'approved' && (
                      <button
                        type="button"
                        onClick={() => void reviewProvider(p._id, 'suspended')}
                        className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 text-xs font-bold"
                      >
                        Suspend
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Users Tab */}
      {tab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="px-4 py-3 font-bold">{u.fullName}</td>
                  <td className="px-4 py-3 text-xs">
                    <div>{u.email}</div>
                    <div className="text-slate-500">{u.phone}</div>
                  </td>
                  <td className="px-4 py-3 capitalize font-semibold">{u.role}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.isSuspended ? 'suspended' : 'approved'} />
                  </td>
                  <td className="px-4 py-3">
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => void toggleSuspendUser(u)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-bold hover:bg-slate-50"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        {u.isSuspended ? 'Reinstate' : 'Suspend'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Categories Tab */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {categories.map((cat) => (
              <div key={cat._id} className="bg-white p-4 rounded-2xl border border-slate-200 flex justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">{cat.name}</h3>
                  <p className="text-xs text-slate-500">/{cat.slug} • From ₹{cat.startingPrice}</p>
                </div>
                <StatusBadge status={cat.isActive ? 'approved' : 'suspended'} />
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateCategory} className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3 h-fit">
            <h3 className="font-bold text-slate-900">Add Service Category</h3>
            <input
              type="text"
              required
              placeholder="Category Name (e.g., Pest Control)"
              value={newCategory.name}
              onChange={(e) =>
                setNewCategory({
                  ...newCategory,
                  name: e.target.value,
                  slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Slug (e.g., pest-control)"
              value={newCategory.slug}
              onChange={(e) => setNewCategory({ ...newCategory, slug: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <textarea
              rows={2}
              required
              placeholder="Short description..."
              value={newCategory.description}
              onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="number"
              required
              min={0}
              value={newCategory.startingPrice}
              onChange={(e) => setNewCategory({ ...newCategory, startingPrice: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-brand-700 text-white font-bold text-sm">
              Create Category
            </button>
          </form>
        </div>
      )}

      {/* Bookings Tab */}
      {tab === 'bookings' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b">
              <tr>
                <th className="px-4 py-3">Booking Code</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Service / Provider</th>
                <th className="px-4 py-3">Date & Slot</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {bookings.map((b) => (
                <tr key={b._id}>
                  <td className="px-4 py-3 font-mono text-xs">{b.bookingCode}</td>
                  <td className="px-4 py-3">{b.customerId?.fullName}</td>
                  <td className="px-4 py-3">
                    <div>{b.serviceTitle}</div>
                    <div className="text-xs text-slate-500">{b.providerId?.userId?.fullName}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {b.scheduledDate} • {b.timeSlot}
                  </td>
                  <td className="px-4 py-3 font-bold">₹{b.finalPrice}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Payments Tab */}
      {tab === 'payments' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b">
              <tr>
                <th className="px-4 py-3">TXN Code</th>
                <th className="px-4 py-3">Booking</th>
                <th className="px-4 py-3">Gateway</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3 font-mono text-xs">{p.transactionCode}</td>
                  <td className="px-4 py-3">{p.bookingId?.bookingCode || '-'}</td>
                  <td className="px-4 py-3 uppercase text-xs">{p.gateway}</td>
                  <td className="px-4 py-3 font-bold">₹{p.amount}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Review Moderation Tab */}
      {tab === 'reviews' && (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev._id}
              className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {rev.customerId?.fullName} → {rev.providerId?.userId?.fullName} ({rev.rating} ★)
                </p>
                <p className="text-sm text-slate-600 mt-1">{rev.comment}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await api.patch(`/admin/reviews/${rev._id}/moderate`, {
                    isHiddenByAdmin: !rev.isHiddenByAdmin,
                    moderationNote: 'Moderated by admin',
                  });
                  showToast(rev.isHiddenByAdmin ? 'Review restored.' : 'Review hidden.', 'info');
                  void queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold shrink-0"
              >
                <EyeOff className="h-3.5 w-3.5" />
                {rev.isHiddenByAdmin ? 'Restore Review' : 'Hide Review'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

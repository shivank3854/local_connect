import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { getCategoriesApi } from '../services/marketplace';
import { api, extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BHOPAL_LOCALITIES, SUPPORTED_CITIES } from '../context/LanguageContext';

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DEFAULT_SLOTS = ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM', '06:00 PM'];

export const ProviderRegisterPage: React.FC = () => {
  const { setSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategoriesApi,
  });

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    profession: '',
    categorySlug: 'electrician',
    experienceYears: 2,
    skillsText: '',
    description: '',
    city: 'Bhopal',
    serviceAreasText: 'Arera Colony, MP Nagar, Kolar Road',
    basePrice: 249,
    pricingUnit: 'per visit',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    slots: DEFAULT_SLOTS,
    docType: 'Aadhaar Card',
    docNumberMasked: '',
    docUrl: 'https://localconnect.in/docs/pending-upload',
  });

  const [loading, setLoading] = useState(false);

  const toggleDay = (day: string) => {
    setForm((prev) => ({
      ...prev,
      days: prev.days.includes(day) ? prev.days.filter((d) => d !== day) : [...prev.days, day],
    }));
  };

  const toggleLocalityChip = (loc: string) => {
    const existing = form.serviceAreasText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (existing.includes(loc)) {
      setForm({ ...form, serviceAreasText: existing.filter((x) => x !== loc).join(', ') });
    } else {
      setForm({ ...form, serviceAreasText: [...existing, loc].join(', ') });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }

    const skills = form.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const serviceAreas = form.serviceAreasText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (skills.length === 0) {
      showToast('Please enter at least one skill.', 'error');
      return;
    }
    if (serviceAreas.length === 0) {
      showToast('Please enter at least one service locality.', 'error');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        password: form.password,
        confirmPassword: form.confirmPassword,
        profession: form.profession,
        categorySlug: form.categorySlug,
        experienceYears: Number(form.experienceYears),
        skills,
        description: form.description,
        city: form.city,
        serviceAreas,
        basePrice: Number(form.basePrice),
        pricingUnit: form.pricingUnit,
        availability: {
          days: form.days,
          slots: form.slots,
        },
        verificationDocuments: [
          {
            docType: form.docType,
            docNumberMasked: form.docNumberMasked,
            url: form.docUrl,
          },
        ],
      };

      const { data } = await api.post('/providers/register', payload);
      setSession(data.token, data.user, data.provider);
      showToast(
        'Provider profile submitted! Your application is now pending admin verification.',
        'success'
      );
      navigate('/provider/dashboard');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Provider registration failed.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8 text-center">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-800 text-xs font-bold mb-3">
          <ShieldCheck className="h-4 w-4" /> Provider Onboarding
        </span>
        <h1 className="text-3xl font-extrabold text-slate-900">
          Become a Verified Local Connect Provider
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl mx-auto">
          Submit your professional details and service areas. Once reviewed and approved by our
          admin team, customers can discover and book you immediately.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-card space-y-8"
      >
        {/* Account Details */}
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2 mb-4">
            1. Personal & Account Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Rajesh Kumar"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="rajesh@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                10-digit Mobile Number *
              </label>
              <input
                type="tel"
                required
                pattern="[6-9][0-9]{9}"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="9826123456"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Confirm *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Service Details */}
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2 mb-4">
            2. Service & Pricing Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Service Category *
              </label>
              <select
                value={form.categorySlug}
                onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {categories.map((cat) => (
                  <option key={cat._id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Profession Title *
              </label>
              <input
                type="text"
                required
                value={form.profession}
                onChange={(e) => setForm({ ...form, profession: e.target.value })}
                placeholder="e.g., Certified Electrician / AC Technician"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Experience (Years) *
              </label>
              <input
                type="number"
                required
                min={0}
                max={60}
                value={form.experienceYears}
                onChange={(e) => setForm({ ...form, experienceYears: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Starting Price (₹) *
                </label>
                <input
                  type="number"
                  required
                  min={50}
                  value={form.basePrice}
                  onChange={(e) => setForm({ ...form, basePrice: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Unit</label>
                <select
                  value={form.pricingUnit}
                  onChange={(e) => setForm({ ...form, pricingUnit: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="per visit">per visit</option>
                  <option value="per hour">per hour</option>
                  <option value="per job">per job</option>
                  <option value="per session">per session</option>
                  <option value="per day">per day</option>
                </select>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Skills (comma-separated) *
              </label>
              <input
                type="text"
                required
                value={form.skillsText}
                onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
                placeholder="Wiring, MCB Repair, Fan Installation, Inverter Setup"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Service Description (min 20 chars) *
              </label>
              <textarea
                rows={3}
                required
                minLength={20}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe your work experience, tools, warranty, and service standards..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Location & Availability */}
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2 mb-4">
            3. Service Location & Availability
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Primary City *</label>
              <select
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {SUPPORTED_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Service Localities (comma-separated) *
              </label>
              <input
                type="text"
                required
                value={form.serviceAreasText}
                onChange={(e) => setForm({ ...form, serviceAreasText: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          {form.city === 'Bhopal' && (
            <div className="mt-3">
              <span className="text-xs font-semibold text-slate-500 block mb-1.5">
                Quick-add Bhopal localities:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {BHOPAL_LOCALITIES.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => toggleLocalityChip(loc)}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                      form.serviceAreasText.includes(loc)
                        ? 'bg-teal-50 border-teal-300 text-teal-800'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4">
            <label className="block text-xs font-bold text-slate-600 mb-2">Available Days</label>
            <div className="flex flex-wrap gap-2">
              {ALL_DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                    form.days.includes(day)
                      ? 'bg-brand-700 text-white border-brand-700'
                      : 'bg-white text-slate-600 border-slate-300'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Verification Docs */}
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2 mb-4">
            4. Identity Verification Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">ID Document Type</label>
              <select
                value={form.docType}
                onChange={(e) => setForm({ ...form, docType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Aadhaar Card">Aadhaar Card</option>
                <option value="PAN Card">PAN Card</option>
                <option value="Driving License">Driving License</option>
                <option value="Trade Certificate">Trade Certificate</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Masked ID Number (e.g., XXXX-XXXX-1234)
              </label>
              <input
                type="text"
                value={form.docNumberMasked}
                onChange={(e) => setForm({ ...form, docNumberMasked: e.target.value })}
                placeholder="XXXX-XXXX-4567"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            You can also upload supporting document scans or portfolio photos directly from your
            Provider Dashboard after registering.
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md disabled:opacity-60 transition"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Submitting Application...
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" /> Submit Provider Application
            </>
          )}
        </button>
      </form>
    </div>
  );
};

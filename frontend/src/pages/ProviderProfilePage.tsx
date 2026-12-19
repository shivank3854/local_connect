import React, { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { getProviderByIdApi } from '../services/marketplace';
import { BookingModal } from '../components/booking/BookingModal';
import { EmptyState } from '../components/common/EmptyState';

export const ProviderProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const [openBooking, setOpenBooking] = useState(searchParams.get('book') === '1');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['provider-profile', id],
    queryFn: () => getProviderByIdApi(id!),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 space-y-6">
        <div className="h-48 rounded-3xl bg-white border border-slate-200 animate-pulse" />
        <div className="h-64 rounded-3xl bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  if (isError || !data?.provider) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          title="Provider Profile Unavailable"
          description="This provider profile could not be found or is awaiting verification."
          action={
            <Link
              to="/services"
              className="px-5 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-semibold"
            >
              Browse Services
            </Link>
          }
        />
      </div>
    );
  }

  const { provider, services, reviews } = data;
  const displayName = provider.userId?.fullName || provider.profession;
  const avatar = provider.profileImage || provider.userId?.profileImage;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/services"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700 mb-6"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Services
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left/Main Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Header Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-soft">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="h-24 w-24 rounded-3xl bg-gradient-to-br from-brand-700 to-teal-600 text-white text-3xl font-extrabold flex items-center justify-center overflow-hidden shrink-0">
                {avatar ? (
                  <img src={avatar} alt={displayName} className="h-full w-full object-cover" />
                ) : (
                  displayName.charAt(0).toUpperCase()
                )}
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                    {displayName}
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Verified Pro
                  </span>
                </div>
                <p className="text-base font-semibold text-brand-700 mt-0.5">
                  {provider.profession} • {provider.categoryId?.name}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                    <Star className="h-4 w-4 fill-amber-400" />
                    {provider.averageRating > 0 ? provider.averageRating.toFixed(1) : 'New'} (
                    {provider.totalReviews} reviews)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="h-4 w-4 text-slate-400" />
                    {provider.experienceYears} years experience
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4 text-teal-600" />
                    {provider.city}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-100">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">
                About Professional
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">{provider.description}</p>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Skills & Expertise
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {provider.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Service Areas in {provider.city}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {provider.serviceAreas.map((area) => (
                      <span
                        key={area}
                        className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 text-xs font-semibold"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Offered Services */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-soft">
            <h2 className="text-lg font-extrabold text-slate-900 mb-4">Services & Pricing</h2>
            {services.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">{provider.profession}</p>
                  <p className="text-xs text-slate-500">{provider.pricingUnit}</p>
                </div>
                <span className="text-lg font-extrabold text-brand-800">₹{provider.basePrice}</span>
              </div>
            ) : (
              <div className="space-y-3">
                {services.map((srv) => (
                  <div
                    key={srv._id}
                    className="p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <h3 className="font-bold text-slate-900">{srv.title}</h3>
                      {srv.description && (
                        <p className="text-xs text-slate-600 mt-1">{srv.description}</p>
                      )}
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 mt-1.5">
                        <Clock className="h-3 w-3" /> Approx. {srv.estimatedDurationMins} mins
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xl font-extrabold text-brand-800">₹{srv.price}</span>
                      <span className="block text-[11px] text-slate-500">{srv.pricingUnit}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Portfolio Images */}
          {provider.portfolioImages.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-soft">
              <h2 className="text-lg font-extrabold text-slate-900 mb-4">Work Portfolio</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {provider.portfolioImages.map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    alt={`Work sample ${i + 1}`}
                    className="h-36 w-full object-cover rounded-xl border border-slate-200"
                  />
                ))}
              </div>
            </div>
          )}

          {/* Customer Reviews */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-soft">
            <h2 className="text-lg font-extrabold text-slate-900 mb-4">
              Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">
                No reviews yet. Be the first customer to review after booking!
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev._id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900">
                        {rev.customerId?.fullName || 'Customer'}
                      </span>
                      <div className="flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-amber-400" />
                        ))}
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-slate-700">{rev.comment}</p>
                    {rev.providerReply && (
                      <div className="mt-3 pl-3 border-l-2 border-teal-500 text-xs text-slate-600">
                        <span className="font-bold text-teal-800">Provider Reply: </span>
                        {rev.providerReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sticky Booking Sidebar */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 bg-white rounded-3xl border border-slate-200 p-6 shadow-card space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Standard Visit Fee
              </span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-slate-900">₹{provider.basePrice}</span>
                <span className="text-sm text-slate-500">{provider.pricingUnit}</span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-600 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-2 font-semibold text-slate-800">
                <Calendar className="h-4 w-4 text-brand-700" />
                Working Days: {provider.availability.days.join(', ')}
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-teal-600" />
                Slots: {provider.availability.slots.join(', ')}
              </div>
              <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                <ShieldCheck className="h-4 w-4" />
                {provider.isAvailable ? 'Currently Accepting Bookings' : 'Temporarily Unavailable'}
              </div>
            </div>

            <button
              type="button"
              disabled={!provider.isAvailable}
              onClick={() => setOpenBooking(true)}
              className="w-full py-3.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md disabled:opacity-50 transition"
            >
              {provider.isAvailable ? 'Book Service Now' : 'Currently Unavailable'}
            </button>
          </div>
        </div>
      </div>

      {openBooking && (
        <BookingModal
          provider={provider}
          services={services}
          onClose={() => setOpenBooking(false)}
        />
      )}
    </div>
  );
};

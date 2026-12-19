import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsUp,
  Users,
} from 'lucide-react';
import {
  getCategoriesApi,
  getProvidersApi,
  getPublicTestimonialsApi,
  ProviderItem,
} from '../services/marketplace';
import { SUPPORTED_CITIES, useLanguage } from '../context/LanguageContext';
import { CategoryIcon } from '../components/common/CategoryIcon';
import { ProviderCard } from '../components/providers/ProviderCard';
import { SkeletonCard } from '../components/common/SkeletonCard';
import { AiAssistantWidget } from '../components/ai/AiAssistantWidget';
import { BookingModal } from '../components/booking/BookingModal';

export const HomePage: React.FC = () => {
  const { t, language, selectedCity, setSelectedCity } = useLanguage();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [bookingProvider, setBookingProvider] = useState<ProviderItem | null>(null);

  const { data: categories = [], isLoading: loadingCats } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategoriesApi,
  });

  const { data: topProvidersData, isLoading: loadingProviders } = useQuery({
    queryKey: ['top-providers', selectedCity],
    queryFn: () =>
      getProvidersApi({
        city: selectedCity,
        sort: 'rating',
        limit: 6,
      }),
  });

  const { data: testimonials = [] } = useQuery({
    queryKey: ['public-testimonials'],
    queryFn: getPublicTestimonialsApi,
  });

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    if (selectedCity) params.set('city', selectedCity);
    navigate(`/services?${params.toString()}`);
  };

  const popularCategories = categories.filter((c) => c.isPopular).slice(0, 8);
  const topProviders = topProvidersData?.providers || [];

  return (
    <div>
      {/* B. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-teal-800 text-white">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_top_right,_#2dd4bf,_transparent_50%)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 relative">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-teal-200 mb-6">
              <MapPin className="h-3.5 w-3.5" />
              Now serving Bhopal & Tier-2/3 cities across India
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              {t('heroHeadline')}
            </h1>
            <p className="mt-5 text-lg sm:text-xl text-blue-100 max-w-2xl leading-relaxed">
              {t('heroSubheading')}
            </p>

            {/* Search Bar + City Selector */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-8 bg-white rounded-2xl p-2 shadow-2xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-slate-900"
            >
              <div className="flex items-center gap-2 px-3 py-2.5 sm:border-r border-slate-200 sm:w-44">
                <MapPin className="h-4 w-4 text-teal-600 shrink-0" />
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  aria-label="Hero Location Selector"
                  className="w-full bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
                >
                  {SUPPORTED_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1 flex items-center gap-2 px-3 py-2">
                <Search className="h-4 w-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('searchPlaceholder')}
                  className="w-full text-sm focus:outline-none placeholder:text-slate-400"
                />
              </div>

              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm transition shrink-0"
              >
                {t('searchBtn')}
              </button>
            </form>

            {/* Hero CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                to="/services"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-brand-900 font-bold text-sm hover:bg-blue-50 shadow-md transition"
              >
                {t('exploreServices')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/become-provider"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition"
              >
                {t('becomeProvider')}
              </Link>
              <Link
                to="/ai-assistant"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-200 hover:text-white transition"
              >
                <Sparkles className="h-4 w-4" />
                Try AI Matchmaker
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* C. POPULAR SERVICES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
              Everyday Essentials
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">
              {t('popularServices')}
            </h2>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            View all {categories.length} categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingCats ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : popularCategories.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Service categories will appear here once initialized.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {popularCategories.map((cat) => (
              <Link
                key={cat._id}
                to={`/services/${cat.slug}`}
                className="group bg-white rounded-2xl border border-slate-200 p-5 shadow-soft hover:shadow-card hover:border-teal-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="h-12 w-12 rounded-2xl bg-brand-50 text-brand-700 group-hover:bg-teal-600 group-hover:text-white transition-colors flex items-center justify-center">
                      <CategoryIcon name={cat.icon} className="h-6 w-6" />
                    </div>
                    <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full">
                      {t('startingAt')} ₹{cat.startingPrice}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    {language === 'hi' && cat.nameHi ? cat.nameHi : cat.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">{cat.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-brand-700">
                  <span>
                    {cat.providerCount || 0} verified pros
                  </span>
                  <span className="inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    Explore <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* D. HOW IT WORKS */}
      <section className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
              Simple & Transparent
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">
              {t('howItWorks')}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Book trusted professionals in 5 easy steps with upfront pricing and verified reviews.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {[
              { step: '01', title: 'Search for a Service', desc: 'Pick a category or ask our AI assistant.' },
              { step: '02', title: 'Compare Providers', desc: 'Check ratings, experience & locality coverage.' },
              { step: '03', title: 'Book a Provider', desc: 'Choose your date, slot & service address.' },
              { step: '04', title: 'Get Service Completed', desc: 'Track status updates until job completion.' },
              { step: '05', title: 'Leave a Review', desc: 'Share genuine feedback to help your city.' },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-slate-50 rounded-2xl border border-slate-200/80 p-5 relative"
              >
                <span className="text-xs font-extrabold text-teal-600 bg-teal-50 px-2.5 py-1 rounded-full">
                  Step {item.step}
                </span>
                <h3 className="mt-3 text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* E. TOP-RATED PROVIDERS (FROM DATABASE) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
              Verified Professionals in {selectedCity}
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">
              {t('topRatedProviders')}
            </h2>
          </div>
          <Link
            to={`/services?city=${encodeURIComponent(selectedCity)}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            Browse all in {selectedCity} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingProviders ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : topProviders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <p className="text-base font-semibold text-slate-800">
              No verified providers listed in {selectedCity} yet.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Explore other cities or apply as a service provider to get started!
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                to="/services?city=all"
                className="px-4 py-2 rounded-xl bg-brand-700 text-white text-sm font-semibold"
              >
                Browse All Cities
              </Link>
              <Link
                to="/become-provider"
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold"
              >
                Become a Provider
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {topProviders.map((prov) => (
              <ProviderCard
                key={prov._id}
                provider={prov}
                onBook={(p) => setBookingProvider(p)}
              />
            ))}
          </div>
        )}
      </section>

      {/* F. WHY LOCAL CONNECT */}
      <section className="bg-brand-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold">{t('whyLocalConnect')}</h2>
            <p className="mt-2 text-sm text-blue-200">
              Built specifically for neighborhood reliability across Indian cities.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {[
              { icon: Users, title: 'Local Professionals', desc: 'Verified pros who know your locality.' },
              { icon: BadgeCheck, title: 'Transparent Pricing', desc: 'Clear upfront rates in ₹ with zero hidden fees.' },
              { icon: CalendarCheck, title: 'Easy Booking', desc: 'Real-time date & time slot availability.' },
              { icon: ThumbsUp, title: 'Customer Reviews', desc: 'Only verified completed bookings can review.' },
              { icon: CreditCard, title: 'Convenient Payments', desc: 'UPI, cards, net banking with secure verification.' },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl bg-white/10 border border-white/15 p-5 backdrop-blur-sm"
                >
                  <Icon className="h-7 w-7 text-teal-300 mb-3" />
                  <h3 className="font-bold text-base">{feat.title}</h3>
                  <p className="mt-1.5 text-xs text-blue-100 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* G. AI RECOMMENDATION SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-bold mb-3">
              <Sparkles className="h-3.5 w-3.5" />
              Powered by Real Database Matching
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {t('aiAssistantTitle')}
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Not sure which category to pick? Tell our assistant in plain English or Hinglish what
              you need—from a leaking bathroom tap to a class 10 maths tutor—and get matched only
              with real, admin-verified professionals in your city.
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                Extracts service type, location & specific needs automatically
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                Explains why each provider is recommended for your job
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal-600 shrink-0" />
                Zero invented profiles—100% live marketplace data
              </li>
            </ul>
          </div>
          <div className="lg:col-span-7">
            <AiAssistantWidget compact />
          </div>
        </div>
      </section>

      {/* H. BECOME A PROVIDER SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-3xl bg-gradient-to-r from-teal-700 to-brand-800 text-white p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-8 shadow-card">
          <div className="max-w-xl">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-200">
              Grow Your Local Business
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold">
              Are you a skilled technician, tutor, or household service expert?
            </h2>
            <p className="mt-3 text-sm text-blue-100 leading-relaxed">
              Join Local Connect to receive verified customer bookings in Bhopal and nearby cities,
              manage your schedule, and track your earnings—all from one dashboard.
            </p>
          </div>
          <div className="shrink-0">
            <Link
              to="/become-provider"
              className="inline-flex items-center gap-2 px-7 py-4 rounded-2xl bg-white text-brand-900 font-bold text-sm hover:bg-teal-50 shadow-lg transition"
            >
              Register as a Service Provider
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* I. GENUINE TESTIMONIALS FROM DATABASE */}
      <section className="bg-white border-t border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
              Verified Booking Feedback
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">
              {t('reviewsTitle')}
            </h2>
          </div>

          {testimonials.length === 0 ? (
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Customer reviews from completed bookings will appear here automatically.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((rev) => (
                <div
                  key={rev._id}
                  className="bg-slate-50 rounded-2xl border border-slate-200 p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1 text-amber-500 mb-3">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-4 w-4 fill-amber-400" />
                      ))}
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">"{rev.comment}"</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-200/80 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">
                      {rev.customerId?.fullName || 'Verified Customer'}
                    </span>
                    <span className="text-slate-500">
                      {rev.providerId?.profession} • {rev.providerId?.city}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {bookingProvider && (
        <BookingModal
          provider={bookingProvider}
          onClose={() => setBookingProvider(null)}
        />
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Filter, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import {
  getCategoriesApi,
  getProvidersApi,
  ProviderItem,
} from '../services/marketplace';
import { BHOPAL_LOCALITIES, SUPPORTED_CITIES, useLanguage } from '../context/LanguageContext';
import { ProviderCard } from '../components/providers/ProviderCard';
import { SkeletonCard } from '../components/common/SkeletonCard';
import { EmptyState } from '../components/common/EmptyState';
import { CategoryIcon } from '../components/common/CategoryIcon';
import { BookingModal } from '../components/booking/BookingModal';

export const ServicesPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { selectedCity } = useLanguage();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [city, setCity] = useState(searchParams.get('city') || selectedCity || 'all');
  const [locality, setLocality] = useState(searchParams.get('locality') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [availableOnly, setAvailableOnly] = useState(searchParams.get('available') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') || 'popular');
  const [page, setPage] = useState(1);
  const [bookingProvider, setBookingProvider] = useState<ProviderItem | null>(null);

  useEffect(() => {
    setPage(1);
  }, [slug, city, locality, maxPrice, minRating, availableOnly, sort]);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategoriesApi,
  });

  const activeCategory = slug ? categories.find((c) => c.slug === slug) : undefined;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [
      'providers-discovery',
      slug,
      search,
      city,
      locality,
      maxPrice,
      minRating,
      availableOnly,
      sort,
      page,
    ],
    queryFn: () =>
      getProvidersApi({
        category: slug || undefined,
        search: search.trim() || undefined,
        city: city === 'all' ? undefined : city,
        locality: locality.trim() || undefined,
        maxPrice: maxPrice || undefined,
        minRating: minRating || undefined,
        available: availableOnly ? 'true' : undefined,
        sort,
        page,
        limit: 12,
      }),
  });

  const providers = data?.providers || [];
  const pagination = data?.pagination;

  const resetFilters = () => {
    setSearch('');
    setCity('all');
    setLocality('');
    setMaxPrice('');
    setMinRating('');
    setAvailableOnly(false);
    setSort('popular');
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-700 mb-1">
            <Link to="/services" className="hover:underline">
              All Services
            </Link>
            {activeCategory && (
              <>
                <span>/</span>
                <span>{activeCategory.name}</span>
              </>
            )}
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            {activeCategory ? `${activeCategory.name} Professionals` : 'Explore Local Services'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {activeCategory
              ? activeCategory.description
              : 'Discover verified electricians, plumbers, tutors, cleaners & more near you.'}
          </p>
        </div>

        <Link
          to="/ai-assistant"
          className="px-4 py-2.5 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold hover:bg-teal-100 transition self-start"
        >
          Not sure? Ask AI Assistant →
        </Link>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6">
        <Link
          to="/services"
          className={`px-4 py-2 rounded-full text-xs font-semibold shrink-0 border transition ${
            !slug
              ? 'bg-brand-700 text-white border-brand-700'
              : 'bg-white text-slate-700 border-slate-200 hover:border-brand-400'
          }`}
        >
          All Categories
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat._id}
            to={`/services/${cat.slug}`}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold shrink-0 border transition ${
              slug === cat.slug
                ? 'bg-brand-700 text-white border-brand-700'
                : 'bg-white text-slate-700 border-slate-200 hover:border-brand-400'
            }`}
          >
            <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" />
            {cat.name}
          </Link>
        ))}
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-soft mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search profession, skill, or name..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div className="relative">
            <MapPin className="h-4 w-4 text-teal-600 absolute left-3 top-3" />
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
            >
              <option value="all">All Cities</option>
              {SUPPORTED_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <input
              type="text"
              list="locality-suggestions"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              placeholder="Locality (e.g., Arera Colony)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
            <datalist id="locality-suggestions">
              {BHOPAL_LOCALITIES.map((loc) => (
                <option key={loc} value={loc} />
              ))}
            </datalist>
          </div>

          <div>
            <select
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
            >
              <option value="">Any Price</option>
              <option value="250">Under ₹250</option>
              <option value="500">Under ₹500</option>
              <option value="1000">Under ₹1,000</option>
              <option value="2000">Under ₹2,000</option>
            </select>
          </div>

          <div>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
            >
              <option value="popular">Sort: Popularity</option>
              <option value="rating">Sort: Highest Rated</option>
              <option value="price_asc">Sort: Price Low to High</option>
              <option value="price_desc">Sort: Price High to Low</option>
            </select>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="rounded text-teal-600"
              />
              Available now only
            </label>

            <div className="inline-flex items-center gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
              <span className="text-slate-600 font-medium">Min Rating:</span>
              <select
                value={minRating}
                onChange={(e) => setMinRating(e.target.value)}
                className="border border-slate-200 rounded-lg px-2 py-1 bg-white"
              >
                <option value="">All</option>
                <option value="4">4.0+ Stars</option>
                <option value="4.5">4.5+ Stars</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
          >
            <Filter className="h-3.5 w-3.5" /> Reset Filters
          </button>
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          title="Could not load service providers"
          description="There was a temporary issue connecting to the server."
          action={
            <button
              type="button"
              onClick={() => void refetch()}
              className="px-4 py-2 rounded-xl bg-brand-700 text-white text-sm font-semibold"
            >
              Retry
            </button>
          }
        />
      ) : providers.length === 0 ? (
        <EmptyState
          title="No matching verified providers found"
          description="Try clearing some filters, switching to All Cities, or ask our AI Assistant for recommendations."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-semibold"
            >
              Show All Providers
            </button>
          }
        />
      ) : (
        <>
          <p className="text-xs font-semibold text-slate-500 mb-4">
            Showing {providers.length} of {pagination?.total || providers.length} verified provider(s)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {providers.map((prov) => (
              <ProviderCard
                key={prov._id}
                provider={prov}
                onBook={(p) => setBookingProvider(p)}
              />
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              {Array.from({ length: pagination.totalPages }).map((_, idx) => {
                const pNum = idx + 1;
                return (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`px-3.5 py-2 rounded-xl text-sm font-semibold ${
                      page === pNum
                        ? 'bg-brand-700 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {pNum}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {bookingProvider && (
        <BookingModal provider={bookingProvider} onClose={() => setBookingProvider(null)} />
      )}
    </div>
  );
};

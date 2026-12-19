import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, MapPin, Star, Briefcase } from 'lucide-react';
import { ProviderItem } from '../../services/marketplace';

interface ProviderCardProps {
  provider: ProviderItem;
  onBook?: (provider: ProviderItem) => void;
}

export const ProviderCard: React.FC<ProviderCardProps> = ({ provider, onBook }) => {
  const displayName = provider.userId?.fullName || provider.profession;
  const avatar = provider.profileImage || provider.userId?.profileImage;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft hover:shadow-card hover:border-brand-200 transition-all flex flex-col justify-between">
      <div>
        <div className="flex items-start gap-3.5">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-brand-700 to-teal-600 text-white font-bold text-lg flex items-center justify-center overflow-hidden shrink-0">
            {avatar ? (
              <img src={avatar} alt={displayName} className="h-full w-full object-cover" />
            ) : (
              displayName.charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="text-base font-bold text-slate-900 truncate">{displayName}</h3>
              <CheckCircle2
                className="h-4 w-4 text-teal-600 shrink-0"
                aria-label="Verified Provider"
              />
            </div>
            <p className="text-sm font-medium text-brand-700 truncate">{provider.profession}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                {provider.averageRating > 0 ? provider.averageRating.toFixed(1) : 'New'}
                {provider.totalReviews > 0 && (
                  <span className="text-slate-500 font-normal">({provider.totalReviews})</span>
                )}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                {provider.experienceYears} yrs exp
              </span>
            </div>
          </div>
        </div>

        <p className="mt-3 text-sm text-slate-600 line-clamp-2">{provider.description}</p>

        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 text-teal-600 shrink-0" />
          <span className="truncate">
            {provider.city} • {provider.serviceAreas.slice(0, 3).join(', ')}
          </span>
        </div>

        {provider.skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {provider.skills.slice(0, 3).map((skill) => (
              <span
                key={skill}
                className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
        <div>
          <span className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold block">
            Starting at
          </span>
          <span className="text-lg font-extrabold text-slate-900">
            ₹{provider.basePrice}
            <span className="text-xs font-medium text-slate-500"> /{provider.pricingUnit.replace('per ', '')}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/providers/${provider._id}`}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Profile
          </Link>
          {onBook ? (
            <button
              type="button"
              onClick={() => onBook(provider)}
              disabled={!provider.isAvailable}
              className="px-3.5 py-2 rounded-xl bg-brand-700 text-white text-xs font-semibold hover:bg-brand-800 disabled:opacity-50 transition"
            >
              {provider.isAvailable ? 'Book Now' : 'Unavailable'}
            </button>
          ) : (
            <Link
              to={`/providers/${provider._id}?book=1`}
              className="px-3.5 py-2 rounded-xl bg-brand-700 text-white text-xs font-semibold hover:bg-brand-800 transition"
            >
              Book Now
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

import React from 'react';

interface BrandLogoProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
  showText = true,
  size = 'md',
  inverted = false,
}) => {
  const iconSizes = {
    sm: 'h-7 w-7',
    md: 'h-9 w-9',
    lg: 'h-11 w-11',
  };

  const textSizes = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${iconSizes[size]} shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="brand-logo-grad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#0D9488" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#brand-logo-grad)" />
        <path
          d="M32 15C23.716 15 17 21.716 17 30C17 39.8 32 50 32 50C32 50 47 39.8 47 30C47 21.716 40.284 15 32 15ZM32 35.5C28.962 35.5 26.5 33.038 26.5 30C26.5 26.962 28.962 24.5 32 24.5C35.038 24.5 37.5 26.962 37.5 30C37.5 33.038 35.038 35.5 32 35.5Z"
          fill="white"
        />
        <circle cx="32" cy="30" r="3.5" fill="#14B8A6" />
      </svg>
      {showText && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-extrabold tracking-tight ${textSizes[size]} ${
              inverted ? 'text-white' : 'text-brand-800'
            }`}
          >
            Local<span className={inverted ? 'text-teal-300' : 'text-teal-600'}>Connect</span>
          </span>
          <span
            className={`text-[10px] font-medium tracking-wide uppercase ${
              inverted ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Trusted Nearby Pros
          </span>
        </div>
      )}
    </div>
  );
};

import React from "react";

interface BrandLogoProps {
  iconOnly?: boolean;
  subtitle?: string;
}

export default function BrandLogo({ iconOnly = false, subtitle }: BrandLogoProps) {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className="w-10 h-10 shrink-0 drop-shadow-xs"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="brandTealGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F766E" />
            <stop offset="100%" stopColor="#065F46" />
          </linearGradient>
          <linearGradient id="brandCoralGrad" x1="22" y1="26" x2="46" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
        </defs>
        <path
          d="M32 4C18.745 4 8 14.52 8 27.5C8 42.8 27.6 57.2 30.6 59.3C31.44 59.9 32.56 59.9 33.4 59.3C36.4 57.2 56 42.8 56 27.5C56 14.52 45.255 4 32 4Z"
          fill="url(#brandTealGrad)"
        />
        <path
          d="M19 27.5L32 16.5L45 27.5"
          stroke="#FFFFFF"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M24.5 31.5L29.8 36.8L41 25.5"
          stroke="url(#brandCoralGrad)"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="11.5" r="2.3" fill="#FDBA74" />
      </svg>

      {!iconOnly && (
        <div>
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-xl tracking-tight leading-none">
              <span className="text-slate-900">Sahi</span>
              <span className="text-teal-700">Thikana</span>
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200">
              0% Brokerage
            </span>
          </div>
          {subtitle && (
            <div className="text-[11px] text-teal-800 font-medium hidden sm:block mt-0.5">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

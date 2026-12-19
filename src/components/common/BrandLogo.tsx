interface BrandLogoProps {
  compact?: boolean;
  showText?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, showText = true, className = '' }: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-8 w-8 shrink-0"
      >
        <defs>
          <linearGradient id="rubayLogoGrad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop stopColor="#1E3A8A" />
            <stop offset="0.55" stopColor="#2563EB" />
            <stop offset="1" stopColor="#0EA5E9" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#rubayLogoGrad)" />
        {/* Neural circuit / brain hemispheres */}
        <path
          d="M32 14C23.7 14 17 20.5 17 28.4C17 33.4 19.7 37.8 23.8 40.3L21.5 50L32 45.2L42.5 50L40.2 40.3C44.3 37.8 47 33.4 47 28.4C47 20.5 40.3 14 32 14Z"
          stroke="#E0F2FE"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Writing nib inside */}
        <path
          d="M32 21L36.5 31L32 37.5L27.5 31L32 21Z"
          fill="#E0F2FE"
        />
        <circle cx="32" cy="30" r="1.8" fill="#1E3A8A" />
      </svg>
      {showText && (
        <span className="font-display font-bold tracking-tight text-[#061634] dark:text-sky-50 whitespace-nowrap">
          {compact ? "It's Rubay Content Writer" : "It's Rubay Content Writer"}
        </span>
      )}
    </span>
  );
}

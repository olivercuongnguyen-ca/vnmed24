export function TealArchBackdrop() {
  return (
    <div
      aria-hidden="true"
      data-testid="shared-teal-backdrop"
      className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[365px] overflow-hidden"
    >
      {/* Full, soft cubic-bezier MyVinmec-style teal arch over clean white canvas */}
      <svg
        viewBox="0 0 390 365"
        preserveAspectRatio="none"
        className="block h-full w-full"
      >
        <defs>
          <linearGradient id="vnmed-teal-arch-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00A896" />
            <stop offset="100%" stopColor="#1FA79A" />
          </linearGradient>
        </defs>
        <path
          d="M0 0 H390 V300 C295 377 95 377 0 300 Z"
          fill="url(#vnmed-teal-arch-grad)"
        />
      </svg>

      {/* Subtle decorative medical shapes (non-stretched) */}
      <svg
        viewBox="0 0 390 365"
        preserveAspectRatio="xMidYMin slice"
        fill="none"
        className="absolute inset-0 h-full w-full opacity-[0.1]"
      >
        <path d="M-16 14C24 8 54 34 50 74C10 76 -20 50 -16 14Z" fill="#FFFFFF" />
        <path d="M398 168C354 164 322 196 326 236C368 238 400 208 398 168Z" fill="#FFFFFF" />
        <path d="M56 196V214M47 205H65" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M332 22V40M323 31H341" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="96" cy="28" r="6" stroke="#FFFFFF" strokeWidth="2.5" />
      </svg>
    </div>
  )
}

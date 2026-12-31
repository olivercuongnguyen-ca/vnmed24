export function TealArchBackdrop() {
  return (
    <div
      aria-hidden="true"
      data-testid="shared-teal-backdrop"
      className="pointer-events-none absolute -left-[2px] -right-[2px] top-0 z-0 h-[365px]"
    >
      <svg
        viewBox="0 0 390 365"
        preserveAspectRatio="none"
        className="block h-full w-full overflow-visible"
      >
        <path
          d="M-2 0 H392 V300 C295 377 95 377 -2 300 Z"
          fill="#00A896"
        />
      </svg>
    </div>
  )
}

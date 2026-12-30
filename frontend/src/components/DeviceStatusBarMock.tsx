export type StatusBarStyle = "off" | "notch" | "dynamic-island"

export interface DeviceStatusBarMockProps {
  visible: boolean
  styleType: StatusBarStyle
  variant?: "light" | "dark"
  surface?: "transparent" | "surface"
  time?: string
}

export function DeviceStatusBarMock({
  visible,
  styleType,
  variant = "light",
  surface = "transparent",
  time = "9:41",
}: DeviceStatusBarMockProps) {
  if (!visible || styleType === "off") return null

  const isIsland = styleType === "dynamic-island"
  const isDark = variant === "dark"

  const heightClass = isIsland ? "h-[54px]" : "h-[44px]"
  const colorClass = isDark ? "text-[#F8FAFC]" : "text-[#0F172A]"
  const bgClass = isDark
    ? "bg-transparent"
    : surface === "surface"
      ? "bg-[#F4F8FB]/90 backdrop-blur-sm"
      : "bg-transparent"
  const paddingYClass = isIsland ? "pt-[11px]" : "pt-[6px]"

  return (
    <div
      data-testid="device-status-bar-mock"
      data-style={styleType}
      data-variant={variant}
      aria-hidden="true"
      className={`fixed top-0 left-0 right-0 z-[65] pointer-events-none select-none vnmed-preview-only ${heightClass} ${bgClass} ${colorClass}`}
    >
      <div className={`relative w-full h-full px-6 flex items-start justify-between ${paddingYClass}`}>
        {/* Left: Time */}
        <span className="font-semibold text-[14px] leading-[30px] tabular-nums tracking-tight shrink-0">
          {time}
        </span>

        {/* Center: Notch or Dynamic Island */}
        {isIsland ? (
          <div className="absolute top-[11px] left-1/2 -translate-x-1/2 w-[114px] h-[30px] bg-[#0B0F17] rounded-full flex items-center justify-end pr-2.5 shadow-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1E293B] ring-1 ring-white/10" />
          </div>
        ) : (
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[134px] h-[26px] bg-[#0B0F17] rounded-b-[18px] flex items-center justify-center shadow-sm">
            <span className="w-10 h-1 rounded-full bg-[#1E293B]" />
          </div>
        )}

        {/* Right: Cellular, Wi-Fi, Battery */}
        <div className="flex items-center gap-1.5 h-[30px] shrink-0">
          {/* Cellular signal (4 bars) */}
          <svg
            width="17"
            height="11"
            viewBox="0 0 17 11"
            fill="currentColor"
            className="block"
          >
            <rect x="0" y="7" width="3" height="4" rx="0.8" />
            <rect x="4.5" y="5" width="3" height="6" rx="0.8" />
            <rect x="9" y="2.5" width="3" height="8.5" rx="0.8" />
            <rect x="13.5" y="0" width="3" height="11" rx="0.8" />
          </svg>

          {/* Wi-Fi */}
          <svg
            width="15"
            height="11"
            viewBox="0 0 15 11"
            fill="none"
            className="block"
          >
            <path
              d="M7.5 2.4C9.7 2.4 11.7 3.2 13.2 4.6L14.4 3.3C12.6 1.6 10.2 0.6 7.5 0.6C4.8 0.6 2.4 1.6 0.6 3.3L1.8 4.6C3.3 3.2 5.3 2.4 7.5 2.4Z"
              fill="currentColor"
            />
            <path
              d="M7.5 5.4C8.9 5.4 10.2 5.9 11.2 6.8L12.4 5.5C11.1 4.3 9.4 3.6 7.5 3.6C5.6 3.6 3.9 4.3 2.6 5.5L3.8 6.8C4.8 5.9 6.1 5.4 7.5 5.4Z"
              fill="currentColor"
            />
            <path
              d="M7.5 10.4L9.6 8.2C9.1 7.7 8.3 7.4 7.5 7.4C6.7 7.4 5.9 7.7 5.4 8.2L7.5 10.4Z"
              fill="currentColor"
            />
          </svg>

          {/* Battery */}
          <svg
            width="24"
            height="11.5"
            viewBox="0 0 24 11.5"
            fill="none"
            className="block"
          >
            <rect
              x="0.75"
              y="0.75"
              width="19.5"
              height="10"
              rx="2.6"
              stroke="currentColor"
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
            <rect x="2.4" y="2.4" width="14.6" height="6.7" rx="1.3" fill="currentColor" />
            <path
              d="M21.8 3.9V7.6C22.6 7.3 23.1 6.6 23.1 5.75C23.1 4.9 22.6 4.2 21.8 3.9Z"
              fill="currentColor"
              fillOpacity="0.45"
            />
          </svg>
        </div>
      </div>
    </div>
  )
}

export interface DeviceHomeIndicatorMockProps {
  visible: boolean
  variant?: "light" | "dark"
}

export function DeviceHomeIndicatorMock({
  visible,
  variant = "light",
}: DeviceHomeIndicatorMockProps) {
  if (!visible) return null

  const barClass = variant === "dark" ? "bg-white/85" : "bg-[#0F172A]/80"

  return (
    <div
      data-testid="device-home-indicator-mock"
      data-variant={variant}
      aria-hidden="true"
      className="fixed bottom-0 left-0 right-0 z-[65] h-[20px] pointer-events-none select-none vnmed-preview-only flex items-end justify-center pb-[6px]"
    >
      <span className={`w-[134px] h-[5px] rounded-full ${barClass}`} />
    </div>
  )
}

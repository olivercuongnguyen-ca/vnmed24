import type { ReactNode } from "react"

export function MobileFrame({
  children,
  dark = false,
}: {
  children: ReactNode
  dark?: boolean
}) {
  return (
    <div
      id="vnmed24-pwa-frame"
      className={`relative w-full h-[100dvh] min-h-full overflow-hidden flex flex-col ${
        dark ? "bg-[#070D14]" : "bg-surface"
      }`}
    >
      {children}
    </div>
  )
}

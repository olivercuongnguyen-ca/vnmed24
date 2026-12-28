import type { ReactNode } from "react"
import { RotateCcw, LogIn } from "lucide-react"
import { motion } from "framer-motion"
import { useDemoApp } from "../context/DemoAppContext"
import type { UserRole } from "../types/pharmacy"

const ROLE_SWITCH_OPTIONS: { role: UserRole; label: string }[] = [
  { role: "buyer", label: "Khách hàng" },
  { role: "pharmacist", label: "Dược sĩ" },
  { role: "shipper", label: "Shipper" },
]

export function MobileFrame({ children }: { children: ReactNode }) {
  const { role, screen, switchRole, logout, resetDemo } = useDemoApp()

  return (
    <div className="min-h-screen w-full bg-[linear-gradient(160deg,#EAF2F9_0%,#F4F8FB_52%,#E6F7F5_100%)] flex flex-col items-center justify-center md:py-6 md:px-4">
      {/* Compact Demo Control Bar (shown outside mobile frame on desktop) */}
      <div className="hidden md:flex items-center justify-between gap-2 w-full max-w-[440px] mb-3 px-3 py-2 rounded-2xl bg-white/85 backdrop-blur-md border border-outline-variant shadow-sm">
        <div className="flex items-center gap-1 bg-surface p-0.5 rounded-xl border border-outline-variant/70">
          {ROLE_SWITCH_OPTIONS.map((opt) => {
            const active = screen !== "login" && role === opt.role
            return (
              <button
                key={opt.role}
                type="button"
                onClick={() => switchRole(opt.role)}
                className={`relative px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  active ? "text-white" : "text-on-surface-muted hover:text-primary"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="demo-role-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-primary shadow-sm"
                  />
                )}
                <span className="relative z-10 whitespace-nowrap">{opt.label}</span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={logout}
            title="Màn đăng nhập"
            className="w-7 h-7 rounded-lg bg-surface hover:bg-primary-container text-on-surface-muted hover:text-primary flex items-center justify-center transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={resetDemo}
            title="Đặt lại dữ liệu Demo"
            className="w-7 h-7 rounded-lg bg-surface hover:bg-secondary-container text-on-surface-muted hover:text-secondary-deep flex items-center justify-center transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 390–440px Mobile-first PWA Viewport */}
      <div
        id="vnmed24-pwa-frame"
        className="relative w-full max-w-[440px] h-dvh md:h-[min(844px,calc(100dvh-108px))] md:min-h-[640px] bg-surface md:rounded-[32px] md:border md:border-white/90 md:shadow-[0_24px_60px_rgba(0,168,150,0.16)] overflow-hidden flex flex-col md:transform-gpu"
      >
        {children}
      </div>

      <p className="hidden md:block mt-2.5 text-[11px] text-on-surface-muted font-medium">
        VNMED24 PWA Mock v1.3 · 375–440px · Dữ liệu giả lập cục bộ
      </p>
    </div>
  )
}

import type { ReactNode } from "react"
import { ArrowLeft } from "lucide-react"
import { motion } from "framer-motion"
import { useDemoApp } from "../context/DemoAppContext"
import { AppIcon } from "./AppIcon"

/**
 * Global fixed TopHeader shown on every screen after login.
 * Uses VNMED24's signature ice-blue/teal medical tint for clear brand presence.
 */
export function TopHeader() {
  const { role, navigate, showToast } = useDemoApp()

  const handleGoHome = () => {
    if (role === "pharmacist") navigate("pharmacist-queue")
    else if (role === "shipper") navigate("shipper-delivery")
    else navigate("buyer-home")
  }

  const handleBellClick = () => {
    if (role === "pharmacist") {
      showToast("Có 2 đơn hết hàng cần phản hồi ngay")
    } else if (role === "shipper") {
      showToast("Bạn có 1 chuyến giao đang hoạt động")
    } else {
      showToast("Đơn #VN-2026-084 đang trên đường giao đến bạn")
    }
  }

  return (
    <header className="fixed top-0 left-0 right-0 w-full h-[60px] z-50 bg-white border-b border-teal-100/80 shadow-[0_2px_10px_rgba(0,168,150,0.06)]">
      <div className="app-container h-full px-4 md:px-6 flex items-center justify-between">
      <motion.button
        type="button"
        whileTap={{ scale: 0.96 }}
        onClick={handleGoHome}
        aria-label="Về trang chủ VNMED24"
        className="flex items-center cursor-pointer shrink-0"
      >
        <img
          src="/assets/vnmed24-logo.png"
          alt="VNMED24"
          width={150}
          height={72}
          decoding="sync"
          className="w-[150px] h-[72px] object-contain -my-1.5 select-none [image-rendering:-webkit-optimize-contrast]"
        />
      </motion.button>

      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        onClick={handleBellClick}
        aria-label="Thông báo"
        className="relative w-10 h-10 rounded-full bg-white shadow-[0_2px_10px_rgba(0,168,150,0.12)] border border-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
      >
        <AppIcon name="bell" size={22} />
        <span className="w-2.5 h-2.5 rounded-full bg-secondary border-2 border-white absolute top-1.5 right-2" />
      </motion.button>
      </div>
    </header>
  )
}

interface SubHeaderProps {
  title: string
  subtitle?: string
  subtitleMono?: boolean
  onBack?: () => void
  rightSlot?: ReactNode
  leftSlot?: ReactNode
  dark?: boolean
}

/**
 * Contextual sub-header rendered directly below the global TopHeader
 * on inner screens that need a Back button, order code, or action control.
 */
export function SubHeader({
  title,
  subtitle,
  subtitleMono = false,
  onBack,
  rightSlot,
  leftSlot,
  dark = false,
}: SubHeaderProps) {
  return (
    <div
      className={`shrink-0 sticky top-0 z-30 border-b ${
        dark
          ? "bg-camera-bg border-white/10 text-on-camera"
          : "bg-white/95 backdrop-blur-md border-slate-100 text-on-surface"
      }`}
    >
      <div className="app-container px-4 md:px-6 py-2.5 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5 min-w-0">
        {onBack && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onBack}
            aria-label="Quay lại"
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              dark
                ? "bg-white/15 hover:bg-white/25 text-white"
                : "bg-[#F4F8FB] border border-[#E2E8F0] hover:bg-[#F0FDFA] text-[#00529B]"
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
          </motion.button>
        )}
        {leftSlot}
        <div className="min-w-0">
          <h1 className="text-[15px] leading-tight font-semibold truncate">{title}</h1>
          {subtitle && (
            <p
              className={`text-[12px] leading-snug truncate mt-0.5 ${
                subtitleMono
                  ? "font-mono text-primary font-medium tabular-nums"
                  : dark
                  ? "text-white/75"
                  : "text-on-surface-muted"
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {rightSlot && <div className="shrink-0 flex items-center gap-1.5">{rightSlot}</div>}
      </div>
    </div>
  )
}

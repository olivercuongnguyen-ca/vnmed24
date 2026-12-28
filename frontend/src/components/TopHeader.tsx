import type { ReactNode } from "react"
import { ArrowLeft } from "lucide-react"
import { motion } from "framer-motion"

interface TopHeaderProps {
  title: string
  subtitle?: string
  subtitleMono?: boolean
  onBack?: () => void
  rightSlot?: ReactNode
  leftSlot?: ReactNode
  dark?: boolean
}

export function TopHeader({
  title,
  subtitle,
  subtitleMono = false,
  onBack,
  rightSlot,
  leftSlot,
  dark = false,
}: TopHeaderProps) {
  return (
    <header
      className={`shrink-0 sticky top-0 z-30 px-4 py-3 flex items-center justify-between gap-2 border-b ${
        dark
          ? "bg-camera-bg border-white/10 text-on-camera"
          : "bg-surface-card/95 backdrop-blur-md border-outline-variant text-on-surface"
      }`}
    >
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
                : "hover:bg-surface text-on-surface"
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
    </header>
  )
}

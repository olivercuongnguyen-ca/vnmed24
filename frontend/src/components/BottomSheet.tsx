import type { ReactNode } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { X } from "lucide-react"

interface BottomSheetProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  badge?: ReactNode
  children: ReactNode
  footer?: ReactNode
  heightClass?: string
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  badge,
  children,
  footer,
  heightClass = "max-h-[76%]",
}: BottomSheetProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-50 flex flex-col justify-end">
          {/* Frosted translucent backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 backdrop-blur-sm bg-slate-900/30"
          />

          {/* Spring Bottom Sheet */}
          <motion.section
            role="dialog"
            aria-modal="true"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 32 }}
            className={`relative z-10 w-full ${heightClass} bg-surface-card rounded-t-[28px] shadow-[0_-12px_36px_rgba(15,23,42,0.22)] flex flex-col overflow-hidden`}
          >
            {/* Drag Handle */}
            <div className="pt-3 pb-2 flex justify-center shrink-0">
              <div className="w-10 h-1 rounded-full bg-outline-variant" />
            </div>

            {/* Header */}
            <header className="px-4 pb-3 flex items-start justify-between gap-2 shrink-0 border-b border-outline-variant/60">
              <div className="min-w-0 flex flex-col gap-1">
                <h2 className="text-[17px] leading-tight font-bold text-on-surface">{title}</h2>
                {subtitle && (
                  <p className="text-[12px] text-on-surface-muted tabular-nums">{subtitle}</p>
                )}
                {badge}
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                aria-label="Đóng"
                className="w-8 h-8 rounded-full bg-surface hover:bg-outline-variant/50 flex items-center justify-center text-on-surface-muted shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </header>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 py-3 no-scrollbar">{children}</div>

            {/* Sticky Footer */}
            {footer && (
              <footer className="px-4 pt-2.5 pb-5 border-t border-outline-variant bg-surface-card shrink-0">
                {footer}
              </footer>
            )}
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  )
}

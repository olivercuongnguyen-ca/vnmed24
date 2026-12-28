import type { ReactNode } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "framer-motion"
import { X } from "lucide-react"

interface PopupModalProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}

export function PopupModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: PopupModalProps) {
  const portalTarget =
    typeof document !== "undefined"
      ? document.getElementById("vnmed24-pwa-frame") ?? document.body
      : null

  if (!portalTarget) return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center px-4 py-6">
          {/* Frosted translucent backdrop covering TopHeader, BottomNav and CameraFab */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 backdrop-blur-sm bg-slate-900/40"
          />

          {/* Centered Spring Scale Popup */}
          <motion.section
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 8 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="relative z-10 w-full max-w-[360px] max-h-[82%] bg-surface-card rounded-3xl shadow-[0_20px_50px_rgba(15,23,42,0.28)] flex flex-col overflow-hidden"
          >
            <header className="px-5 pt-4 pb-3 flex items-start justify-between gap-2 shrink-0 border-b border-slate-100">
              <div className="min-w-0">
                <h2 className="text-[17px] leading-tight font-bold text-on-surface">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-[12px] text-on-surface-muted mt-0.5">{subtitle}</p>
                )}
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                aria-label="Đóng"
                className="w-8 h-8 rounded-full bg-surface hover:bg-outline-variant/60 flex items-center justify-center text-on-surface-muted shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </header>

            <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-4">
              {children}
            </div>

            {footer && (
              <footer className="px-5 pt-2.5 pb-4 border-t border-slate-100 bg-surface-card shrink-0">
                {footer}
              </footer>
            )}
          </motion.section>
        </div>
      )}
    </AnimatePresence>,
    portalTarget
  )
}

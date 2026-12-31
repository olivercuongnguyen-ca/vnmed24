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
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 py-6">
          {/* Dim-only backdrop (no blur) covering TopHeader, BottomNav and CameraFab */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/45"
          />

          {/* Centered Popup */}
          <motion.section
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
            className="relative z-10 w-full max-w-[360px] md:max-w-[440px] max-h-[82%] bg-white rounded-2xl border border-slate-200/80 shadow-lg flex flex-col overflow-hidden"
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
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="w-8 h-8 rounded-full bg-[#F4F8FB] border border-slate-200/80 hover:bg-slate-200/60 flex items-center justify-center text-on-surface-muted shrink-0 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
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

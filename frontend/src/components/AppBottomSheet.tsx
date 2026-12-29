import { useEffect } from "react"
import type { ReactNode } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion, useDragControls } from "framer-motion"
import { X } from "lucide-react"

export interface AppBottomSheetProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  badge?: ReactNode
  children: ReactNode
  footer?: ReactNode
  heightClass?: string
}

export function AppBottomSheet({
  open,
  onClose,
  title,
  subtitle,
  badge,
  children,
  footer,
  heightClass = "max-h-[85dvh]",
}: AppBottomSheetProps) {
  const dragControls = useDragControls()

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, onClose])

  const portalTarget =
    typeof document !== "undefined"
      ? document.getElementById("vnmed24-pwa-frame") ?? document.body
      : null

  if (!portalTarget) return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex flex-col justify-end">
          {/* Dim-only backdrop (no blur) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            data-sheet-backdrop="true"
            className="absolute inset-0 bg-slate-950/45"
          />

          {/* Spring Bottom Sheet */}
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 500) {
                onClose()
              }
            }}
            className={`relative z-10 w-full md:max-w-[560px] md:mx-auto ${heightClass} bg-white rounded-t-[28px] shadow-[0_-12px_36px_rgba(15,23,42,0.22)] flex flex-col overflow-hidden`}
          >
            {/* Drag Handle + Header region */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              data-sheet-drag-handle="true"
              className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
            >
              <div className="pt-3 pb-2 flex justify-center">
                <div className="w-11 h-1.5 rounded-full bg-slate-300" />
              </div>

              <header className="px-5 pb-3 flex items-start justify-between gap-2 border-b border-slate-100">
                <div className="min-w-0 flex flex-col gap-1">
                  <h2 className="text-[17px] leading-tight font-bold text-[#1E293B]">
                    {title}
                  </h2>
                  {subtitle && (
                    <p className="text-[12px] text-[#5B697E] tabular-nums leading-snug">
                      {subtitle}
                    </p>
                  )}
                  {badge}
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={onClose}
                  aria-label="Đóng"
                  className="w-8 h-8 rounded-full bg-[#F4F8FB] hover:bg-slate-200/70 flex items-center justify-center text-[#5B697E] shrink-0 cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </motion.button>
              </header>
            </div>

            {/* Scrollable Body */}
            <div
              className={`flex-1 min-h-0 overflow-y-auto px-5 py-3.5 no-scrollbar ${
                footer ? "" : "pb-[max(20px,env(safe-area-inset-bottom))]"
              }`}
            >
              {children}
            </div>

            {/* Sticky Footer */}
            {footer && (
              <footer className="px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] border-t border-slate-100 bg-white shrink-0">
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

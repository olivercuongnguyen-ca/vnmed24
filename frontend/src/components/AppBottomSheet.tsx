import { useEffect } from "react"
import type { ReactNode } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, MotionConfig, motion, useDragControls } from "framer-motion"
import { X } from "lucide-react"

const OVERLAY_VARIANTS = {
  closed: { pointerEvents: "none" as const },
  open: { pointerEvents: "auto" as const },
}

const BACKDROP_VARIANTS = {
  closed: { opacity: 0, transition: { duration: 0.34, ease: [0.4, 0, 0.2, 1] as const } },
  open: { opacity: 1, transition: { duration: 0.26, ease: "easeOut" as const } },
}

const SHEET_VARIANTS = {
  closed: {
    y: "100%",
    transition: { duration: 0.36, ease: [0.4, 0, 0.2, 1] as const },
  },
  open: {
    y: 0,
    transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] as const },
  },
}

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
    <MotionConfig reducedMotion="never">
      <AnimatePresence>
      {open && (
        <motion.div
          key="app-bottom-sheet"
          initial="closed"
          animate="open"
          exit="closed"
          variants={OVERLAY_VARIANTS}
          className="fixed inset-0 z-[60] flex flex-col justify-end pt-[calc(var(--preview-status-bar-h)+var(--sat)+16px)]"
        >
          {/* Dim-only backdrop (no blur) */}
          <motion.div
            variants={BACKDROP_VARIANTS}
            onClick={onClose}
            data-sheet-backdrop="true"
            className="absolute inset-0 bg-slate-950/45"
          />

          {/* Spring Bottom Sheet wrapper with external drag handle above white card */}
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={title}
            variants={SHEET_VARIANTS}
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 450) {
                onClose()
              }
            }}
            className={`relative z-10 w-full md:max-w-[560px] md:mx-auto ${heightClass} flex flex-col will-change-transform`}
          >
            {/* External Drag Handle (above the white card) */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              data-sheet-drag-handle="true"
              className="shrink-0 pt-1 pb-2.5 flex justify-center touch-none select-none cursor-grab active:cursor-grabbing"
            >
              <div
                data-sheet-handle-pill="true"
                className="w-12 h-1.5 rounded-full bg-white/85 shadow-sm"
              />
            </div>

            {/* White Rounded Sheet Card */}
            <div
              data-sheet-card="true"
              className="flex-1 min-h-0 bg-white rounded-t-[28px] shadow-[0_-12px_36px_rgba(15,23,42,0.22)] flex flex-col overflow-hidden"
            >
              {/* Header (also draggable) */}
              <header
                onPointerDown={(e) => dragControls.start(e)}
                className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing px-5 pt-4 pb-3 flex items-start justify-between gap-2 border-b border-slate-100"
              >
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

              {/* Scrollable Body */}
              <div
                className={`flex-1 min-h-0 overflow-y-auto px-5 py-3.5 no-scrollbar ${
                  footer ? "" : "pb-[max(20px,var(--sab))]"
                }`}
              >
                {children}
              </div>

              {/* Sticky Footer */}
              {footer && (
                <footer className="px-5 pt-3 pb-[max(20px,var(--sab))] border-t border-slate-100 bg-white shrink-0">
                  {footer}
                </footer>
              )}
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
    </MotionConfig>,
    portalTarget
  )
}

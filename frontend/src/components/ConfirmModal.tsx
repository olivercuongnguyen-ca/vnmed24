import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "framer-motion"
import { CheckCircle2 } from "lucide-react"
import { formatVnd } from "../mocks/demoData"
import type { SuccessModalPayload } from "../types/pharmacy"
import { AppBottomSheet } from "./AppBottomSheet"

interface ConfirmModalProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Quay lại",
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const portalTarget =
    typeof document !== "undefined"
      ? document.getElementById("vnmed24-pwa-frame") ?? document.body
      : null

  if (!portalTarget) return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-5">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/45"
          />

          <motion.section
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 8 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="relative z-10 w-full max-w-[340px] bg-surface-card rounded-3xl p-6 shadow-[0_20px_50px_rgba(15,23,42,0.22)] flex flex-col gap-4"
          >
            <div className="text-center flex flex-col gap-1.5">
              <h2 className="text-[18px] font-bold text-on-surface">{title}</h2>
              <p className="text-[13px] leading-relaxed text-on-surface-muted">{description}</p>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onClose}
                className="flex-1 h-11 rounded-xl bg-surface border border-outline-variant text-on-surface text-[13px] font-semibold hover:bg-slate-100 cursor-pointer"
              >
                {cancelLabel}
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onConfirm}
                className="flex-1 h-11 rounded-xl btn-destructive-outline text-[13px] font-bold cursor-pointer"
              >
                {confirmLabel}
              </motion.button>
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>,
    portalTarget
  )
}

export function ConfirmBottomSheet({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Quay lại",
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  return (
    <AppBottomSheet
      open={open}
      onClose={onClose}
      title={title}
      heightClass="max-h-[55dvh]"
      footer={
        <div className="flex items-center gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onClose}
            className="flex-1 h-11 rounded-xl bg-[#F4F8FB] border border-[#E2E8F0] text-[#1E293B] text-[13.5px] font-semibold hover:bg-slate-100 cursor-pointer"
          >
            {cancelLabel}
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onConfirm}
            className="flex-1 h-11 rounded-xl btn-destructive-outline text-[13.5px] font-bold cursor-pointer"
          >
            {confirmLabel}
          </motion.button>
        </div>
      }
    >
      <p className="text-[13.5px] leading-relaxed text-[#5B697E]">{description}</p>
    </AppBottomSheet>
  )
}

interface OrderSuccessModalProps {
  payload: SuccessModalPayload | null
  onViewDetail: () => void
  onGoHome: () => void
}

export function OrderSuccessModal({
  payload,
  onViewDetail,
  onGoHome,
}: OrderSuccessModalProps) {
  const portalTarget =
    typeof document !== "undefined"
      ? document.getElementById("vnmed24-pwa-frame") ?? document.body
      : null

  if (!portalTarget) return null

  return createPortal(
    <AnimatePresence>
      {payload && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-0 bg-slate-950/45"
          />

          <motion.section
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.88, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 10 }}
            transition={{ type: "spring", stiffness: 360, damping: 26 }}
            className="relative z-10 w-full max-w-[348px] bg-surface-card rounded-3xl p-6 shadow-[0_20px_50px_rgba(15,23,42,0.22)] flex flex-col items-center text-center gap-4"
          >
            <motion.div
              initial={{ scale: 0.4, rotate: -15 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 20, delay: 0.08 }}
              className="w-16 h-16 rounded-full bg-secondary-container flex items-center justify-center"
            >
              <CheckCircle2 className="w-9 h-9 text-secondary" strokeWidth={2.2} />
            </motion.div>

            <div className="flex flex-col gap-1.5">
              <h2 className="text-[20px] font-bold text-primary">Đặt đơn thành công!</h2>
              <p className="text-[12.5px] leading-relaxed text-on-surface-muted">
                Mã đơn{" "}
                <span className="font-mono font-semibold text-primary tabular-nums">
                  {payload.orderCode}
                </span>{" "}
                đã được gửi sang Dược sĩ để kiểm duyệt lần cuối trước khi giao hàng.
              </p>
            </div>

            <div className="w-full rounded-2xl bg-surface border border-outline-variant p-3.5 flex flex-col gap-2.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-on-surface-muted">Trạng thái:</span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container border border-secondary/30 text-[11px] font-semibold">
                  Chờ Dược sĩ duyệt
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-on-surface-muted">Số lượng thuốc:</span>
                <span className="text-[12px] font-semibold text-on-surface tabular-nums">
                  {payload.itemCount} loại thuốc
                </span>
              </div>
              <div className="pt-2 border-t border-outline-variant flex items-baseline justify-between gap-2">
                <span className="text-[12px] text-on-surface-muted">Tổng thanh toán:</span>
                <div className="text-right">
                  <span className="font-mono text-[17px] font-bold text-primary tabular-nums block">
                    {formatVnd(payload.total)}
                  </span>
                  <span className="text-[11px] text-on-surface-muted italic tabular-nums block">
                    (đã gồm {formatVnd(payload.shippingFee)} ship)
                  </span>
                </div>
              </div>
            </div>

            <div className="w-full flex flex-col gap-2 pt-0.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onViewDetail}
                className="w-full h-12 rounded-xl bg-primary hover:bg-primary-mid text-white text-[14px] font-bold shadow-sm cursor-pointer transition-colors"
              >
                Xem chi tiết đơn hàng
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onGoHome}
                className="w-full h-11 rounded-xl bg-white border border-slate-300 text-slate-600 text-[13px] font-semibold hover:bg-surface cursor-pointer transition-colors"
              >
                Về trang chủ
              </motion.button>
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>,
    portalTarget
  )
}

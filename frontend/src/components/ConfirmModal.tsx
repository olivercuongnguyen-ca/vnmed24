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
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
            className="relative z-10 w-full max-w-[340px] bg-white rounded-2xl border border-slate-200/80 p-5 shadow-lg flex flex-col gap-4"
          >
            <div className="text-center flex flex-col gap-1.5">
              <h2 className="text-[17px] font-bold text-on-surface">{title}</h2>
              <p className="text-[13px] leading-relaxed text-on-surface-muted">{description}</p>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-11 rounded-xl bg-[#F4F8FB] border border-slate-200/80 text-on-surface text-[13.5px] font-semibold hover:bg-slate-100 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="flex-1 h-11 rounded-xl btn-destructive-outline text-[13.5px] font-semibold cursor-pointer active:scale-[0.98]"
              >
                {confirmLabel}
              </button>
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
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl bg-[#F4F8FB] border border-slate-200/80 text-[#1E293B] text-[13.5px] font-semibold hover:bg-slate-100 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 h-11 rounded-xl btn-destructive-outline text-[13.5px] font-semibold cursor-pointer active:scale-[0.98]"
          >
            {confirmLabel}
          </button>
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
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
            className="relative z-10 w-full max-w-[348px] bg-white rounded-2xl border border-slate-200/80 p-5 shadow-lg flex flex-col items-center text-center gap-4"
          >
            <div className="w-14 h-14 rounded-full bg-[#F0FDFA] border border-[#00A896]/20 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-[#00A896]" strokeWidth={1.75} />
            </div>

            <div className="flex flex-col gap-1.5">
              <h2 className="text-[18px] font-bold text-[#00529B]">Đặt đơn thành công!</h2>
              <p className="text-[12.5px] leading-relaxed text-on-surface-muted">
                Mã đơn{" "}
                <span className="font-mono font-semibold text-[#00529B] tabular-nums">
                  {payload.orderCode}
                </span>{" "}
                đã được gửi sang Dược sĩ để kiểm duyệt lần cuối trước khi giao hàng.
              </p>
            </div>

            <div className="w-full rounded-2xl bg-[#F4F8FB] border border-slate-200/80 p-3.5 flex flex-col gap-2.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-on-surface-muted">Trạng thái:</span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F0FDFA] text-[#00897B] border border-[#00A896]/25 text-[11px] leading-4 font-semibold">
                  Chờ Dược sĩ duyệt
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-on-surface-muted">Số lượng thuốc:</span>
                <span className="text-[12px] font-semibold text-on-surface tabular-nums">
                  {payload.itemCount} loại thuốc
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200/80 flex items-baseline justify-between gap-2">
                <span className="text-[12px] text-on-surface-muted">Tổng thanh toán:</span>
                <div className="text-right">
                  <span className="text-[17px] font-bold text-[#00529B] tabular-nums block">
                    {formatVnd(payload.total)}
                  </span>
                  <span className="text-[11px] text-on-surface-muted tabular-nums block">
                    (đã gồm {formatVnd(payload.shippingFee)} ship)
                  </span>
                </div>
              </div>
            </div>

            <div className="w-full flex flex-col gap-2 pt-0.5">
              <button
                type="button"
                onClick={onViewDetail}
                className="w-full h-11 rounded-xl bg-[#00529B] hover:bg-[#004482] text-white text-[13.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
              >
                Xem chi tiết đơn hàng
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="w-full h-11 rounded-xl bg-white border border-slate-200/80 text-slate-600 text-[13px] font-semibold hover:bg-[#F4F8FB] cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
              >
                Về trang chủ
              </button>
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>,
    portalTarget
  )
}

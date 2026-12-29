import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { AppBottomSheet } from "./AppBottomSheet"

export const DEFAULT_REJECT_REASONS = [
  "Hết thuốc trong kho",
  "Đơn/ảnh không rõ nét",
  "Sai hàm lượng/liều dùng",
  "Sản phẩm không đủ điều kiện hoàn trả",
  "Khách yêu cầu hủy",
]

interface RejectReasonBottomSheetProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  description?: string
  quickReasons?: string[]
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: (reason: string) => void
}

export function RejectReasonBottomSheet({
  open,
  onClose,
  title,
  subtitle,
  description,
  quickReasons = DEFAULT_REJECT_REASONS,
  confirmLabel = "Xác nhận từ chối",
  cancelLabel = "Quay lại",
  onConfirm,
}: RejectReasonBottomSheetProps) {
  const [reason, setReason] = useState("")

  useEffect(() => {
    if (open) setReason("")
  }, [open])

  const trimmed = reason.trim()
  const canSubmit = trimmed.length > 0

  const selectedParts = reason
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)

  const handleToggleChip = (chip: string) => {
    const exists = selectedParts.some((p) => p.toLowerCase() === chip.toLowerCase())
    if (exists) {
      const next = selectedParts.filter((p) => p.toLowerCase() !== chip.toLowerCase())
      setReason(next.join("; "))
    } else {
      const next = [...selectedParts, chip]
      setReason(next.join("; "))
    }
  }

  return (
    <AppBottomSheet
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      heightClass="max-h-[82dvh]"
      footer={
        <div className="flex items-center gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onClose}
            className="w-[38%] shrink-0 h-11 rounded-xl bg-[#F4F8FB] border border-[#E2E8F0] text-[#1E293B] text-[13.5px] font-semibold hover:bg-slate-100 cursor-pointer transition-colors"
          >
            {cancelLabel}
          </motion.button>
          <motion.button
            type="button"
            whileTap={canSubmit ? { scale: 0.97 } : undefined}
            disabled={!canSubmit}
            onClick={() => {
              if (!canSubmit) return
              onConfirm(trimmed)
            }}
            className={`flex-1 h-11 rounded-xl text-[13.5px] font-bold transition-colors ${
              canSubmit
                ? "bg-[#DC2626] hover:bg-[#B91C1C] text-white shadow-xs cursor-pointer"
                : "bg-slate-200 text-slate-400 cursor-not-allowed"
            }`}
          >
            {confirmLabel}
          </motion.button>
        </div>
      }
    >
      <div className="flex flex-col gap-3.5">
        {description && (
          <p className="text-[13px] leading-relaxed text-[#5B697E]">{description}</p>
        )}

        <div className="flex flex-col gap-2">
          <p className="text-[12px] font-semibold text-[#1E293B]">Chọn nhanh lý do</p>
          <div className="flex flex-wrap gap-2">
            {quickReasons.map((chip) => {
              const active = selectedParts.some(
                (p) => p.toLowerCase() === chip.toLowerCase()
              )
              return (
                <motion.button
                  key={chip}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  aria-pressed={active}
                  onClick={() => handleToggleChip(chip)}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer text-left ${
                    active
                      ? "bg-[#FEF2F2] border-[#EF4444] text-[#DC2626]"
                      : "bg-[#F4F8FB] border-[#E2E8F0] text-[#1E293B] hover:border-[#00A896]/50"
                  }`}
                >
                  {chip}
                </motion.button>
              )
            })}
          </div>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-[12.5px] font-semibold text-[#1E293B]">
            Lý do từ chối <span className="text-[#DC2626]">*</span>
          </span>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Nhập lý do từ chối gửi đến khách hàng..."
            className="w-full rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-[13.5px] text-[#1E293B] placeholder:text-slate-400 focus:border-[#00A896] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A896]/15 resize-none"
          />
          <span className="text-[11px] text-[#5B697E]">
            Bắt buộc nhập hoặc chọn ít nhất 1 lý do để xác nhận từ chối.
          </span>
        </label>
      </div>
    </AppBottomSheet>
  )
}

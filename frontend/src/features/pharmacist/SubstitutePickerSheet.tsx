import { useMemo, useState } from "react"
import { CheckCircle2, Search } from "lucide-react"
import { motion } from "framer-motion"
import { BottomSheet } from "../../components/BottomSheet"
import { StatusBadge } from "../../components/StatusBadge"
import { ALPHA_CHOAY_SUBSTITUTES, formatVnd } from "../../mocks/demoData"
import type { SubstituteOption } from "../../types/pharmacy"

interface SubstitutePickerSheetProps {
  open: boolean
  selectedId: string
  onClose: () => void
  onConfirm: (option: SubstituteOption, note: string) => void
}

export function SubstitutePickerSheet({
  open,
  selectedId,
  onClose,
  onConfirm,
}: SubstitutePickerSheetProps) {
  const [query, setQuery] = useState("")
  const [pickedId, setPickedId] = useState(selectedId)
  const [note, setNote] = useState("")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return ALPHA_CHOAY_SUBSTITUTES
    return ALPHA_CHOAY_SUBSTITUTES.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.activeIngredient.toLowerCase().includes(q)
    )
  }, [query])

  const picked =
    ALPHA_CHOAY_SUBSTITUTES.find((i) => i.id === pickedId) ?? ALPHA_CHOAY_SUBSTITUTES[0]

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Chọn thuốc tương tự thay thế"
      badge={
        <span className="self-start inline-flex items-center px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container border border-error/25 text-[11px] font-semibold">
          Thay cho: Alpha Choay 4.2mg (Hết hàng)
        </span>
      }
      heightClass="max-h-[82%]"
      footer={
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="replace-note-input"
              className="text-[11.5px] font-semibold text-on-surface-muted"
            >
              Ghi chú đổi thuốc (tuỳ chọn)
            </label>
            <input
              id="replace-note-input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Lý do đổi thuốc gửi khách..."
              className="w-full h-10 rounded-xl border border-outline-variant bg-surface px-3 text-[12.5px] text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              onConfirm(picked, note)
              onClose()
            }}
            className="w-full h-12 rounded-xl bg-primary hover:bg-primary-mid text-white text-[14px] font-bold shadow-sm cursor-pointer"
          >
            Xác nhận đổi thuốc
          </motion.button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-on-surface-muted absolute left-3.5 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên thuốc hoặc hoạt chất..."
            className="w-full h-10 rounded-xl border border-slate-300 bg-surface pl-10 pr-3 text-[13px] text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="flex flex-col gap-2.5">
          {filtered.map((item) => {
            const active = item.id === pickedId
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.98 }}
                aria-pressed={active}
                onClick={() => setPickedId(item.id)}
                className={`w-full text-left rounded-2xl p-3.5 flex items-start justify-between gap-2.5 transition-all cursor-pointer ${
                  active
                    ? "border-[1.5px] border-secondary bg-secondary-container/50 shadow-[0_2px_10px_rgba(0,168,150,0.08)]"
                    : "border border-outline-variant bg-white hover:border-primary/40"
                }`}
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <p className="text-[14px] font-semibold text-on-surface">{item.name}</p>
                  <p className="text-[12px] text-on-surface-muted">{item.packagingLabel}</p>
                  <div className="pt-1">
                    <StatusBadge
                      variant={item.recommended ? "SUBSTITUTED" : "IN_STOCK"}
                      label={
                        item.recommended
                          ? `Cùng công dụng • Còn ${item.stockCount} hộp`
                          : `Còn ${item.stockCount} hộp`
                      }
                    />
                  </div>
                </div>
                <div className="flex flex-col items-end justify-between gap-2 shrink-0">
                  {active ? (
                    <CheckCircle2 className="w-5 h-5 text-secondary" />
                  ) : (
                    <span className="w-5 h-5 rounded-full border-2 border-outline-variant inline-block" />
                  )}
                  <span className="font-mono text-[14px] font-bold text-primary tabular-nums">
                    {formatVnd(item.price)}
                  </span>
                </div>
              </motion.button>
            )
          })}
        </div>
      </div>
    </BottomSheet>
  )
}

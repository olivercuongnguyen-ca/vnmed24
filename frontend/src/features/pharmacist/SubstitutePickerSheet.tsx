import { useMemo, useState } from "react"
import { CheckCircle2, Search } from "lucide-react"
import { AppBottomSheet } from "../../components/AppBottomSheet"
import { StatusBadge } from "../../components/StatusBadge"
import { ALPHA_CHOAY_SUBSTITUTES, formatVnd } from "../../mocks/demoData"
import type { SubstituteOption } from "../../types/pharmacy"

interface SubstitutePickerSheetProps {
  open: boolean
  selectedId: string
  replacedDrugName?: string
  onClose: () => void
  onConfirm: (option: SubstituteOption, note: string) => void
}

export function SubstitutePickerSheet({
  open,
  selectedId,
  replacedDrugName = "Alpha Choay 4.2mg",
  onClose,
  onConfirm,
}: SubstitutePickerSheetProps) {
  const [query, setQuery] = useState("")
  const [pickedId, setPickedId] = useState(selectedId || ALPHA_CHOAY_SUBSTITUTES[0].id)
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
    <AppBottomSheet
      open={open}
      onClose={onClose}
      title="Chọn thuốc tương tự thay thế"
      badge={
        <span className="self-start inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] text-[11px] leading-4 font-semibold">
          Thay cho: {replacedDrugName} (Hết hàng)
        </span>
      }
      heightClass="max-h-[82dvh]"
      footer={
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="replace-note-input"
              className="text-[11.5px] font-semibold text-[#5B697E]"
            >
              Ghi chú đổi thuốc (tuỳ chọn)
            </label>
            <input
              id="replace-note-input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Lý do đổi thuốc gửi khách..."
              className="w-full h-10 rounded-xl border border-slate-200/80 bg-[#F4F8FB] px-3 text-[12.5px] text-[#1E293B] placeholder:text-slate-400 focus:border-[#00A896] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A896]/15"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              onConfirm(picked, note)
              onClose()
            }}
            className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            Xác nhận đổi thuốc
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="relative flex items-center">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên thuốc hoặc hoạt chất..."
            className="w-full h-10 rounded-xl border border-slate-200/80 bg-[#F4F8FB] pl-10 pr-3 text-[13px] text-[#1E293B] placeholder:text-slate-400 focus:border-[#00A896] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A896]/15"
          />
        </div>

        <div className="flex flex-col gap-2.5">
          {filtered.map((item) => {
            const active = item.id === pickedId
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setPickedId(item.id)}
                className={`w-full text-left rounded-2xl p-4 flex items-start justify-between gap-2.5 cursor-pointer active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ${
                  active
                    ? "border-[1.5px] border-[#00A896] bg-[#F0FDFA]"
                    : "border border-slate-200/80 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <p className="text-[14px] font-semibold text-[#1E293B]">{item.name}</p>
                  <p className="text-[12px] text-[#5B697E]">{item.packagingLabel}</p>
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
                    <CheckCircle2 className="w-5 h-5 text-[#00A896]" strokeWidth={1.75} />
                  ) : (
                    <span className="w-5 h-5 rounded-full border-2 border-slate-300 inline-block" />
                  )}
                  <span className="text-[14.5px] font-bold text-[#00529B] tabular-nums">
                    {formatVnd(item.price)}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </AppBottomSheet>
  )
}

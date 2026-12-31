import { useState } from "react"
import { CheckCircle2, Info } from "lucide-react"
import { BottomSheet } from "../../components/BottomSheet"
import { StatusBadge } from "../../components/StatusBadge"
import { formatVnd } from "../../mocks/demoData"
import type { BrandOption, DrugItem } from "../../types/pharmacy"

interface BrandSwapSheetProps {
  open: boolean
  drug: DrugItem | null
  onClose: () => void
  onApply: (brand: BrandOption) => void
}

export function BrandSwapSheet({ open, drug, onClose, onApply }: BrandSwapSheetProps) {
  const brands = drug?.brandOptions ?? []
  const currentBrand =
    brands.find((b) => b.id === drug?.selectedBrandId) ?? brands[0]
  const [selectedId, setSelectedId] = useState<string>(currentBrand?.id ?? "")

  const effectiveSelected =
    brands.find((b) => b.id === selectedId) ?? currentBrand

  const priceDiff =
    effectiveSelected && currentBrand
      ? effectiveSelected.price - currentBrand.price
      : 0

  const diffLabel =
    priceDiff === 0
      ? "0đ"
      : priceDiff > 0
      ? `+${formatVnd(priceDiff)}`
      : `-${formatVnd(Math.abs(priceDiff))}`

  return (
    <BottomSheet
      open={open && Boolean(drug)}
      onClose={onClose}
      title="Chọn hãng tương đương"
      subtitle={
        drug
          ? `Cùng hoạt chất ${drug.activeIngredient ?? drug.name} • ${drug.quantityLabel}`
          : undefined
      }
      footer={
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 text-[12.5px]">
            <span className="text-[#5B697E]">Chênh lệch so với đơn cũ:</span>
            <span
              className={`font-bold tabular-nums text-[14px] ${
                priceDiff < 0 ? "text-[#059669]" : "text-[#00529B]"
              }`}
            >
              {diffLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (effectiveSelected) onApply(effectiveSelected)
              onClose()
            }}
            className="w-full h-11 rounded-xl bg-[#00529B] hover:bg-[#004482] text-white text-[13.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            Áp dụng thay đổi
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="px-3 py-2.5 rounded-xl bg-[#EFF6FF] border border-[#00529B]/15 flex items-start gap-2">
          <Info className="w-4 h-4 text-[#00529B] mt-0.5 shrink-0" strokeWidth={1.75} />
          <p className="text-[12px] text-[#003060] leading-snug">
            Các sản phẩm dưới đây có cùng hoạt chất, hàm lượng và công dụng giảm đau, hạ sốt.
          </p>
        </div>

        {brands.map((brand) => {
          const isSelected = effectiveSelected?.id === brand.id
          return (
            <button
              key={brand.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedId(brand.id)}
              className={`w-full text-left rounded-2xl p-4 flex items-start justify-between gap-3 cursor-pointer active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ${
                isSelected
                  ? "border-[1.5px] border-[#00A896] bg-[#F0FDFA]"
                  : "border border-slate-200/80 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex flex-col gap-1 min-w-0">
                <p className="text-[14px] font-semibold text-[#1E293B]">{brand.name}</p>
                <p className="text-[12px] text-[#5B697E]">
                  Hãng: {brand.manufacturer} — {brand.origin}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <StatusBadge variant={brand.stockStatus} />
                  {brand.savingsDiff < 0 && (
                    <StatusBadge
                      variant="WARNING"
                      label={`Tiết kiệm ${formatVnd(Math.abs(brand.savingsDiff))}`}
                    />
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end gap-1 shrink-0">
                {isSelected ? (
                  <CheckCircle2 className="w-5 h-5 text-[#00A896]" strokeWidth={1.75} />
                ) : (
                  <span className="w-5 h-5 rounded-full border-2 border-slate-300 inline-block" />
                )}
                <span className="text-[14.5px] font-bold text-[#00529B] tabular-nums mt-0.5">
                  {formatVnd(brand.price)}
                </span>
                <span className="text-[11px] text-[#5B697E] tabular-nums">
                  {brand.unitPriceLabel}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </BottomSheet>
  )
}

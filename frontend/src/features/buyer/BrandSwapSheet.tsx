import { useState } from "react"
import { CheckCircle2, Info } from "lucide-react"
import { motion } from "framer-motion"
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
            <span className="text-on-surface-muted">Chênh lệch so với đơn cũ:</span>
            <span
              className={`font-mono font-bold tabular-nums text-[14px] ${
                priceDiff < 0
                  ? "text-on-success-container"
                  : priceDiff > 0
                  ? "text-primary"
                  : "text-primary"
              }`}
            >
              {diffLabel}
            </span>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              if (effectiveSelected) onApply(effectiveSelected)
              onClose()
            }}
            className="w-full h-12 rounded-xl bg-primary hover:bg-primary-mid text-white text-[14px] font-bold shadow-sm cursor-pointer transition-colors"
          >
            Áp dụng thay đổi
          </motion.button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="px-3 py-2.5 rounded-xl bg-info-container border border-info/20 flex items-start gap-2">
          <Info className="w-4 h-4 text-primary mt-0.5 shrink-0" />
          <p className="text-[12px] text-on-info-container leading-snug">
            Các sản phẩm dưới đây có cùng hoạt chất, hàm lượng và công dụng giảm đau, hạ sốt.
          </p>
        </div>

        {brands.map((brand) => {
          const isSelected = effectiveSelected?.id === brand.id
          return (
            <motion.button
              key={brand.id}
              type="button"
              whileTap={{ scale: 0.98 }}
              aria-pressed={isSelected}
              onClick={() => setSelectedId(brand.id)}
              className={`w-full text-left rounded-2xl p-3.5 flex items-start justify-between gap-3 transition-all cursor-pointer ${
                isSelected
                  ? "border-[1.5px] border-secondary bg-secondary-container/50 shadow-[0_2px_10px_rgba(0,168,150,0.1)]"
                  : "border border-outline-variant bg-white hover:border-primary/40"
              }`}
            >
              <div className="flex flex-col gap-1 min-w-0">
                <p className="text-[14px] font-semibold text-on-surface">{brand.name}</p>
                <p className="text-[12px] text-on-surface-muted italic">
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
                  {isSelected && <StatusBadge variant="SUBSTITUTED" label="Đang chọn" />}
                </div>
              </div>

              <div className="flex flex-col items-end gap-1 shrink-0">
                {isSelected ? (
                  <CheckCircle2 className="w-5 h-5 text-secondary" />
                ) : (
                  <span className="w-5 h-5 rounded-full border-2 border-outline-variant inline-block" />
                )}
                <span className="font-mono text-[14px] font-bold text-primary tabular-nums mt-0.5">
                  {formatVnd(brand.price)}
                </span>
                <span className="text-[11px] text-on-surface-muted tabular-nums">
                  {brand.unitPriceLabel}
                </span>
              </div>
            </motion.button>
          )
        })}
      </div>
    </BottomSheet>
  )
}

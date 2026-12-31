import { ArrowLeftRight, Trash2 } from "lucide-react"
import { formatVnd } from "../mocks/demoData"
import type { DrugItem } from "../types/pharmacy"
import { StatusBadge } from "./StatusBadge"

interface DrugItemCardProps {
  item: DrugItem
  canDelete?: boolean
  showInternalStockCount?: boolean
  onDelete?: () => void
  onOpenBrandSwap?: () => void
}

export function DrugItemCard({
  item,
  canDelete = false,
  showInternalStockCount = false,
  onDelete,
  onOpenBrandSwap,
}: DrugItemCardProps) {
  const isOut = item.stockStatus === "OUT_OF_STOCK"
  const isSubstituted = item.stockStatus === "SUBSTITUTED"
  const isLow = item.stockStatus === "LOW_STOCK"

  const leftBorder = isOut
    ? "border-l-[#EF4444]"
    : isSubstituted
    ? "border-l-[#00A896]"
    : isLow
    ? "border-l-[#D97706]"
    : "border-l-[#10B981]"

  return (
    <article
      className={`shrink-0 h-auto min-h-fit bg-white rounded-2xl border border-slate-200/80 border-l-[3px] ${leftBorder} p-4 flex flex-col`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-[14.5px] leading-snug font-semibold text-[#1E293B] break-words">
            {item.name}
          </h3>
          <p className="text-[12px] text-[#5B697E] tabular-nums mt-0.5 break-words">
            {item.quantityLabel} • {item.packagingLabel}
          </p>
          {item.replacedFrom && (
            <p className="text-[12px] text-[#00897B] font-medium mt-0.5 break-words">
              Đã đổi từ: {item.replacedFrom}
            </p>
          )}
          {item.brandOptions && item.brandOptions.length > 0 && !isOut && (
            <p className="text-[12px] text-[#00897B] font-medium mt-0.5 break-words">
              Có {item.brandOptions.length} lựa chọn hãng khác
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`shrink-0 whitespace-nowrap text-[14.5px] font-bold tabular-nums ${
              isOut ? "text-slate-400 line-through" : "text-[#00529B]"
            }`}
          >
            {formatVnd(item.price)}
          </span>
          {canDelete && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Xóa ${item.name} khỏi đơn`}
              className="w-8 h-8 rounded-full text-slate-400 hover:text-[#DC2626] hover:bg-[#FEF2F2] flex items-center justify-center shrink-0 active:scale-[0.98] transition-[transform,background-color,color] duration-150 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge variant={item.stockStatus} />
          {showInternalStockCount && typeof item.stockCount === "number" && (
            <span className="text-[12px] text-[#5B697E] tabular-nums whitespace-nowrap">
              Tồn kho: {item.stockCount} {item.stockUnit ?? "hộp"}
            </span>
          )}
        </div>

        {item.brandOptions && item.brandOptions.length > 0 && onOpenBrandSwap && !isOut && (
          <button
            type="button"
            onClick={onOpenBrandSwap}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#00A896]/40 bg-[#F0FDFA] px-3 py-1.5 text-[#00897B] text-[11.5px] font-semibold whitespace-nowrap cursor-pointer hover:bg-[#00A896]/10 active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span>Đổi hãng tương đương</span>
          </button>
        )}
      </div>
    </article>
  )
}

import { ArrowLeftRight, Trash2 } from "lucide-react"
import { motion } from "framer-motion"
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
    ? "border-l-[#F59E0B]"
    : "border-l-[#10B981]"

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ duration: 0.2 }}
      className={`shrink-0 h-auto min-h-fit bg-white rounded-[18px] border border-[#E2E8F0] border-l-[3px] ${leftBorder} py-3.5 px-4 shadow-card flex flex-col`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-[14.5px] leading-snug font-semibold text-[#1E293B] break-words">
            {item.name}
          </h3>
          <p className="text-[12px] text-on-surface-muted tabular-nums mt-0.5 break-words">
            {item.quantityLabel} • {item.packagingLabel}
          </p>
          {item.replacedFrom && (
            <p className="text-[12px] text-on-secondary-container font-medium mt-0.5 break-words">
              Đã đổi từ: {item.replacedFrom}
            </p>
          )}
          {item.brandOptions && item.brandOptions.length > 0 && !isOut && (
            <p className="text-[12px] text-on-secondary-container font-medium mt-0.5 break-words">
              Có {item.brandOptions.length} lựa chọn hãng khác
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`shrink-0 whitespace-nowrap text-[14px] font-bold tabular-nums font-mono ${
              isOut ? "text-slate-400 line-through" : "text-[#00529B]"
            }`}
          >
            {formatVnd(item.price)}
          </span>
          {canDelete && onDelete && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={onDelete}
              aria-label={`Xóa ${item.name} khỏi đơn`}
              className="w-8 h-8 rounded-full text-slate-400 hover:text-error hover:bg-error-container/50 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </motion.button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge variant={item.stockStatus} />
          {showInternalStockCount && typeof item.stockCount === "number" && (
            <span className="text-[12px] text-on-surface-muted tabular-nums whitespace-nowrap">
              Tồn kho: {item.stockCount} {item.stockUnit ?? "hộp"}
            </span>
          )}
        </div>

        {item.brandOptions && item.brandOptions.length > 0 && onOpenBrandSwap && !isOut && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onOpenBrandSwap}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#00A896]/40 bg-[#F0FDFA] px-3 py-1.5 text-[#00A896] text-[11px] font-bold whitespace-nowrap cursor-pointer hover:bg-[#00A896]/10 transition-colors"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
            <span>Đổi hãng tương đương</span>
          </motion.button>
        )}
      </div>
    </motion.article>
  )
}

import type { ReactNode } from "react"
import { ChevronRight, Pill } from "lucide-react"
import { calcOrderTotal, formatVnd } from "../mocks/demoData"
import type { Order } from "../types/pharmacy"
import {
  StatusBadge,
  orderStatusCardInteractive,
  orderStatusLeftBorder,
  orderStatusToBadge,
} from "./StatusBadge"

interface OrderCardProps {
  order: Order
  onOpen: () => void
  variant?: "compact" | "detailed"
  isFinished?: boolean
  footerHint?: string
  actionSlot?: ReactNode
  dataOrderCode?: string
  dataOrderFinished?: "true" | "false"
}

export function OrderCard({
  order,
  onOpen,
  variant = "detailed",
  isFinished = false,
  footerHint,
  actionSlot,
  dataOrderCode,
  dataOrderFinished,
}: OrderCardProps) {
  const badge = orderStatusToBadge(order.status)
  const total = calcOrderTotal(order)
  const leftBorder = isFinished ? "border-l-[#94A3B8]" : orderStatusLeftBorder(order.status)
  const interactiveTone = isFinished
    ? "hover:border-slate-300"
    : orderStatusCardInteractive(order.status)

  const containerClass = `shrink-0 h-auto min-h-fit w-full text-left rounded-2xl border border-slate-200/80 border-l-[3px] ${leftBorder} ${interactiveTone} ${
    isFinished ? "bg-slate-50/90" : "bg-white"
  } p-4 select-none touch-manipulation active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 flex flex-col gap-3 cursor-pointer`

  const body = (
    <>
      {/* Row 1: Order code + single StatusBadge */}
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[12px] font-medium text-slate-500 tabular-nums">
          {order.code}
        </span>
        <StatusBadge
          variant={isFinished ? "NEUTRAL" : badge.variant}
          label={badge.label}
        />
      </div>

      {/* Row 2: Compact or Detailed summary */}
      {variant === "compact" ? (
        <div className="flex items-center justify-between gap-2 min-w-0">
          <p className="text-[14px] text-[#1E293B] font-medium truncate min-w-0 flex-1">
            {order.summaryLabel}
          </p>
          <span className="text-[15px] font-bold text-[#00529B] tabular-nums shrink-0">
            {formatVnd(total)}
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isFinished ? "bg-slate-200/70" : "bg-[#F0FDFA]"
            }`}
          >
            <Pill
              className={`w-5 h-5 ${isFinished ? "text-slate-400" : "text-[#00A896]"}`}
              strokeWidth={1.75}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p
              className={`text-[14px] font-semibold truncate ${
                isFinished ? "text-slate-600" : "text-[#1E293B]"
              }`}
            >
              {order.summaryLabel}
            </p>
            <p
              className={`text-[12px] tabular-nums mt-0.5 ${
                isFinished ? "text-slate-400" : "text-[#5B697E]"
              }`}
            >
              {order.items.length} loại thuốc
            </p>
          </div>
        </div>
      )}

      {/* Row 3: Footer */}
      {variant === "compact" ? (
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <p className="text-[12px] text-[#5B697E] tabular-nums truncate">
            {footerHint ?? order.createdAt}
          </p>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.75} />
        </div>
      ) : (
        <div
          className={`flex items-center justify-between gap-2 pt-2.5 border-t ${
            isFinished ? "border-slate-200/80" : "border-slate-100"
          }`}
        >
          <span
            className={`text-[11.5px] tabular-nums truncate ${
              isFinished ? "text-slate-400" : "text-[#5B697E]"
            }`}
          >
            {footerHint ?? order.createdAt}
          </span>
          <span
            className={`text-[15px] font-bold tabular-nums shrink-0 ${
              isFinished ? "text-slate-500" : "text-[#00529B]"
            }`}
          >
            {formatVnd(total)}
          </span>
        </div>
      )}

      {actionSlot}
    </>
  )

  if (actionSlot) {
    return (
      <div
        data-order-code={dataOrderCode}
        data-order-finished={dataOrderFinished}
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onOpen()
          }
        }}
        className={containerClass}
      >
        {body}
      </div>
    )
  }

  return (
    <button
      data-order-code={dataOrderCode}
      data-order-finished={dataOrderFinished}
      type="button"
      onClick={onOpen}
      className={containerClass}
    >
      {body}
    </button>
  )
}

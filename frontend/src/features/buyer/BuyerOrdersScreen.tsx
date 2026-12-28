import { useState } from "react"
import { motion } from "framer-motion"
import { useDemoApp } from "../../context/DemoAppContext"
import { calcOrderTotal, formatVnd } from "../../mocks/demoData"
import { StatusBadge, orderStatusToBadge } from "../../components/StatusBadge"
import { TopHeader } from "../../components/TopHeader"

type OrderFilter = "all" | "pending" | "delivering"

export function BuyerOrdersScreen() {
  const { orders, navigate, revisedOrderSent } = useDemoApp()
  const [filter, setFilter] = useState<OrderFilter>("all")

  const buyerOrders = orders.filter((o) => o.customerName === "Nguyễn Văn Minh")

  const filtered = buyerOrders.filter((o) => {
    if (filter === "pending") {
      return (
        o.status === "PENDING_CONFIRM" ||
        o.status === "OUT_OF_STOCK_BLOCKED" ||
        o.status === "REVISED_PENDING"
      )
    }
    if (filter === "delivering") {
      return (
        o.status === "PENDING_APPROVAL" ||
        o.status === "PICKING" ||
        o.status === "DELIVERING" ||
        o.status === "DELIVERED"
      )
    }
    return true
  })

  return (
    <div className="flex-1 flex flex-col bg-surface overflow-hidden">
      <TopHeader title="Đơn hàng của tôi" subtitle="Theo dõi báo giá & giao nhận" />

      <div className="px-4 pt-3 pb-2 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
        {(
          [
            { id: "all", label: `Tất cả (${buyerOrders.length})` },
            { id: "pending", label: "Cần xác nhận" },
            { id: "delivering", label: "Đang xử lý / giao" },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id
          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => setFilter(tab.id)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-primary text-white shadow-sm"
                  : "bg-white border border-outline-variant text-on-surface-muted"
              }`}
            >
              {tab.label}
            </motion.button>
          )
        })}
      </div>

      <main className="flex-1 overflow-y-auto no-scrollbar px-4 py-2 pb-28 flex flex-col gap-3">
        {filtered.map((order) => {
          const badge = orderStatusToBadge(order.status)
          const total = calcOrderTotal(order)
          return (
            <motion.button
              key={order.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                if (order.status === "OUT_OF_STOCK_BLOCKED") {
                  navigate("buyer-quote-4b", order.id)
                } else if (order.status === "REVISED_PENDING") {
                  navigate(revisedOrderSent ? "buyer-chat-9b" : "buyer-chat-9a", order.id)
                } else if (order.status === "PENDING_CONFIRM") {
                  navigate("buyer-quote-4a", order.id)
                } else {
                  navigate("buyer-tracking-4d", order.id)
                }
              }}
              className="w-full text-left bg-surface-card rounded-2xl border border-outline-variant p-4 shadow-card hover:border-primary/40 flex flex-col gap-2 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[12px] font-medium text-primary tabular-nums">
                  {order.code}
                </span>
                <StatusBadge variant={badge.variant} label={badge.label} />
              </div>

              <p className="text-[14px] font-semibold text-on-surface">{order.summaryLabel}</p>

              <div className="flex items-center justify-between pt-1 border-t border-outline-variant/60 text-[12px]">
                <span className="text-on-surface-muted tabular-nums">{order.createdAt}</span>
                <span className="font-mono font-bold text-primary tabular-nums">
                  {formatVnd(total)}
                </span>
              </div>
            </motion.button>
          )
        })}
      </main>
    </div>
  )
}

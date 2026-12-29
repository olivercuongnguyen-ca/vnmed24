import { useState } from "react"
import { ClipboardPlus, Pill } from "lucide-react"
import { motion } from "framer-motion"
import { useDemoApp } from "../../context/DemoAppContext"
import { calcOrderTotal, formatVnd } from "../../mocks/demoData"
import {
  StatusBadge,
  orderStatusLeftBorder,
  orderStatusToBadge,
} from "../../components/StatusBadge"
import { SubHeader } from "../../components/TopHeader"

type OrderFilter = "all" | "pending" | "delivering" | "delivered"

export function BuyerOrdersScreen() {
  const { orders, navigate, revisedOrderSent } = useDemoApp()
  const [filter, setFilter] = useState<OrderFilter>("all")

  const buyerOrders = orders.filter(
    (o) => o.isApiOrder || o.customerName === "Nguyễn Văn Minh"
  )

  const filtered = buyerOrders.filter((o) => {
    if (filter === "pending") {
      return (
        o.status === "PENDING_CONFIRM" ||
        o.status === "PENDING_APPROVAL" ||
        o.status === "OUT_OF_STOCK_BLOCKED" ||
        o.status === "REVISED_PENDING"
      )
    }
    if (filter === "delivering") {
      return o.status === "PICKING" || o.status === "DELIVERING"
    }
    if (filter === "delivered") {
      return o.status === "DELIVERED"
    }
    return true
  })

  const tabs: { id: OrderFilter; label: string }[] = [
    { id: "all", label: "Tất cả" },
    { id: "pending", label: "Chờ duyệt" },
    { id: "delivering", label: "Đang giao" },
    { id: "delivered", label: "Đã giao" },
  ]

  return (
    <div className="flex-1 flex flex-col bg-[#F4F8FB] overflow-hidden">
      <SubHeader title="Đơn hàng của tôi" subtitle="Theo dõi báo giá & giao nhận" />

      {/* Segmented Pill Bar */}
      <div className="px-4 pt-3 pb-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
        {tabs.map((tab) => {
          const active = filter === tab.id
          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setFilter(tab.id)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-[#00A896] text-white shadow-sm"
                  : "bg-white border border-[#E2E8F0] text-[#5B697E] hover:border-[#00A896]/40"
              }`}
            >
              {tab.label}
            </motion.button>
          )
        })}
      </div>

      <main className="flex-1 overflow-y-auto no-scrollbar px-4 py-1.5 pb-24 flex flex-col gap-3">
        {filtered.length === 0 ? (
          <div className="mt-6 bg-white rounded-[20px] border border-[#E2E8F0] shadow-card px-6 py-10 flex flex-col items-center text-center gap-3.5">
            <div className="w-16 h-16 rounded-full bg-[#F0FDFA] flex items-center justify-center">
              <ClipboardPlus className="w-8 h-8 text-[#00A896]" strokeWidth={1.6} />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-[15px] font-bold text-[#1E293B]">
                Chưa có đơn hàng nào
              </h2>
              <p className="text-[12.5px] leading-relaxed text-[#5B697E]">
                Chụp ảnh đơn thuốc để AI đọc nhanh và nhận báo giá từ Dược sĩ VNMED24.
              </p>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate("buyer-camera")}
              className="mt-1 h-11 px-5 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13px] font-bold shadow-sm transition-colors cursor-pointer"
            >
              Chụp đơn thuốc ngay
            </motion.button>
          </div>
        ) : (
          filtered.map((order) => {
            const badge = orderStatusToBadge(order.status)
            const total = calcOrderTotal(order)
            const leftBorder = orderStatusLeftBorder(order.status)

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
                className={`w-full text-left bg-white rounded-[20px] border border-[#E2E8F0] border-l-[3px] ${leftBorder} p-4 shadow-card hover:border-[#00A896]/45 transition-colors flex flex-col gap-3 cursor-pointer`}
              >
                {/* Row 1: Order code + Pastel StatusBadge */}
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] font-medium text-slate-400 tabular-nums">
                    {order.code}
                  </span>
                  <StatusBadge variant={badge.variant} label={badge.label} />
                </div>

                {/* Row 2: 40x40 Thumbnail + Summary + Item count */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-[12px] bg-[#F0FDFA] flex items-center justify-center shrink-0">
                    <Pill className="w-5 h-5 text-[#00A896]" strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-[#1E293B] truncate">
                      {order.summaryLabel}
                    </p>
                    <p className="text-[12px] text-[#5B697E] tabular-nums mt-0.5">
                      {order.items.length} loại thuốc
                    </p>
                  </div>
                </div>

                {/* Row 3: Footer (Updated time + Bold Medical Blue Total) */}
                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                  <span className="text-[11.5px] text-[#5B697E] tabular-nums truncate">
                    {order.createdAt}
                  </span>
                  <span className="font-mono text-[15px] font-bold text-[#00529B] tabular-nums shrink-0">
                    {formatVnd(total)}
                  </span>
                </div>
              </motion.button>
            )
          })
        )}
      </main>
    </div>
  )
}

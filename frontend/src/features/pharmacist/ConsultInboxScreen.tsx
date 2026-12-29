import { useState } from "react"
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  MessageSquare,
  XCircle,
} from "lucide-react"
import { motion } from "framer-motion"
import { AppIcon } from "../../components/AppIcon"
import { StatusBadge, orderStatusToBadge } from "../../components/StatusBadge"
import { SubHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import type { ConsultStage, Order } from "../../types/pharmacy"

function isUrgentConsult(order: Order): boolean {
  return (
    order.consultStage === "URGENT" ||
    (!order.consultStage && order.status === "OUT_OF_STOCK_BLOCKED")
  )
}

function isInProgressConsult(order: Order): boolean {
  return (
    order.consultStage === "IN_PROGRESS" ||
    (!order.consultStage && order.status === "REVISED_PENDING")
  )
}

function isCompletedConsult(order: Order): boolean {
  return order.consultStage === "COMPLETED"
}

export function ConsultInboxScreen() {
  const { orders, navigate, acceptConsultOrder } = useDemoApp()
  const [filter, setFilter] = useState<ConsultStage>("URGENT")

  const urgentOrders = orders.filter(isUrgentConsult)
  const inProgressOrders = orders.filter(isInProgressConsult)
  const completedOrders = orders.filter(isCompletedConsult)

  const filtered =
    filter === "URGENT"
      ? urgentOrders
      : filter === "IN_PROGRESS"
      ? inProgressOrders
      : completedOrders

  const tabs: { id: ConsultStage; label: string }[] = [
    { id: "URGENT", label: `Cần tư vấn gấp (${urgentOrders.length})` },
    { id: "IN_PROGRESS", label: `Đang tư vấn (${inProgressOrders.length})` },
    { id: "COMPLETED", label: `Đã xong (${completedOrders.length})` },
  ]

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F8FB] overflow-hidden">
      <SubHeader
        title="Tiếp nhận tư vấn"
        subtitle="Quản lý hội thoại tư vấn thuốc với khách hàng"
      />

      {/* Filter Pills — synced with PharmacistReturnsScreen */}
      <div className="shrink-0 w-full">
        <div className="app-container px-4 md:px-6 pt-3 pb-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const active = filter === tab.id
            return (
              <motion.button
                key={tab.id}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setFilter(tab.id)}
                className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#00A896] text-white shadow-xs"
                    : "bg-white border border-[#E2E8F0] text-[#5B697E] hover:border-[#00A896]/40"
                }`}
              >
                {tab.label}
              </motion.button>
            )
          })}
        </div>
      </div>

      <main className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
        <div className="app-container px-4 md:px-6 py-1.5 flex flex-col gap-3">
          {filtered.length === 0 ? (
            <div className="mt-4 bg-white rounded-[20px] border border-[#E2E8F0] p-8 text-center shadow-card">
              <p className="text-[13.5px] font-medium text-[#5B697E]">
                {filter === "URGENT"
                  ? "Không có ca nào đang cần tư vấn gấp."
                  : filter === "IN_PROGRESS"
                  ? "Không có hội thoại tư vấn nào đang nhắn dở."
                  : "Chưa có ca tư vấn nào đã hoàn tất."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filtered.map((order) => {
                if (filter === "URGENT") {
                  const badge = orderStatusToBadge(order.status)
                  const flaggedItem =
                    order.items.find((i) => i.stockStatus === "OUT_OF_STOCK") ??
                    order.items.find((i) => i.stockStatus === "LOW_STOCK")
                  const leftBorder =
                    flaggedItem?.stockStatus === "OUT_OF_STOCK"
                      ? "border-l-[#EF4444]"
                      : "border-l-[#F59E0B]"

                  return (
                    <article
                      key={order.id}
                      className={`bg-white rounded-[20px] border border-[#E2E8F0] border-l-[3px] ${leftBorder} p-4 shadow-card flex flex-col gap-2.5`}
                    >
                      <header className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono text-[12px] font-semibold text-[#00529B] tabular-nums">
                            {order.code}
                          </span>
                          <span className="text-[11.5px] text-slate-400 tabular-nums truncate">
                            • {order.waitTimeLabel ?? order.createdAt}
                          </span>
                        </div>
                        <StatusBadge variant={badge.variant} label={badge.label} />
                      </header>

                      <div className="flex flex-col gap-1.5">
                        <h2 className="text-[15px] font-semibold text-[#1E293B] truncate">
                          {order.customerName}
                        </h2>
                        {flaggedItem && (
                          <div
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[12px] font-medium ${
                              flaggedItem.stockStatus === "OUT_OF_STOCK"
                                ? "bg-[#FEF2F2] text-[#DC2626]"
                                : "bg-[#FFFBEB] text-[#B45309]"
                            }`}
                          >
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {flaggedItem.stockStatus === "OUT_OF_STOCK"
                                ? "Hết hàng: "
                                : "Sắp hết: "}
                              <strong>{flaggedItem.name}</strong>
                            </span>
                          </div>
                        )}
                      </div>

                      <p className="text-[12.5px] text-slate-600 leading-snug line-clamp-2 bg-[#F4F8FB] rounded-xl px-3 py-2">
                        {order.lastChatPreview ??
                          "Khách hàng đang chờ Dược sĩ tư vấn đổi thuốc tương đương..."}
                      </p>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => acceptConsultOrder(order.id)}
                        className="w-full h-10 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13px] font-bold shadow-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <AppIcon name="chat" size={17} variant="white" />
                        <span>Tiếp nhận &amp; Chat ngay</span>
                      </motion.button>
                    </article>
                  )
                }

                if (filter === "IN_PROGRESS") {
                  const isRevisedPending = order.status === "REVISED_PENDING"
                  return (
                    <article
                      key={order.id}
                      className="bg-white rounded-[20px] border border-[#E2E8F0] border-l-[3px] border-l-[#00529B] p-4 shadow-card flex flex-col gap-2.5"
                    >
                      <header className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono text-[12px] font-semibold text-[#00529B] tabular-nums">
                            {order.code}
                          </span>
                          <span className="text-[11.5px] text-slate-400 tabular-nums truncate">
                            • {order.waitTimeLabel ?? order.createdAt}
                          </span>
                        </div>
                        <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#00529B] text-[11px] font-semibold whitespace-nowrap">
                          {isRevisedPending ? "Chờ khách chốt" : "Đang nhắn dở"}
                        </span>
                      </header>

                      <div className="flex flex-col gap-1.5">
                        <h2 className="text-[15px] font-semibold text-[#1E293B] truncate">
                          {order.customerName}
                        </h2>
                        {order.replacedPair ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F0FDFA] text-[#00897B] text-[12px] font-medium min-w-0">
                            <span className="truncate">
                              Đề xuất đổi: <strong>{order.replacedPair.from}</strong>
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                            <strong className="truncate">{order.replacedPair.to}</strong>
                          </div>
                        ) : (
                          <p className="text-[12px] text-[#5B697E] truncate">
                            {order.summaryLabel}
                          </p>
                        )}
                      </div>

                      <p className="text-[12.5px] text-slate-600 leading-snug line-clamp-2 bg-[#F4F8FB] rounded-xl px-3 py-2">
                        {order.lastChatPreview ??
                          "Hội thoại đang chờ phản hồi tiếp theo từ khách hàng..."}
                      </p>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => navigate("pharmacist-chat-11", order.id)}
                        className="w-full h-10 rounded-xl bg-[#00529B] hover:bg-[#003F7A] text-white text-[13px] font-bold shadow-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <MessageSquare className="w-4 h-4 shrink-0" />
                        <span>Tiếp tục chat</span>
                      </motion.button>
                    </article>
                  )
                }

                // COMPLETED tab
                const isConfirmed =
                  order.consultOutcome === "CONFIRMED" ||
                  (!order.consultOutcome &&
                    order.status !== "CANCELLED" &&
                    order.status !== "REJECTED")

                return (
                  <article
                    key={order.id}
                    className={`bg-white rounded-[20px] border border-[#E2E8F0] border-l-[3px] ${
                      isConfirmed ? "border-l-[#00A896]" : "border-l-[#94A3B8]"
                    } p-4 shadow-card flex flex-col gap-2.5`}
                  >
                    <header className="flex items-start justify-between gap-2">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-mono text-[12px] font-semibold text-[#00529B] tabular-nums whitespace-nowrap">
                          {order.code}
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums truncate">
                          {order.createdAt}
                        </span>
                      </div>
                      {isConfirmed ? (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] text-[11px] font-semibold whitespace-nowrap">
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          <span>Khách đã chốt đơn</span>
                        </span>
                      ) : (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-semibold whitespace-nowrap">
                          <XCircle className="w-3 h-3 shrink-0" />
                          <span>Khách đã hủy đơn</span>
                        </span>
                      )}
                    </header>

                    <div className="flex flex-col gap-1">
                      <h2 className="text-[15px] font-semibold text-[#1E293B] truncate">
                        {order.customerName}
                      </h2>
                      <p className="text-[12px] text-[#5B697E] truncate">
                        {order.summaryLabel}
                      </p>
                    </div>

                    <p className="text-[12.5px] text-slate-600 leading-snug line-clamp-2 bg-[#F4F8FB] rounded-xl px-3 py-2">
                      {order.lastChatPreview ??
                        (isConfirmed
                          ? "Khách hàng đã xác nhận chốt đơn sau khi được tư vấn."
                          : "Khách hàng đã hủy đơn sau khi trao đổi.")}
                    </p>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => navigate("pharmacist-chat-11", order.id)}
                      className="w-full h-9 rounded-xl bg-[#F4F8FB] hover:bg-[#EFF6FF] border border-[#E2E8F0] text-[#00529B] text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Eye className="w-4 h-4 shrink-0" />
                      <span>Xem lại hội thoại</span>
                    </motion.button>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

import { useState } from "react"
import { CheckCircle2, ChevronRight, Lock, XCircle } from "lucide-react"
import { motion } from "framer-motion"
import { SubHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import { CLOSED_CHAT_HISTORIES } from "../../mocks/demoData"
import type { Order } from "../../types/pharmacy"

type BuyerChatFilter = "all" | "active" | "closed"

interface ChatThread {
  order: Order
  pharmacistName: string
  isClosed: boolean
  isCancelled: boolean
  lastMessage: string
  timeLabel: string
  unread: boolean
}

export function BuyerChatInboxScreen() {
  const { orders, chatMessages, revisedOrderSent, hasUnreadBuyerChat, navigate } = useDemoApp()
  const [filter, setFilter] = useState<BuyerChatFilter>("all")

  const buyerOrders = orders.filter((o) => o.customerName === "Nguyễn Văn Minh")

  const threads: ChatThread[] = buyerOrders
    .filter(
      (o) =>
        o.status === "OUT_OF_STOCK_BLOCKED" ||
        o.status === "REVISED_PENDING" ||
        Boolean(CLOSED_CHAT_HISTORIES[o.id]) ||
        o.id === "order-092"
    )
    .map((order) => {
      const closedMeta = CLOSED_CHAT_HISTORIES[order.id]
      const isClosed =
        Boolean(closedMeta) ||
        (order.status !== "OUT_OF_STOCK_BLOCKED" && order.status !== "REVISED_PENDING")
      const isCancelled = order.status === "CANCELLED" || order.status === "REJECTED"
      const lastActiveMsg = chatMessages[chatMessages.length - 1]
      const lastClosedMsg = closedMeta?.messages[closedMeta.messages.length - 1]

      return {
        order,
        pharmacistName: closedMeta?.pharmacistName ?? "Dược sĩ Lan Anh",
        isClosed,
        isCancelled,
        lastMessage:
          (isClosed ? lastClosedMsg?.text : lastActiveMsg?.text) ??
          order.lastChatPreview ??
          "Bấm để xem nội dung trao đổi với dược sĩ.",
        timeLabel:
          (isClosed ? closedMeta?.closedAt : lastActiveMsg?.time) ?? order.createdAt,
        unread: !isClosed && hasUnreadBuyerChat,
      }
    })
    .sort((a, b) => Number(a.isClosed) - Number(b.isClosed))

  const activeThreads = threads.filter((t) => !t.isClosed)
  const closedThreads = threads.filter((t) => t.isClosed)

  const filtered =
    filter === "active"
      ? activeThreads
      : filter === "closed"
      ? closedThreads
      : threads

  const tabs: { id: BuyerChatFilter; label: string }[] = [
    { id: "all", label: `Tất cả (${threads.length})` },
    { id: "active", label: `Đang hỗ trợ (${activeThreads.length})` },
    { id: "closed", label: `Đã đóng (${closedThreads.length})` },
  ]

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F8FB] overflow-hidden">
      <SubHeader
        title="Chat với dược sĩ"
        subtitle="Tư vấn đơn thuốc & lịch sử hỗ trợ"
      />

      {/* Filter Pills */}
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
                {filter === "active"
                  ? "Hiện chưa có hội thoại nào đang hỗ trợ."
                  : filter === "closed"
                  ? "Chưa có đoạn chat nào đã đóng."
                  : "Chưa có hội thoại tư vấn nào."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filtered.map((thread) => (
                <motion.button
                  key={thread.order.id}
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => {
                    if (!thread.isClosed) {
                      navigate(
                        revisedOrderSent && thread.order.id === "order-092"
                          ? "buyer-chat-9b"
                          : "buyer-chat-9a",
                        thread.order.id
                      )
                    } else {
                      navigate("buyer-chat-9a", thread.order.id)
                    }
                  }}
                  className={`w-full text-left bg-white rounded-[20px] border border-[#E2E8F0] border-l-[3px] ${
                    thread.isClosed ? "border-l-[#94A3B8]" : "border-l-[#00A896]"
                  } p-4 shadow-card hover:border-[#00A896]/45 transition-colors flex flex-col gap-2.5 cursor-pointer`}
                >
                  {/* Row 1: Avatar + Pharmacist name + Order code + Status badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative shrink-0">
                        <img
                          src="/assets/pharmacist-avatar.png"
                          alt={thread.pharmacistName}
                          className="w-10 h-10 rounded-full object-cover border border-[#E2E8F0]"
                        />
                        {!thread.isClosed && (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] border-2 border-white absolute bottom-0 right-0" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h2 className="text-[14.5px] font-semibold text-[#1E293B] truncate">
                            {thread.pharmacistName}
                          </h2>
                          {thread.unread && (
                            <span
                              aria-label="Tin nhắn chưa đọc"
                              className="w-2 h-2 rounded-full bg-[#DC2626] shrink-0"
                            />
                          )}
                        </div>
                        <p className="font-mono text-[11.5px] font-medium text-[#00529B] tabular-nums">
                          {thread.order.code}
                        </p>
                      </div>
                    </div>

                    {!thread.isClosed ? (
                      <span className="shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#00897B] text-[11px] font-semibold whitespace-nowrap">
                        Đang hỗ trợ
                      </span>
                    ) : thread.isCancelled ? (
                      <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[10.5px] font-semibold whitespace-nowrap">
                        <XCircle className="w-3 h-3 shrink-0" />
                        <span>Đã đóng • Đã hủy</span>
                      </span>
                    ) : (
                      <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] text-[10.5px] font-semibold whitespace-nowrap">
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        <span>Đã đóng • Chốt đơn</span>
                      </span>
                    )}
                  </div>

                  {/* Row 2: Order summary + Last message preview */}
                  <div className="flex flex-col gap-1.5">
                    <p className="text-[12px] text-[#5B697E] truncate">
                      {thread.order.summaryLabel}
                    </p>
                    <div className="bg-[#F4F8FB] rounded-xl px-3 py-2">
                      <p className="text-[12.5px] text-slate-600 leading-snug line-clamp-2">
                        {thread.lastMessage}
                      </p>
                    </div>
                  </div>

                  {/* Row 3: Time + Action hint */}
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 text-[11.5px]">
                    <span className="text-slate-400 tabular-nums inline-flex items-center gap-1 truncate">
                      {thread.isClosed && <Lock className="w-3 h-3 shrink-0" />}
                      <span className="truncate">{thread.timeLabel}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-0.5 font-semibold shrink-0 ${
                        thread.isClosed ? "text-[#00529B]" : "text-[#00897B]"
                      }`}
                    >
                      <span>{thread.isClosed ? "Đọc lại" : "Nhắn tiếp"}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

import { useEffect, useRef, useState } from "react"
import {
  AlertTriangle,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  FileText,
  Lock,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"
import { AppIcon } from "../../components/AppIcon"
import { ConfirmBottomSheet } from "../../components/ConfirmModal"
import { StatusBadge } from "../../components/StatusBadge"
import { SubHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import {
  CLOSED_CHAT_HISTORIES,
  calcOrderSubtotal,
  calcOrderTotal,
  formatVnd,
} from "../../mocks/demoData"

export function BuyerChatScreen({ mode }: { mode: "9a" | "9b" }) {
  const {
    orders,
    activeOrderId,
    chatMessages,
    sendChatMessage,
    goBack,
    navigate,
    reorderCancelledOrder,
    setOriginalRxOpen,
    simulatePharmacistSendRevised,
    confirmOrder,
    cancelOrder,
    showToast,
  } = useDemoApp()

  const order =
    orders.find((o) => o.id === activeOrderId) ??
    orders.find((o) => o.id === "order-092") ??
    orders[0]
  const closedMeta = CLOSED_CHAT_HISTORIES[order.id]
  const isClosed =
    Boolean(closedMeta) ||
    (order.status !== "OUT_OF_STOCK_BLOCKED" && order.status !== "REVISED_PENDING")
  const isCancelled = order.status === "CANCELLED" || order.status === "REJECTED"
  const pharmacistName = closedMeta?.pharmacistName ?? "Dược sĩ Lan Anh"
  const displayMessages = closedMeta ? closedMeta.messages : chatMessages

  const [input, setInput] = useState("")
  const [pinnedExpanded, setPinnedExpanded] = useState(true)
  const [cancelOpen, setCancelOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    })
  }, [displayMessages.length, order.id])

  const subtotal = calcOrderSubtotal(order)
  const total = calcOrderTotal(order)

  const handleSend = () => {
    if (!input.trim()) return
    sendChatMessage("buyer", input)
    setInput("")
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F8FB] overflow-hidden">
      {/* Top Chat Header */}
      <SubHeader
        title={pharmacistName}
        subtitle={order.code}
        subtitleMono
        onBack={goBack}
        leftSlot={
          <div className="relative shrink-0">
            <img
              src="/assets/pharmacist-avatar.png"
              alt={pharmacistName}
              className="w-9 h-9 rounded-full object-cover border border-slate-200/80"
            />
            {!isClosed && (
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] border-2 border-white absolute bottom-0 right-0" />
            )}
          </div>
        }
        rightSlot={
          <button
            type="button"
            onClick={() => setOriginalRxOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200/80 text-[#00529B] text-[11.5px] font-semibold cursor-pointer hover:bg-[#F0FDFA] active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            <FileText className="w-3.5 h-3.5 text-[#00A896]" strokeWidth={1.75} />
            <span>Xem đơn gốc</span>
          </button>
        }
      />

      {/* Closed conversation info banner */}
      {isClosed && (
        <div className="shrink-0 bg-slate-100 border-b border-slate-200/80 py-2">
          <div className="app-container-narrow px-4 flex items-center justify-between gap-2 text-[12px]">
            <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium min-w-0 truncate">
              <Lock className="w-3.5 h-3.5 shrink-0 text-slate-500" strokeWidth={1.75} />
              <span className="truncate">Hội thoại đã hỗ trợ xong &amp; đã đóng</span>
            </span>
            {isCancelled ? (
              <StatusBadge variant="NEUTRAL" label="Đã hủy đơn" />
            ) : (
              <StatusBadge variant="DELIVERED" label="Đã chốt đơn" />
            )}
          </div>
        </div>
      )}

      {/* 9B: Sticky Pinned REVISED Order Card */}
      {!isClosed && mode === "9b" && (
        <motion.section
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          aria-label="Đơn mới đã được Dược sĩ điều chỉnh"
          className="shrink-0 relative z-20 bg-[#F4F8FB] border-b border-slate-200/80"
        >
          <div className="app-container-narrow px-4 py-2.5">
            <article className="bg-[#F0FDFA] rounded-2xl border-[1.5px] border-[#00A896] p-3.5 flex flex-col gap-2">
              <header className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <BadgeCheck className="w-4 h-4 text-[#00A896] shrink-0" strokeWidth={1.75} />
                  <h2 className="text-[13px] font-semibold text-[#1E293B] truncate">
                    Đơn mới đã được Dược sĩ duyệt
                  </h2>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="font-mono text-[11px] text-[#5B697E] tabular-nums">
                    {order.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPinnedExpanded((prev) => !prev)}
                    aria-label={pinnedExpanded ? "Thu gọn thẻ đơn mới" : "Mở rộng thẻ đơn mới"}
                    className="w-6 h-6 rounded-full hover:bg-[#00A896]/15 flex items-center justify-center text-[#00A896] cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
                  >
                    {pinnedExpanded ? (
                      <ChevronUp className="w-4 h-4" strokeWidth={1.75} />
                    ) : (
                      <ChevronDown className="w-4 h-4" strokeWidth={1.75} />
                    )}
                  </button>
                </div>
              </header>

              <AnimatePresence initial={false}>
                {pinnedExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.16, ease: "easeOut" }}
                    className="overflow-hidden flex flex-col gap-2"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#1E293B]">
                      <span className="font-semibold tabular-nums">{order.items.length} thuốc</span>
                      <span className="text-slate-400">•</span>
                      <span>
                        <strong>Đã đổi:</strong> {order.replacedPair?.from ?? "Alpha Choay"} →
                      </span>
                      <StatusBadge
                        variant="SUBSTITUTED"
                        label={order.replacedPair?.to ?? "Serratiopeptidase 10mg"}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[12px] text-[#5B697E] tabular-nums">
                      <span>
                        Tạm tính: {formatVnd(subtotal)} • Ship: {formatVnd(order.shippingFee)}
                      </span>
                      <span className="text-[14px] font-bold text-[#00529B] tabular-nums">
                        {formatVnd(total)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setCancelOpen(true)}
                        className="w-[32%] shrink-0 h-10 rounded-xl btn-destructive-outline text-[12.5px] font-semibold cursor-pointer active:scale-[0.98]"
                      >
                        Hủy đơn
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmOrder(order.id)}
                        className="flex-1 h-10 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[12.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
                      >
                        Xác nhận &amp; Chốt đơn mới
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </article>
          </div>
        </motion.section>
      )}

      {/* Independent Scrollable Chat Thread */}
      <main
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-4"
      >
        <div className="app-container-narrow px-4 pt-3.5 flex flex-col gap-3.5">
          {/* 9A: Out-of-stock summary card */}
          {!isClosed && mode === "9a" && (
            <article className="bg-white rounded-2xl border border-[#FECACA] overflow-hidden shrink-0">
              <header className="bg-[#FEF2F2] px-3.5 py-2 border-b border-[#FECACA] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" strokeWidth={1.75} />
                  <StatusBadge variant="OUT_OF_STOCK" label="Hết 1 thuốc" />
                </div>
                <span className="font-mono text-[11px] font-medium text-[#DC2626] tabular-nums shrink-0">
                  {order.code}
                </span>
              </header>

              <div className="p-3.5 flex flex-col gap-2">
                {order.items.map((item) => {
                  const isOut = item.stockStatus === "OUT_OF_STOCK"
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100 last:border-b-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-[13px] font-semibold truncate ${
                            isOut ? "text-slate-400 line-through" : "text-[#1E293B]"
                          }`}
                        >
                          {item.name}
                        </p>
                        <p className="text-[11px] text-[#5B697E] tabular-nums">
                          {item.quantityLabel}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge variant={item.stockStatus} />
                        <span
                          className={`text-[12.5px] font-semibold tabular-nums ${
                            isOut ? "text-slate-400 line-through" : "text-[#00529B]"
                          }`}
                        >
                          {formatVnd(item.price)}
                        </span>
                      </div>
                    </div>
                  )
                })}

                <div className="mt-1 px-3 py-2 rounded-xl bg-[#F4F8FB] flex items-center justify-between gap-2 text-[12px]">
                  <span className="text-[#5B697E]">
                    Tổng ước lượng (đã gồm 20.000đ ship):
                  </span>
                  <span className="font-bold text-[#00529B] tabular-nums shrink-0">
                    {formatVnd(total)}
                  </span>
                </div>
              </div>
            </article>
          )}

          {/* Messages */}
          {displayMessages.map((msg) => {
            const isBuyer = msg.sender === "buyer"
            return (
              <div
                key={msg.id}
                className={`flex items-end gap-2 ${isBuyer ? "justify-end" : ""}`}
              >
                {!isBuyer && (
                  <img
                    src="/assets/pharmacist-avatar.png"
                    alt={pharmacistName}
                    className="w-7 h-7 rounded-full object-cover border border-slate-200/80 shrink-0"
                  />
                )}
                <div
                  className={`max-w-[82%] px-3.5 py-2.5 ${
                    isBuyer
                      ? "bg-[#00A896] text-white rounded-2xl rounded-tr-sm"
                      : "bg-white border border-slate-200/80 text-[#1E293B] rounded-2xl rounded-tl-sm"
                  }`}
                >
                  <p className="text-[13px] leading-relaxed">{msg.text}</p>
                  <span
                    className={`block mt-1 text-[10.5px] tabular-nums ${
                      isBuyer ? "text-white/80 text-right" : "text-slate-400"
                    }`}
                  >
                    {msg.time}
                  </span>
                </div>
              </div>
            )
          })}

          {/* Demo trigger from 9A -> 9B */}
          {!isClosed && mode === "9a" && (
            <button
              type="button"
              onClick={simulatePharmacistSendRevised}
              className="self-center mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F0FDFA] border border-[#00A896]/35 text-[#00897B] text-[12px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
            >
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Giả lập Dược sĩ gửi đơn mới (→ 9B)</span>
            </button>
          )}
        </div>
      </main>

      {/* Pinned Bottom Bar: Input (active) or Read-only status (closed) */}
      {isClosed ? (
        <footer className="shrink-0 bg-white border-t border-slate-200/80 py-3 pb-[max(16px,var(--sab))] z-30">
          <div className="app-container-narrow px-4 flex flex-col items-center gap-2">
            <p className="text-[12px] text-[#5B697E] text-center">
              Đoạn chat này đã đóng. Bạn đang xem lại lịch sử tư vấn.
            </p>
            {isCancelled ? (
              <button
                type="button"
                onClick={() => reorderCancelledOrder(order.id)}
                className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
              >
                <RotateCcw className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>Đặt lại đơn này</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate("buyer-tracking-4d", order.id)}
                className="w-full h-11 rounded-xl bg-[#F4F8FB] hover:bg-[#EFF6FF] border border-slate-200/80 text-[#00529B] text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
              >
                <FileText className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>Xem chi tiết đơn hàng</span>
              </button>
            )}
          </div>
        </footer>
      ) : (
        <footer className="shrink-0 bg-white border-t border-slate-200/80 py-2.5 pb-[max(16px,var(--sab))] z-30">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSend()
            }}
            className="app-container-narrow px-3 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => showToast("Đã đính kèm ảnh đơn thuốc mẫu (Demo)")}
              aria-label="Chụp hoặc đính kèm ảnh"
              className="w-10 h-10 rounded-full bg-[#F0FDFA] border border-[#00A896]/20 hover:bg-[#00A896]/15 flex items-center justify-center shrink-0 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
            >
              <AppIcon name="camera" size={20} />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhắn tin cho Dược sĩ..."
              className="flex-1 h-10 rounded-full border border-slate-200/80 bg-[#F4F8FB] px-4 text-[13.5px] text-[#1E293B] placeholder:text-slate-400 focus:border-[#00A896] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A896]/15"
            />
            <button
              type="submit"
              aria-label="Gửi tin nhắn"
              className="w-10 h-10 rounded-full bg-[#00A896] hover:bg-[#00897B] text-white flex items-center justify-center shrink-0 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
            >
              <Send className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </form>
        </footer>
      )}

      <ConfirmBottomSheet
        open={cancelOpen}
        title="Hủy đơn đã điều chỉnh?"
        description={`Bạn chắc chắn muốn hủy đơn ${order.code}?`}
        confirmLabel="Hủy đơn"
        cancelLabel="Giữ lại"
        onClose={() => setCancelOpen(false)}
        onConfirm={() => {
          setCancelOpen(false)
          cancelOrder(order.id)
        }}
      />
    </div>
  )
}

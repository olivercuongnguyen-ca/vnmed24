import { useEffect, useRef, useState } from "react"
import {
  AlertTriangle,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  FileText,
  ImagePlus,
  Send,
  Sparkles,
} from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"
import { ConfirmModal } from "../../components/ConfirmModal"
import { StatusBadge } from "../../components/StatusBadge"
import { TopHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import { calcOrderSubtotal, calcOrderTotal, formatVnd } from "../../mocks/demoData"

export function BuyerChatScreen({ mode }: { mode: "9a" | "9b" }) {
  const {
    orders,
    chatMessages,
    sendChatMessage,
    goBack,
    setOriginalRxOpen,
    simulatePharmacistSendRevised,
    confirmOrder,
    cancelOrder,
    showToast,
  } = useDemoApp()

  const order = orders.find((o) => o.id === "order-092") ?? orders[0]
  const [input, setInput] = useState("")
  const [pinnedExpanded, setPinnedExpanded] = useState(true)
  const [cancelOpen, setCancelOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    })
  }, [chatMessages])

  const subtotal = calcOrderSubtotal(order)
  const total = calcOrderTotal(order)

  const handleSend = () => {
    if (!input.trim()) return
    sendChatMessage("buyer", input)
    setInput("")
  }

  return (
    <div className="flex-1 flex flex-col bg-surface overflow-hidden">
      {/* Top Chat Header */}
      <TopHeader
        title="Dược sĩ Lan Anh"
        subtitle={`Đang tư vấn đơn ${order.code}`}
        onBack={goBack}
        leftSlot={
          <div className="relative shrink-0">
            <img
              src="/assets/pharmacist-avatar.png"
              alt="Dược sĩ Lan Anh"
              className="w-9 h-9 rounded-full object-cover border border-outline-variant"
            />
            <span className="w-2.5 h-2.5 rounded-full bg-success border-2 border-white absolute bottom-0 right-0" />
          </div>
        }
        rightSlot={
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setOriginalRxOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary-container text-primary text-[11px] font-semibold cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Xem đơn gốc</span>
          </motion.button>
        }
      />

      {/* 9B: Sticky Pinned REVISED Order Card with layered shadow-md */}
      {mode === "9b" && (
        <motion.section
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          aria-label="Đơn mới đã được Dược sĩ duyệt"
          className="shrink-0 relative z-20 bg-surface px-4 py-2.5 border-b border-outline-variant shadow-md"
        >
          <article className="bg-surface-card rounded-2xl border-[1.5px] border-secondary shadow-[0_6px_16px_rgba(0,82,155,0.08)] p-3 flex flex-col gap-2">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <BadgeCheck className="w-4 h-4 text-secondary-deep shrink-0" />
                <h2 className="text-[12px] font-bold text-on-surface truncate">
                  Đơn mới đã được Dược sĩ duyệt
                </h2>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className="font-mono text-[11px] text-on-surface-muted tabular-nums">
                  {order.code}
                </span>
                <button
                  type="button"
                  onClick={() => setPinnedExpanded((prev) => !prev)}
                  aria-label="Thu gọn thẻ đơn hàng"
                  className="w-6 h-6 rounded-full hover:bg-surface flex items-center justify-center text-on-surface-muted cursor-pointer"
                >
                  {pinnedExpanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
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
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-on-surface">
                    <span className="font-semibold">{order.items.length} thuốc</span>
                    <span className="text-on-surface-muted">•</span>
                    <span>
                      <strong>Đã đổi:</strong> {order.replacedPair?.from ?? "Alpha Choay"} →
                    </span>
                    <StatusBadge
                      variant="SUBSTITUTED"
                      label={order.replacedPair?.to ?? "Serratiopeptidase 10mg"}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11.5px] text-on-surface-muted tabular-nums">
                    <span>
                      Tạm tính: {formatVnd(subtotal)} • Ship: {formatVnd(order.shippingFee)}
                    </span>
                    <span className="font-mono text-[13px] font-bold text-primary tabular-nums">
                      Tổng: {formatVnd(total)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-0.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setCancelOpen(true)}
                      className="w-[30%] shrink-0 h-10 rounded-xl btn-destructive-outline text-[12px] font-bold cursor-pointer"
                    >
                      Hủy đơn
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => confirmOrder(order.id)}
                      className="flex-1 h-10 rounded-xl bg-primary hover:bg-primary-mid text-white text-[12.5px] font-bold shadow-sm cursor-pointer"
                    >
                      Xác nhận &amp; Chốt đơn
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </article>
        </motion.section>
      )}

      {/* Independent Scrollable Chat Thread */}
      <main
        ref={scrollRef}
        className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3.5 pb-4 flex flex-col gap-3.5"
      >
        {/* 9A: Out-of-stock handoff card inside chat */}
        {mode === "9a" && (
          <article className="bg-surface-card rounded-2xl border border-outline-variant overflow-hidden shadow-card shrink-0">
            <header className="bg-error-container px-3.5 py-2 border-b border-error/20 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-on-error-container shrink-0" />
                <h2 className="text-[12px] font-bold text-on-error-container">
                  Đơn thuốc có 1 thuốc hết hàng
                </h2>
              </div>
              <span className="font-mono text-[11px] text-on-error-container tabular-nums">
                {order.code}
              </span>
            </header>

            <div className="p-3.5 flex flex-col gap-2">
              {order.items.map((item) => {
                const isOut = item.stockStatus === "OUT_OF_STOCK"
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 pb-1.5 border-b border-outline-variant/60 last:border-b-0 last:pb-0"
                  >
                    <div>
                      <p
                        className={`text-[13px] font-semibold ${
                          isOut ? "text-on-surface-muted" : "text-on-surface"
                        }`}
                      >
                        {item.name}
                      </p>
                      <p className="text-[11px] text-on-surface-muted tabular-nums">
                        {item.quantityLabel}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge variant={item.stockStatus} />
                      <span
                        className={`font-mono text-[12px] font-semibold tabular-nums ${
                          isOut ? "text-on-surface-muted line-through" : "text-on-surface"
                        }`}
                      >
                        {formatVnd(item.price)}
                      </span>
                    </div>
                  </div>
                )
              })}

              <div className="mt-1 px-3 py-2 rounded-xl bg-surface flex items-center justify-between text-[11.5px]">
                <span className="text-on-surface-muted">
                  Ước lượng phần còn hàng (+20.000đ ship):
                </span>
                <span className="font-mono font-bold text-on-surface tabular-nums">
                  {formatVnd(total)}
                </span>
              </div>
            </div>
          </article>
        )}

        {/* Messages with fade-up */}
        {chatMessages.map((msg) => {
          const isBuyer = msg.sender === "buyer"
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
              className={`flex items-end gap-2 ${isBuyer ? "justify-end" : ""}`}
            >
              {!isBuyer && (
                <img
                  src="/assets/pharmacist-avatar.png"
                  alt="Dược sĩ Lan Anh"
                  className="w-7 h-7 rounded-full object-cover border border-outline-variant shrink-0"
                />
              )}
              <div
                className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl shadow-sm ${
                  isBuyer
                    ? "bg-primary text-white rounded-br-sm"
                    : "bg-white border border-outline-variant text-on-surface rounded-bl-sm"
                }`}
              >
                <p className="text-[13px] leading-relaxed">{msg.text}</p>
                <span
                  className={`block mt-1 text-[10.5px] tabular-nums ${
                    isBuyer ? "text-white/80 text-right" : "text-on-surface-muted"
                  }`}
                >
                  {msg.time}
                </span>
              </div>
            </motion.div>
          )
        })}

        {/* Convenient Demo Trigger from 9A -> 9B */}
        {mode === "9a" && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={simulatePharmacistSendRevised}
            className="self-center mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-secondary-container border border-secondary/40 text-on-secondary-container text-[11.5px] font-bold shadow-sm cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Giả lập Dược sĩ gửi đơn mới (→ 9B)</span>
          </motion.button>
        )}
      </main>

      {/* Bottom Message Input Bar */}
      <footer className="shrink-0 bg-surface-card/95 backdrop-blur-md border-t border-outline-variant shadow-[0_-4px_16px_rgba(0,82,155,0.06)] px-3 py-2.5 z-30">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSend()
          }}
          className="flex items-center gap-2"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => showToast("Đã đính kèm ảnh mẫu (Demo)")}
            aria-label="Đính kèm ảnh hoặc đơn thuốc"
            className="w-9 h-9 rounded-full hover:bg-surface flex items-center justify-center text-primary shrink-0 cursor-pointer"
          >
            <ImagePlus className="w-5 h-5" />
          </motion.button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhắn tin cho Dược sĩ..."
            className="flex-1 h-10 rounded-full border border-outline-variant bg-surface px-4 text-[13.5px] text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <motion.button
            type="submit"
            whileTap={{ scale: 0.92 }}
            aria-label="Gửi tin nhắn"
            className="w-10 h-10 rounded-full bg-primary hover:bg-primary-mid text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </motion.button>
        </form>
      </footer>

      <ConfirmModal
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

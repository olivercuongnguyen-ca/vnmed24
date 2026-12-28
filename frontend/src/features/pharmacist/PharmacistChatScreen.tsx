import { useEffect, useRef, useState } from "react"
import {
  AlertTriangle,
  FileEdit,
  FileText,
  ImagePlus,
  Send,
} from "lucide-react"
import { motion } from "framer-motion"
import { StatusBadge } from "../../components/StatusBadge"
import { TopHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import { calcOrderTotal, formatVnd } from "../../mocks/demoData"

export function PharmacistChatScreen() {
  const {
    orders,
    chatMessages,
    sendChatMessage,
    goBack,
    navigate,
    setOriginalRxOpen,
    showToast,
  } = useDemoApp()

  const order = orders.find((o) => o.id === "order-092") ?? orders[0]
  const [input, setInput] = useState("")
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    })
  }, [chatMessages])

  const total = calcOrderTotal(order)

  const handleSend = () => {
    if (!input.trim()) return
    sendChatMessage("pharmacist", input)
    setInput("")
  }

  return (
    <div className="flex-1 flex flex-col bg-surface overflow-hidden">
      <TopHeader
        title={order.customerName}
        subtitle={order.code}
        subtitleMono
        onBack={goBack}
        rightSlot={
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => navigate("pharmacist-revise-12", order.id)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-secondary text-slate-950 text-[11px] font-bold shadow-sm cursor-pointer"
          >
            <FileEdit className="w-3.5 h-3.5" />
            <span>Điều chỉnh đơn</span>
          </motion.button>
        }
      />

      <main
        ref={scrollRef}
        className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3.5 pb-4 flex flex-col gap-3.5"
      >
        {/* OUT_OF_STOCK_HANDOFF Card */}
        <article className="bg-surface-card rounded-2xl border border-outline-variant overflow-hidden shadow-card shrink-0">
          <header className="bg-error-container px-3.5 py-2 border-b border-error/20 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-on-error-container" />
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

            <footer className="mt-1 p-2.5 rounded-xl bg-surface flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="text-on-surface-muted">
                  Ước lượng phần còn hàng (+20.000đ ship):
                </span>
                <span className="font-mono font-bold text-on-surface tabular-nums">
                  {formatVnd(total)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOriginalRxOpen(true)}
                className="self-end inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Xem ảnh/PDF đơn gốc</span>
              </button>
            </footer>
          </div>
        </article>

        {/* Messages */}
        {chatMessages.map((msg) => {
          const isStaff = msg.sender === "pharmacist"
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
              className={`flex items-end gap-2 ${isStaff ? "justify-end" : ""}`}
            >
              {!isStaff && (
                <div className="w-7 h-7 rounded-full bg-primary-container text-primary flex items-center justify-center text-[11px] font-bold shrink-0">
                  M
                </div>
              )}
              <div
                className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl shadow-sm ${
                  isStaff
                    ? "bg-primary text-white rounded-br-sm"
                    : "bg-white border border-outline-variant text-on-surface rounded-bl-sm"
                }`}
              >
                <p className="text-[13px] leading-relaxed">{msg.text}</p>
                <span
                  className={`block mt-1 text-[10.5px] tabular-nums ${
                    isStaff ? "text-white/80 text-right" : "text-on-surface-muted"
                  }`}
                >
                  {msg.time}
                </span>
              </div>
            </motion.div>
          )
        })}
      </main>

      {/* Pinned Input Bar */}
      <footer className="shrink-0 bg-surface-card border-t border-outline-variant shadow-[0_-4px_16px_rgba(0,82,155,0.06)] px-3 py-2.5 z-30">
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
            onClick={() => showToast("Đã đính kèm ảnh tư vấn (Demo)")}
            aria-label="Đính kèm ảnh"
            className="w-9 h-9 rounded-full hover:bg-surface flex items-center justify-center text-primary shrink-0 cursor-pointer"
          >
            <ImagePlus className="w-5 h-5" />
          </motion.button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập tin nhắn tư vấn khách..."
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
    </div>
  )
}

import { useEffect, useRef, useState } from "react"
import {
  AlertTriangle,
  FileEdit,
  FileText,
  Send,
} from "lucide-react"
import { motion } from "framer-motion"
import { AppIcon } from "../../components/AppIcon"
import { StatusBadge } from "../../components/StatusBadge"
import { SubHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import { calcOrderTotal, formatVnd } from "../../mocks/demoData"

export function PharmacistChatScreen() {
  const {
    orders,
    activeOrderId,
    chatMessages,
    sendChatMessage,
    goBack,
    navigate,
    setOriginalRxOpen,
    showToast,
  } = useDemoApp()

  const order =
    orders.find((o) => o.id === activeOrderId) ??
    orders.find((o) => o.id === "order-092") ??
    orders[0]
  const [input, setInput] = useState("")
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    })
  }, [chatMessages])

  const total = calcOrderTotal(order)
  const flaggedItems = order.items.filter(
    (i) => i.stockStatus === "OUT_OF_STOCK" || i.stockStatus === "LOW_STOCK"
  )

  const handleSend = () => {
    if (!input.trim()) return
    sendChatMessage("pharmacist", input)
    setInput("")
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F8FB] overflow-hidden">
      <SubHeader
        title={order.customerName}
        subtitle={order.code}
        subtitleMono
        onBack={goBack}
        rightSlot={
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate("pharmacist-revise-12", order.id)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#00A896] hover:bg-[#00897B] text-white text-[11.5px] font-bold shadow-xs cursor-pointer transition-colors"
          >
            <FileEdit className="w-3.5 h-3.5" />
            <span>Điều chỉnh đơn</span>
          </motion.button>
        }
      />

      {/* Slim Out-of-Stock Alert Strip */}
      {flaggedItems.length > 0 && (
        <div className="shrink-0 bg-[#FEF2F2] border-b border-[#FECACA] py-2">
          <div className="app-container-narrow px-4 flex items-center gap-2 text-[12px] text-[#DC2626] font-medium">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              Cảnh báo hết hàng: <strong>{flaggedItems.map((i) => i.name).join(", ")}</strong>
            </span>
          </div>
        </div>
      )}

      <main
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-4"
      >
        <div className="app-container-narrow px-4 pt-3.5 flex flex-col gap-3.5">
        {/* OUT_OF_STOCK_HANDOFF Card */}
        <article className="bg-white rounded-[18px] border border-[#FECACA] overflow-hidden shadow-card shrink-0">
          <header className="bg-[#FEF2F2]/80 px-3.5 py-2 border-b border-[#FECACA] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-[#DC2626]" />
              <h2 className="text-[12px] font-bold text-[#DC2626]">
                Tóm tắt đơn hết hàng
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[#DC2626] tabular-nums">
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
                      className={`font-mono text-[12px] font-semibold tabular-nums ${
                        isOut ? "text-slate-400 line-through" : "text-[#00529B]"
                      }`}
                    >
                      {formatVnd(item.price)}
                    </span>
                  </div>
                </div>
              )
            })}

            <footer className="mt-1 p-2.5 rounded-xl bg-[#F4F8FB] flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="text-[#5B697E]">
                  Ước lượng phần còn hàng (+20.000đ ship):
                </span>
                <span className="font-mono font-bold text-[#00529B] tabular-nums">
                  {formatVnd(total)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOriginalRxOpen(true)}
                className="self-end inline-flex items-center gap-1 text-[11px] font-semibold text-[#00529B] hover:underline cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#00A896]" />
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
                <div className="w-7 h-7 rounded-full bg-[#EFF6FF] text-[#00529B] flex items-center justify-center text-[11px] font-bold shrink-0">
                  M
                </div>
              )}
              <div
                className={`max-w-[82%] px-3.5 py-2.5 shadow-xs ${
                  isStaff
                    ? "bg-[#00A896] text-white rounded-2xl rounded-tr-sm"
                    : "bg-white border border-[#E2E8F0] text-[#1E293B] rounded-2xl rounded-tl-sm"
                }`}
              >
                <p className="text-[13px] leading-relaxed">{msg.text}</p>
                <span
                  className={`block mt-1 text-[10.5px] tabular-nums ${
                    isStaff ? "text-white/80 text-right" : "text-slate-400"
                  }`}
                >
                  {msg.time}
                </span>
              </div>
            </motion.div>
          )
        })}
        </div>
      </main>

      {/* Pinned Bottom Input Bar */}
      <footer className="shrink-0 bg-white border-t border-slate-100 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] z-30">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSend()
          }}
          className="app-container-narrow px-3 flex items-center gap-2"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => showToast("Đã đính kèm ảnh tư vấn (Demo)")}
            aria-label="Đính kèm ảnh"
            className="w-9 h-9 rounded-full bg-[#F0FDFA] hover:bg-[#00A896]/15 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <AppIcon name="camera" size={20} />
          </motion.button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập tin nhắn tư vấn khách..."
            className="flex-1 h-10 rounded-full border border-[#E2E8F0] bg-[#F4F8FB] px-4 text-[13.5px] text-[#1E293B] placeholder:text-slate-400 focus:border-[#00A896] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A896]/15"
          />
          <motion.button
            type="submit"
            whileTap={{ scale: 0.92 }}
            aria-label="Gửi tin nhắn"
            className="w-10 h-10 rounded-full bg-[#00A896] hover:bg-[#00897B] text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors shadow-xs"
          >
            <Send className="w-4 h-4" />
          </motion.button>
        </form>
      </footer>
    </div>
  )
}

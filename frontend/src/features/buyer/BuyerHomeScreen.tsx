import { useState } from "react"
import { ChevronRight, Sparkles } from "lucide-react"
import { motion } from "framer-motion"
import { AppBottomSheet } from "../../components/AppBottomSheet"
import { AppIcon } from "../../components/AppIcon"
import { StatusBadge, orderStatusToBadge } from "../../components/StatusBadge"
import { TealArchBackdrop } from "../../components/TealArchBackdrop"
import { useDemoApp } from "../../context/DemoAppContext"
import {
  HEALTH_NEWS,
  RAG_QUICK_PROMPTS,
  calcOrderTotal,
  formatVnd,
} from "../../mocks/demoData"
import type { NewsItem } from "../../types/pharmacy"
import { HeroCarousel } from "./HeroCarousel"

export function BuyerHomeScreen() {
  const {
    orders,
    navigate,
    askAiRag,
    showToast,
    openCancelledOrders,
    setBuyerOrderFilter,
  } = useDemoApp()
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null)

  const order089 = orders.find((o) => o.id === "order-089")
  const order084 = orders.find((o) => o.id === "order-084")
  const recentOrders = [order089, order084].filter(Boolean)

  const cancelledOrders = orders.filter(
    (o) => o.customerName === "Nguyễn Văn Minh" && o.status === "CANCELLED"
  )
  const hasCancelledOrders = cancelledOrders.length > 0
  const shippingOrder =
    orders.find(
      (o) => o.customerName === "Nguyễn Văn Minh" && o.status === "DELIVERING"
    ) ?? null

  return (
    <div className="relative flex-1 min-h-0 overflow-y-auto no-scrollbar pb-[calc(6.5rem+env(safe-area-inset-bottom))] bg-[#F8FAFC]">
      <div className="relative min-h-full">
        {/* Shared independent MyVinmec-style teal arch background */}
        <TealArchBackdrop />

        <div className="relative z-10">
          {/* Greeting Row */}
          <header className="app-container px-4 md:px-6 pt-4 pb-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h1 className="text-[20px] md:text-[22px] leading-tight font-bold text-white truncate">
                Xin chào, Minh
              </h1>
              <p className="text-[12px] md:text-[13px] text-white/85 mt-0.5 truncate">
                Chăm sóc sức khỏe gia đình cùng VNMED24
              </p>
            </div>

            <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 shadow-sm">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
              </span>
              <span className="text-[10.5px] leading-none font-semibold text-[#00529B] whitespace-nowrap">
                Dược sĩ trực tuyến
              </span>
            </span>
          </header>

          {/* Hero Carousel */}
          <div className="app-container px-4 md:px-6">
            <div className="md:max-w-[680px] md:mx-auto">
              <HeroCarousel />
            </div>
          </div>

          <main className="app-container px-4 md:px-6 pt-3.5 flex flex-col gap-5 md:gap-6">
            {/* Option 1: Prescription Action & Live Delivery Progress Card (non-duplicated with BottomNav) */}
            <section
              aria-label="Gửi đơn và theo dõi nhanh"
              className="bg-white rounded-[20px] border border-slate-100 p-3.5 shadow-[0_8px_24px_rgba(15,23,42,0.08)] flex flex-col gap-3"
            >
              {/* Top Tier: 2 primary action buttons using custom Navbar-style AppIcon */}
              <div className="grid grid-cols-2 gap-2.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    showToast("Chọn ảnh hoặc tải PDF đơn thuốc của bạn")
                    navigate("buyer-camera")
                  }}
                  className="min-w-0 bg-[#EFF6FF]/85 hover:bg-[#EFF6FF] border border-[#BFDBFE]/60 rounded-2xl px-2.5 py-2.5 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
                >
                  <span className="w-9 h-9 rounded-xl bg-white shadow-xs flex items-center justify-center shrink-0">
                    <AppIcon name="upload-pdf" size={22} />
                  </span>
                  <span className="min-w-0 flex flex-col">
                    <span className="text-[12.5px] leading-tight font-bold text-[#00529B] whitespace-nowrap">
                      Tải đơn PDF
                    </span>
                    <span className="text-[10.5px] leading-tight text-[#5B697E] mt-0.5 whitespace-nowrap">
                      Ảnh / tệp có sẵn
                    </span>
                  </span>
                </motion.button>

                <motion.button
                  type="button"
                  disabled={!hasCancelledOrders}
                  whileTap={hasCancelledOrders ? { scale: 0.97 } : undefined}
                  onClick={() => {
                    if (!hasCancelledOrders) return
                    openCancelledOrders()
                  }}
                  className={`min-w-0 rounded-2xl px-2.5 py-2.5 flex items-center gap-2.5 text-left transition-colors ${
                    hasCancelledOrders
                      ? "bg-[#F0FDFA]/90 hover:bg-[#F0FDFA] border border-[#99F6E4]/70 cursor-pointer"
                      : "bg-slate-50 border border-slate-200/80 opacity-65 cursor-not-allowed"
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      hasCancelledOrders ? "bg-white shadow-xs" : "bg-white/80"
                    }`}
                  >
                    <AppIcon
                      name="order-clipboard"
                      size={22}
                      variant={hasCancelledOrders ? "default" : "muted"}
                    />
                  </span>
                  <span className="min-w-0 flex flex-col">
                    <span
                      className={`text-[12.5px] leading-tight font-bold whitespace-nowrap ${
                        hasCancelledOrders ? "text-[#00897B]" : "text-slate-400"
                      }`}
                    >
                      Đặt lại đơn
                    </span>
                    <span
                      className={`text-[10.5px] leading-tight mt-0.5 truncate tabular-nums ${
                        hasCancelledOrders ? "text-[#5B697E]" : "text-slate-400"
                      }`}
                    >
                      {hasCancelledOrders
                        ? `${cancelledOrders.length} đơn đã hủy`
                        : "Chưa có đơn hủy"}
                    </span>
                  </span>
                </motion.button>
              </div>

              {/* Bottom Tier: Live Order Progress Strip (only when an order is DELIVERING) */}
              {shippingOrder && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => navigate("buyer-tracking-4d", shippingOrder.id)}
                  className="w-full rounded-xl bg-[#F4F8FB] hover:bg-[#EFF6FF]/70 border border-slate-200/70 px-3 py-2.5 flex flex-col gap-2 text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <span className="relative flex h-2 w-2 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
                      </span>
                      <span className="text-[11.5px] font-medium text-[#1E293B] truncate">
                        <span className="font-mono font-semibold text-[#00529B] tabular-nums">
                          {shippingOrder.code}
                        </span>{" "}
                        đang giao
                        {shippingOrder.etaMinutes && (
                          <span className="text-[#00897B] font-semibold tabular-nums">
                            {" "}
                            • {shippingOrder.etaMinutes}
                          </span>
                        )}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#00529B] shrink-0" />
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#00A896] to-[#0077B6] transition-all duration-300"
                      style={{ width: "75%" }}
                    />
                  </div>
                </motion.button>
              )}
            </section>

            {/* Recent Orders List */}
            <section className="flex flex-col gap-3" aria-label="Đơn hàng gần đây">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16.5px] font-semibold text-[#1E293B]">Đơn hàng gần đây</h2>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setBuyerOrderFilter("all")
                    navigate("buyer-orders")
                  }}
                  className="text-[12px] font-semibold text-[#00529B] hover:text-[#00A896] cursor-pointer transition-colors"
                >
                  Xem tất cả
                </motion.button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {recentOrders.map((order) => {
                  if (!order) return null
                  const badge = orderStatusToBadge(order.status)
                  const isDelivering =
                    order.status === "DELIVERING" ||
                    order.status === "PICKING" ||
                    order.status === "DELIVERED" ||
                    order.status === "PENDING_APPROVAL"
                  const total = calcOrderTotal(order)

                  return (
                    <motion.button
                      key={order.id}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        if (isDelivering) {
                          navigate("buyer-tracking-4d", order.id)
                        } else if (order.status === "OUT_OF_STOCK_BLOCKED") {
                          navigate("buyer-quote-4b", order.id)
                        } else {
                          navigate("buyer-quote-4a", order.id)
                        }
                      }}
                      className={`w-full text-left bg-white rounded-[20px] border border-slate-200/80 border-l-[3px] ${
                        order.id === "order-089" ? "border-l-[#D97706]" : "border-l-[#00A896]"
                      } p-4 shadow-[0_4px_16px_rgba(0,168,150,0.06)] hover:border-[#00A896]/50 transition-colors flex flex-col gap-2 cursor-pointer`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[12px] font-semibold text-[#00529B] tabular-nums">
                          {order.code}
                        </span>
                        <StatusBadge variant={badge.variant} label={badge.label} />
                      </div>

                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <p className="text-[14px] text-[#1E293B] font-medium truncate min-w-0 flex-1">
                          {order.summaryLabel}
                        </p>
                        <span className="text-[14.5px] font-bold font-mono text-[#00529B] tabular-nums shrink-0">
                          {formatVnd(total)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                        <p className="text-[11.5px] text-[#5B697E] tabular-nums truncate">
                          {order.id === "order-089"
                            ? `${order.createdAt} • Chạm để xác nhận báo giá`
                            : `Shipper ${order.shipperName ?? "Phạm Hùng"} • Dự kiến ${
                                order.etaMinutes ?? "15 phút"
                              }`}
                        </p>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>
                    </motion.button>
                  )
                })}
              </div>
            </section>

            {/* Quick AI Question Suggestions */}
            <section className="flex flex-col gap-2.5" aria-label="Gợi ý hỏi nhanh">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16.5px] font-semibold text-[#1E293B]">Gợi ý hỏi nhanh</h2>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => navigate("buyer-ai-rag")}
                  className="text-[12px] font-semibold text-[#00A896] hover:text-[#00897B] cursor-pointer transition-colors"
                >
                  Mở Dược thư
                </motion.button>
              </div>

              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5 pr-1">
                {RAG_QUICK_PROMPTS.map((prompt) => (
                  <motion.button
                    key={prompt}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      askAiRag(prompt)
                      navigate("buyer-ai-rag")
                    }}
                    className="shrink-0 max-w-[270px] bg-white border border-[#00A896]/25 hover:border-[#00A896] rounded-full px-3.5 py-2 text-[12px] font-medium text-[#00529B] shadow-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#00A896] shrink-0" />
                    <span className="truncate">{prompt}</span>
                  </motion.button>
                ))}
              </div>
            </section>

            {/* Medical News Carousel: Tin tức y tế */}
            <section className="flex flex-col gap-3" aria-label="Tin tức y tế">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16.5px] font-semibold text-[#1E293B]">Tin tức y tế</h2>
                <button
                  type="button"
                  onClick={() => setSelectedNews(HEALTH_NEWS[0])}
                  className="text-[12px] font-semibold text-[#00529B] hover:text-[#00A896] cursor-pointer transition-colors"
                >
                  Xem tất cả
                </button>
              </div>

              <div className="flex gap-3 overflow-x-auto pb-1.5 pr-2 snap-x snap-mandatory no-scrollbar md:grid md:grid-cols-2 md:overflow-visible md:pr-0">
                {HEALTH_NEWS.map((news) => (
                  <motion.button
                    key={news.id}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedNews(news)}
                    className="w-[252px] shrink-0 snap-start md:w-auto text-left bg-white rounded-[20px] border border-slate-200/80 shadow-[0_4px_16px_rgba(0,168,150,0.06)] overflow-hidden hover:border-[#00A896]/40 transition-colors flex flex-col cursor-pointer"
                  >
                    <img
                      src={news.image}
                      alt={news.title}
                      className="w-full h-28 md:h-36 object-cover"
                    />
                    <div className="p-3.5 flex flex-col gap-2 flex-1 justify-between">
                      <div className="flex flex-col gap-1.5 items-start">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#F0FDFA] text-[#00897B] text-[11px] font-semibold">
                          {news.tag}
                        </span>
                        <h3 className="text-[13.5px] leading-snug font-bold text-[#1E293B] line-clamp-2">
                          {news.title}
                        </h3>
                      </div>
                      <p className="text-[11.5px] text-[#5B697E] tabular-nums">
                        {news.source} • {news.timeAgo}
                      </p>
                    </div>
                  </motion.button>
                ))}
              </div>
            </section>
          </main>
        </div>
      </div>

      {/* Bottom Sheet: Đọc tin tức y tế */}
      <AppBottomSheet
        open={Boolean(selectedNews)}
        onClose={() => setSelectedNews(null)}
        title={selectedNews?.tag ?? "Tin tức y tế"}
        subtitle={
          selectedNews ? `${selectedNews.source} • ${selectedNews.timeAgo}` : undefined
        }
        heightClass="max-h-[82dvh]"
        footer={
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setSelectedNews(null)}
            className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13.5px] font-bold cursor-pointer transition-colors"
          >
            Đóng bài viết
          </motion.button>
        }
      >
        {selectedNews && (
          <div className="flex flex-col gap-3">
            <img
              src={selectedNews.image}
              alt={selectedNews.title}
              className="w-full h-44 object-cover rounded-2xl border border-slate-100"
            />
            <h3 className="text-[16px] font-bold text-[#1E293B] leading-snug">
              {selectedNews.title}
            </h3>
            <p className="text-[13.5px] text-[#1E293B] leading-relaxed">
              {selectedNews.summary}
            </p>
          </div>
        )}
      </AppBottomSheet>
    </div>
  )
}

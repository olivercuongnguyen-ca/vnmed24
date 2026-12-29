import { useState } from "react"
import { X } from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"
import { useDemoApp } from "../../context/DemoAppContext"
import { HEALTH_NEWS, calcOrderSubtotal, formatVnd } from "../../mocks/demoData"
import { StatusBadge, orderStatusToBadge } from "../../components/StatusBadge"
import type { NewsItem } from "../../types/pharmacy"
import { HeroCarousel } from "./HeroCarousel"

export function BuyerHomeScreen() {
  const { orders, navigate } = useDemoApp()
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null)

  const apiOrders = orders.filter((o) => o.isApiOrder)
  const order089 = orders.find((o) => o.id === "order-089")
  const order084 = orders.find((o) => o.id === "order-084")
  const recentOrders = [...apiOrders.slice(0, 3), order089, order084].filter(Boolean)

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar pb-28 bg-surface">
      {/* Curved MyVinmec-style Brand Teal Backdrop behind Hero Carousel */}
      <div className="bg-gradient-to-b from-[#00A896] to-[#00897B] rounded-b-[28px] px-4 pt-3.5 pb-16 shadow-[0_6px_20px_rgba(0,168,150,0.18)]">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-[20px] leading-tight font-bold text-white truncate">
              Xin chào, Minh
            </h1>
            <p className="text-[12px] text-white/85 mt-0.5 truncate">
              Chăm sóc sức khỏe gia đình cùng VNMED24
            </p>
          </div>

          <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 shadow-sm">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
            </span>
            <span className="text-[10.5px] leading-none font-semibold text-[#00529B] whitespace-nowrap">
              Dược sĩ trực tuyến
            </span>
          </span>
        </div>
      </div>

      {/* Floating Hero Carousel Overlapping Teal Curve */}
      <div className="relative z-10 -mt-12 px-4">
        <HeroCarousel />
      </div>

      <main className="px-4 pt-5 flex flex-col gap-5">

        {/* Recent Orders List */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-semibold text-on-surface">Đơn hàng gần đây</h2>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate("buyer-orders")}
              className="text-[12px] font-semibold text-primary cursor-pointer"
            >
              Xem tất cả
            </motion.button>
          </div>

          <div className="flex flex-col gap-3">
            {recentOrders.map((order) => {
              if (!order) return null
              const badge = orderStatusToBadge(order.status)
              const isDelivering =
                order.status === "DELIVERING" ||
                order.status === "PICKING" ||
                order.status === "DELIVERED" ||
                order.status === "PENDING_APPROVAL"
              const subtotal = calcOrderSubtotal(order)

              return (
                <motion.button
                  key={order.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    if (isDelivering) {
                      navigate("buyer-tracking-4d", order.id)
                    } else if (order.status === "OUT_OF_STOCK_BLOCKED") {
                      navigate("buyer-quote-4b", order.id)
                    } else {
                      navigate("buyer-quote-4a", order.id)
                    }
                  }}
                  className={`w-full text-left bg-surface-card rounded-[20px] border border-outline-variant border-l-4 ${
                    order.status === "PENDING_CONFIRM" ? "border-l-warning" : "border-l-[#00A896]"
                  } p-4 shadow-[0_4px_20px_rgba(0,168,150,0.08)] hover:border-[#00A896]/50 transition-colors flex flex-col gap-2 cursor-pointer`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] font-medium text-primary tabular-nums">
                      {order.code}
                    </span>
                    <StatusBadge variant={badge.variant} label={badge.label} />
                  </div>

                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <p className="text-[14px] text-on-surface font-medium truncate min-w-0 flex-1">
                      {order.summaryLabel}
                    </p>
                    <span className="text-[14px] font-bold font-mono text-on-surface tabular-nums shrink-0">
                      {formatVnd(subtotal)}
                    </span>
                  </div>

                  <p className="text-[12px] text-on-surface-muted tabular-nums">
                    {order.status === "PENDING_CONFIRM"
                      ? `${order.createdAt} • Chạm để xác nhận báo giá`
                      : order.isApiOrder
                      ? `${order.createdAt} • Đơn API thực`
                      : `Shipper ${order.shipperName ?? "Phạm Hùng"} • Dự kiến ${
                          order.etaMinutes ?? "15 phút"
                        }`}
                  </p>
                </motion.button>
              )
            })}
          </div>
        </section>

        {/* Medical News Carousel: Tin tức y tế hôm nay */}
        <section className="flex flex-col gap-3" aria-label="Tin tức y tế hôm nay">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-semibold text-on-surface">Tin tức y tế hôm nay</h2>
            <button
              type="button"
              onClick={() => setSelectedNews(HEALTH_NEWS[0])}
              className="text-[12px] font-semibold text-primary cursor-pointer"
            >
              Xem tất cả
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
            {HEALTH_NEWS.map((news) => (
              <motion.button
                key={news.id}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setSelectedNews(news)}
                className="w-[258px] shrink-0 text-left bg-surface-card rounded-2xl border border-outline-variant shadow-card overflow-hidden hover:border-primary/40 transition-colors flex flex-col cursor-pointer"
              >
                <img
                  src={news.image}
                  alt={news.title}
                  className="w-full h-28 object-cover"
                />
                <div className="p-3 flex flex-col gap-1.5 flex-1 justify-between">
                  <div className="flex flex-col gap-1.5 items-start">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-semibold">
                      {news.tag}
                    </span>
                    <h3 className="text-[14px] leading-snug font-bold text-on-surface line-clamp-2">
                      {news.title}
                    </h3>
                  </div>
                  <p className="text-[11.5px] text-on-surface-muted tabular-nums">
                    {news.source} • {news.timeAgo}
                  </p>
                </div>
              </motion.button>
            ))}
          </div>
        </section>
      </main>

      {/* Lightweight Article Reader Modal */}
      <AnimatePresence>
        {selectedNews && (
          <div className="absolute inset-0 z-50 flex items-center justify-center px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedNews(null)}
              className="absolute inset-0 backdrop-blur-sm bg-slate-900/30"
            />
            <motion.article
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 12 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="relative z-10 w-full max-w-[350px] bg-white rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(15,23,42,0.22)]"
            >
              <div className="relative">
                <img
                  src={selectedNews.image}
                  alt={selectedNews.title}
                  className="w-full h-40 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setSelectedNews(null)}
                  aria-label="Đóng bài viết"
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-on-surface flex items-center justify-center shadow cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 flex flex-col gap-2">
                <span className="self-start px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-semibold">
                  {selectedNews.tag}
                </span>
                <h3 className="text-[16px] font-bold text-on-surface leading-snug">
                  {selectedNews.title}
                </h3>
                <p className="text-[11.5px] text-on-surface-muted">
                  {selectedNews.source} • {selectedNews.timeAgo}
                </p>
                <p className="text-[13px] text-on-surface leading-relaxed mt-1">
                  {selectedNews.summary}
                </p>
              </div>
            </motion.article>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

import { useState } from "react"
import { Bell, Check, X } from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"
import { useDemoApp } from "../../context/DemoAppContext"
import { HEALTH_NEWS, calcOrderSubtotal, formatVnd } from "../../mocks/demoData"
import { StatusBadge, orderStatusToBadge } from "../../components/StatusBadge"
import type { NewsItem } from "../../types/pharmacy"

export function BuyerHomeScreen() {
  const { orders, navigate, showToast } = useDemoApp()
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null)

  const order089 = orders.find((o) => o.id === "order-089")
  const order084 = orders.find((o) => o.id === "order-084")
  const recentOrders = [order089, order084].filter(Boolean)

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar pb-24">
      {/* Top App Header (Exact Stitch 2.HomePage layout) */}
      <header className="px-4 pt-4 pb-3 flex items-center justify-between">
        <img
          src="/assets/vnmed24-logo.png"
          alt="VNMED24"
          className="h-7 w-auto object-contain"
        />
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => showToast("Bạn không có thông báo mới")}
          aria-label="Thông báo"
          className="relative w-10 h-10 rounded-full bg-surface-card border border-outline-variant shadow-card flex items-center justify-center text-primary cursor-pointer"
        >
          <Bell className="w-5 h-5" strokeWidth={2} />
          <span className="w-2 h-2 rounded-full bg-secondary border border-white absolute top-2 right-2.5" />
        </motion.button>
      </header>

      <main className="px-4 flex flex-col gap-5">
        {/* Airy Hero Welcome Banner (Compact & Welcoming — No upload button) */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-primary-container to-secondary-container border border-primary/15 shadow-card-lg flex items-stretch justify-between min-h-[158px]"
        >
          <div className="flex-1 p-4 flex flex-col justify-center gap-2.5 z-10">
            <div className="flex flex-col gap-1">
              <h1 className="text-[23px] leading-tight font-bold text-primary">
                Xin chào, Minh
              </h1>
              <p className="text-[12px] leading-snug text-on-surface-muted">
                AI đọc đơn chuẩn xác • Dược sĩ duyệt &amp; giao tận nơi
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/90 border border-primary/15 text-primary text-[11px] font-semibold">
                <Check className="w-3 h-3" strokeWidth={3} /> An toàn
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/90 border border-primary/15 text-primary text-[11px] font-semibold">
                <Check className="w-3 h-3" strokeWidth={3} /> Dược thư QG
              </span>
            </div>
          </div>

          <div className="relative w-[134px] shrink-0 self-stretch flex items-end justify-end overflow-hidden">
            <img
              src="/assets/pharmacist-hero.png"
              alt="Dược sĩ tư vấn VNMED24"
              className="w-full h-full object-cover object-top rounded-tl-2xl"
            />
            <span className="absolute bottom-2.5 right-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-sm border border-outline-variant shadow-sm">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
              </span>
              <span className="text-[10px] leading-none font-semibold text-on-surface whitespace-nowrap">
                Dược sĩ trực tuyến
              </span>
            </span>
          </div>
        </motion.section>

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
                  className="w-full text-left bg-surface-card rounded-2xl border border-outline-variant p-4 shadow-card hover:border-primary/40 transition-colors flex flex-col gap-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] font-medium text-primary tabular-nums">
                      {order.code}
                    </span>
                    <StatusBadge variant={badge.variant} label={badge.label} />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[14px] text-on-surface font-medium truncate">
                      {order.summaryLabel}
                    </p>
                    <span className="text-[14px] font-bold font-mono text-on-surface tabular-nums shrink-0">
                      {formatVnd(subtotal)}
                    </span>
                  </div>

                  <p className="text-[12px] text-on-surface-muted tabular-nums">
                    {order.id === "order-089"
                      ? `${order.createdAt} • Chạm để xác nhận báo giá`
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

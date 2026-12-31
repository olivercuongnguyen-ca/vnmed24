import { useState } from "react"
import { ChevronRight, Sparkles } from "lucide-react"
import { AppBottomSheet } from "../../components/AppBottomSheet"
import { AppIcon } from "../../components/AppIcon"
import { OrderCard } from "../../components/OrderCard"
import { TealArchBackdrop } from "../../components/TealArchBackdrop"
import { useDemoApp } from "../../context/DemoAppContext"
import { HEALTH_NEWS, RAG_QUICK_PROMPTS } from "../../mocks/demoData"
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
  const recentOrders = [order089, order084].filter(
    (o): o is NonNullable<typeof o> => Boolean(o)
  )

  const cancelledOrders = orders.filter(
    (o) => o.customerName === "Nguyễn Văn Minh" && o.status === "CANCELLED"
  )
  const hasCancelledOrders = cancelledOrders.length > 0
  const shippingOrder =
    orders.find(
      (o) => o.customerName === "Nguyễn Văn Minh" && o.status === "DELIVERING"
    ) ?? null

  return (
    <div className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden no-scrollbar pb-[calc(var(--nav-h)+var(--sab)+32px)] bg-[#F4F8FB]">
      <div className="relative min-h-full">
        {/* Flat teal arch backdrop (distinct from Profile header) */}
        <TealArchBackdrop />

        <div className="relative z-10">
          {/* Greeting Row */}
          <header className="app-container px-4 md:px-6 pt-4 pb-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h1 className="text-[20px] md:text-[22px] leading-tight font-bold text-white truncate">
                Xin chào, Minh
              </h1>
              <p className="text-[12px] md:text-[13px] text-white/90 mt-0.5 truncate">
                Nhà thuốc số chuẩn GPP 24/7
              </p>
            </div>

            <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-[#00529B] border border-white/80">
              <span className="h-2 w-2 rounded-full bg-[#10B981] shrink-0" />
              <span className="text-[11px] leading-none font-semibold whitespace-nowrap">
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

          <main className="app-container px-4 md:px-6 pt-3.5 flex flex-col gap-5">
            {/* Prescription Action & Live Delivery Progress Card */}
            <section
              aria-label="Gửi đơn và theo dõi nhanh"
              className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-col gap-3"
            >
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    showToast("Chọn ảnh hoặc tải PDF đơn thuốc của bạn")
                    navigate("buyer-camera")
                  }}
                  className="min-w-0 bg-[#EFF6FF] hover:bg-[#E0ECFA] border border-[#00529B]/15 rounded-xl px-3 py-2.5 flex items-center gap-2.5 text-left cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
                >
                  <span className="w-9 h-9 rounded-xl bg-white border border-slate-200/70 flex items-center justify-center shrink-0">
                    <AppIcon name="upload-pdf" size={20} />
                  </span>
                  <span className="min-w-0 flex flex-col">
                    <span className="text-[12.5px] leading-tight font-semibold text-[#00529B] whitespace-nowrap">
                      Tải đơn PDF
                    </span>
                    <span className="text-[11px] leading-tight text-[#5B697E] mt-0.5 whitespace-nowrap">
                      Ảnh / tệp có sẵn
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!hasCancelledOrders}
                  onClick={() => {
                    if (!hasCancelledOrders) return
                    openCancelledOrders()
                  }}
                  className={`min-w-0 rounded-xl px-3 py-2.5 flex items-center gap-2.5 text-left transition-[transform,background-color] duration-150 ${
                    hasCancelledOrders
                      ? "bg-[#F0FDFA] hover:bg-[#E0F7F4] border border-[#00A896]/20 cursor-pointer active:scale-[0.98]"
                      : "bg-slate-50 border border-slate-200/80 opacity-65 cursor-not-allowed"
                  }`}
                >
                  <span className="w-9 h-9 rounded-xl bg-white border border-slate-200/70 flex items-center justify-center shrink-0">
                    <AppIcon
                      name="order-clipboard"
                      size={20}
                      variant={hasCancelledOrders ? "default" : "muted"}
                    />
                  </span>
                  <span className="min-w-0 flex flex-col">
                    <span
                      className={`text-[12.5px] leading-tight font-semibold whitespace-nowrap ${
                        hasCancelledOrders ? "text-[#00897B]" : "text-slate-400"
                      }`}
                    >
                      Đặt lại đơn
                    </span>
                    <span
                      className={`text-[11px] leading-tight mt-0.5 truncate tabular-nums ${
                        hasCancelledOrders ? "text-[#5B697E]" : "text-slate-400"
                      }`}
                    >
                      {hasCancelledOrders
                        ? `${cancelledOrders.length} đơn đã hủy`
                        : "Chưa có đơn hủy"}
                    </span>
                  </span>
                </button>
              </div>

              {shippingOrder && (
                <button
                  type="button"
                  onClick={() => navigate("buyer-tracking-4d", shippingOrder.id)}
                  className="w-full rounded-xl bg-[#F4F8FB] hover:bg-[#EFF6FF] border border-slate-200/80 px-3 py-2.5 flex flex-col gap-2 text-left cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
                >
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="h-2 w-2 rounded-full bg-[#10B981] shrink-0" />
                      <span className="text-[12px] font-medium text-[#1E293B] truncate">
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
                    <ChevronRight className="w-4 h-4 text-[#00529B] shrink-0" strokeWidth={1.75} />
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#00A896] transition-all duration-200"
                      style={{ width: "75%" }}
                    />
                  </div>
                </button>
              )}
            </section>

            {/* Recent Orders List */}
            <section className="flex flex-col gap-2.5" aria-label="Đơn hàng gần đây">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold text-[#1E293B]">Đơn hàng gần đây</h2>
                <button
                  type="button"
                  onClick={() => {
                    setBuyerOrderFilter("all")
                    navigate("buyer-orders")
                  }}
                  className="text-[12.5px] font-semibold text-[#00529B] hover:text-[#00A896] cursor-pointer active:scale-[0.98] transition-colors duration-150"
                >
                  Xem tất cả
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {recentOrders.map((order) => {
                  const isDelivering =
                    order.status === "DELIVERING" ||
                    order.status === "PICKING" ||
                    order.status === "DELIVERED" ||
                    order.status === "PENDING_APPROVAL"

                  return (
                    <OrderCard
                      key={order.id}
                      order={order}
                      variant="compact"
                      footerHint={
                        order.id === "order-089"
                          ? `${order.createdAt} • Chạm để xác nhận báo giá`
                          : `Shipper ${order.shipperName ?? "Phạm Hùng"} • Dự kiến ${
                              order.etaMinutes ?? "15 phút"
                            }`
                      }
                      onOpen={() => {
                        if (isDelivering) {
                          navigate("buyer-tracking-4d", order.id)
                        } else if (order.status === "OUT_OF_STOCK_BLOCKED") {
                          navigate("buyer-quote-4b", order.id)
                        } else {
                          navigate("buyer-quote-4a", order.id)
                        }
                      }}
                    />
                  )
                })}
              </div>
            </section>

            {/* Quick AI Question Suggestions */}
            <section className="flex flex-col gap-2.5" aria-label="Gợi ý hỏi nhanh">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold text-[#1E293B]">Gợi ý hỏi nhanh</h2>
                <button
                  type="button"
                  onClick={() => navigate("buyer-ai-rag")}
                  className="text-[12.5px] font-semibold text-[#00897B] hover:text-[#00529B] cursor-pointer active:scale-[0.98] transition-colors duration-150"
                >
                  Mở Dược thư
                </button>
              </div>

              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5 pr-1">
                {RAG_QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => {
                      askAiRag(prompt)
                      navigate("buyer-ai-rag")
                    }}
                    className="shrink-0 max-w-[270px] bg-white border border-slate-200/80 hover:border-[#00A896] rounded-full px-3.5 py-2 text-[12px] font-medium text-[#1E293B] inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.98] transition-[transform,border-color] duration-150"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#00A896] shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{prompt}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* Medical News Carousel */}
            <section className="flex flex-col gap-2.5" aria-label="Tin tức y tế">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold text-[#1E293B]">Tin tức y tế</h2>
                <button
                  type="button"
                  onClick={() => setSelectedNews(HEALTH_NEWS[0])}
                  className="text-[12.5px] font-semibold text-[#00529B] hover:text-[#00A896] cursor-pointer active:scale-[0.98] transition-colors duration-150"
                >
                  Xem tất cả
                </button>
              </div>

              <div className="flex gap-3 overflow-x-auto pb-1.5 pr-2 snap-x snap-mandatory no-scrollbar md:grid md:grid-cols-2 md:overflow-visible md:pr-0">
                {HEALTH_NEWS.map((news) => (
                  <button
                    key={news.id}
                    type="button"
                    onClick={() => setSelectedNews(news)}
                    className="w-[252px] shrink-0 snap-start md:w-auto text-left bg-white rounded-2xl border border-slate-200/80 overflow-hidden hover:border-slate-300 flex flex-col cursor-pointer active:scale-[0.98] transition-[transform,border-color] duration-150"
                  >
                    <img
                      src={news.image}
                      alt={news.title}
                      className="w-full h-28 md:h-36 object-cover"
                    />
                    <div className="p-3.5 flex flex-col gap-2 flex-1 justify-between">
                      <div className="flex flex-col gap-1.5 items-start">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F0FDFA] text-[#00897B] border border-[#00A896]/20 text-[11px] leading-4 font-semibold">
                          {news.tag}
                        </span>
                        <h3 className="text-[13.5px] leading-snug font-semibold text-[#1E293B] line-clamp-2">
                          {news.title}
                        </h3>
                      </div>
                      <p className="text-[11.5px] text-[#5B697E] tabular-nums">
                        {news.source} • {news.timeAgo}
                      </p>
                    </div>
                  </button>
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
          <button
            type="button"
            onClick={() => setSelectedNews(null)}
            className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            Đóng bài viết
          </button>
        }
      >
        {selectedNews && (
          <div className="flex flex-col gap-3">
            <img
              src={selectedNews.image}
              alt={selectedNews.title}
              className="w-full h-44 object-cover rounded-2xl border border-slate-200/80"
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

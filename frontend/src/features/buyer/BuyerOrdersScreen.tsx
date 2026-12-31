import { useEffect, useRef, useState } from "react"
import {
  ChevronLeft,
  ChevronRight,
  ClipboardPlus,
  RotateCcw,
} from "lucide-react"
import { OrderCard } from "../../components/OrderCard"
import { SubHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import type { BuyerOrderFilter, OrderStatus } from "../../types/pharmacy"

const ORDERS_PAGE_SIZE = 10

function isFinishedOrder(status: OrderStatus): boolean {
  return status === "DELIVERED" || status === "CANCELLED" || status === "REJECTED"
}

function buildPaginationRange(current: number, total: number): (number | "...")[] {
  if (total <= 5) return Array.from({ length: total }, (_, idx) => idx + 1)
  const pages: (number | "...")[] = [1]
  if (current > 3) pages.push("...")
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let p = start; p <= end; p++) pages.push(p)
  if (current < total - 2) pages.push("...")
  pages.push(total)
  return pages
}

export function BuyerOrdersScreen() {
  const {
    orders,
    navigate,
    revisedOrderSent,
    buyerOrderFilter: filter,
    setBuyerOrderFilter: setFilter,
    reorderCancelledOrder,
  } = useDemoApp()
  const tabRefs = useRef<Map<BuyerOrderFilter, HTMLButtonElement | null>>(new Map())
  const pillBarRef = useRef<HTMLDivElement | null>(null)
  const listScrollRef = useRef<HTMLElement | null>(null)
  const hasMountedFilterRef = useRef(false)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    setCurrentPage(1)
  }, [filter])

  useEffect(() => {
    const container = pillBarRef.current
    const activeEl = tabRefs.current.get(filter)
    if (!container || !activeEl) return

    const targetLeft =
      activeEl.offsetLeft - (container.clientWidth - activeEl.offsetWidth) / 2
    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth)
    const clampedLeft = Math.max(0, Math.min(targetLeft, maxScroll))

    container.scrollTo({
      left: clampedLeft,
      behavior: hasMountedFilterRef.current ? "smooth" : "auto",
    })
    hasMountedFilterRef.current = true
  }, [filter])

  const buyerOrders = orders.filter((o) => o.customerName === "Nguyễn Văn Minh")
  const buyerConfirmCount = buyerOrders.filter(
    (o) =>
      o.status === "PENDING_CONFIRM" ||
      o.status === "REVISED_PENDING" ||
      o.status === "OUT_OF_STOCK_BLOCKED"
  ).length
  const pharmacistApprovalCount = buyerOrders.filter(
    (o) => o.status === "PENDING_APPROVAL"
  ).length
  const deliveringCount = buyerOrders.filter(
    (o) => o.status === "PICKING" || o.status === "DELIVERING"
  ).length
  const deliveredCount = buyerOrders.filter((o) => o.status === "DELIVERED").length
  const cancelledCount = buyerOrders.filter((o) => o.status === "CANCELLED").length

  const filtered = buyerOrders.filter((o) => {
    if (filter === "buyer_confirm") {
      return (
        o.status === "PENDING_CONFIRM" ||
        o.status === "OUT_OF_STOCK_BLOCKED" ||
        o.status === "REVISED_PENDING"
      )
    }
    if (filter === "pharmacist_approval") {
      return o.status === "PENDING_APPROVAL"
    }
    if (filter === "delivering") {
      return o.status === "PICKING" || o.status === "DELIVERING"
    }
    if (filter === "delivered") {
      return o.status === "DELIVERED"
    }
    if (filter === "cancelled") {
      return o.status === "CANCELLED"
    }
    return true
  })

  const sorted = [...filtered].sort(
    (a, b) => Number(isFinishedOrder(a.status)) - Number(isFinishedOrder(b.status))
  )
  const totalItems = sorted.length
  const totalPages = Math.max(1, Math.ceil(totalItems / ORDERS_PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const startIndex = (safePage - 1) * ORDERS_PAGE_SIZE
  const paginatedOrders = sorted.slice(startIndex, startIndex + ORDERS_PAGE_SIZE)
  const pageRange = buildPaginationRange(safePage, totalPages)

  const goToPage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage))
    setCurrentPage(clamped)
    listScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })
  }

  const tabs: { id: BuyerOrderFilter; label: string; count?: number }[] = [
    { id: "all", label: "Tất cả" },
    {
      id: "buyer_confirm",
      label: "Chờ bạn duyệt",
      count: buyerConfirmCount > 0 ? buyerConfirmCount : undefined,
    },
    {
      id: "pharmacist_approval",
      label: "Chờ dược sĩ",
      count: pharmacistApprovalCount > 0 ? pharmacistApprovalCount : undefined,
    },
    {
      id: "delivering",
      label: "Đang giao",
      count: deliveringCount > 0 ? deliveringCount : undefined,
    },
    {
      id: "delivered",
      label: "Đã giao",
      count: deliveredCount > 0 ? deliveredCount : undefined,
    },
    {
      id: "cancelled",
      label: "Đã hủy",
      count: cancelledCount > 0 ? cancelledCount : undefined,
    },
  ]

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F8FB] overflow-hidden">
      <SubHeader title="Đơn hàng của tôi" subtitle="Theo dõi báo giá & giao nhận" />

      {/* Segmented Pill Bar */}
      <div className="shrink-0 w-full">
        <div
          ref={pillBarRef}
          className="app-container px-4 md:px-6 pt-3 pb-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar"
        >
          {tabs.map((tab) => {
            const active = filter === tab.id
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current.set(tab.id, el)
                }}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer inline-flex items-center gap-1.5 active:scale-[0.98] transition-[transform,background-color,border-color,color] duration-150 ${
                  active
                    ? "bg-[#00A896] text-white border border-[#00A896]"
                    : "bg-white border border-slate-200/80 text-[#5B697E] hover:border-[#00A896]/40"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === "number" && (
                  <span
                    className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10.5px] leading-none font-semibold tabular-nums inline-flex items-center justify-center ${
                      active ? "bg-white/25 text-white" : "bg-slate-100 text-[#5B697E]"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <main
        ref={listScrollRef}
        className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-[calc(var(--nav-h)+var(--sab)+32px)]"
      >
        <div className="app-container px-4 md:px-6 py-1.5 flex flex-col gap-3">
          {filtered.length === 0 ? (
            <div className="shrink-0 h-auto min-h-fit mt-6 md:max-w-md md:mx-auto w-full bg-white rounded-2xl border border-slate-200/80 px-6 py-10 flex flex-col items-center text-center gap-3.5">
              <div className="w-14 h-14 rounded-full bg-[#F0FDFA] flex items-center justify-center">
                <ClipboardPlus className="w-7 h-7 text-[#00A896]" strokeWidth={1.75} />
              </div>
              {filter === "cancelled" ? (
                <>
                  <div className="flex flex-col gap-1">
                    <h2 className="text-[15px] font-bold text-[#1E293B]">
                      Chưa có đơn đã hủy nào
                    </h2>
                    <p className="text-[12.5px] leading-relaxed text-[#5B697E]">
                      Các đơn thuốc bạn hủy trước khi giao sẽ hiển thị tại đây để bạn có thể đặt lại nhanh.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFilter("all")}
                    className="mt-1 h-11 px-5 rounded-xl bg-white border border-slate-200/80 hover:bg-[#F0FDFA] text-[#00897B] text-[13px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
                  >
                    Xem tất cả đơn
                  </button>
                </>
              ) : filter === "buyer_confirm" ? (
                <>
                  <div className="flex flex-col gap-1">
                    <h2 className="text-[15px] font-bold text-[#1E293B]">
                      Không có đơn nào đang chờ bạn duyệt mua
                    </h2>
                    <p className="text-[12.5px] leading-relaxed text-[#5B697E]">
                      Đơn thuốc sau khi AI đọc xong hoặc được Dược sĩ điều chỉnh sẽ hiển thị tại đây để bạn xác nhận.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFilter("all")}
                    className="mt-1 h-11 px-5 rounded-xl bg-white border border-slate-200/80 hover:bg-[#F0FDFA] text-[#00897B] text-[13px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
                  >
                    Xem tất cả đơn
                  </button>
                </>
              ) : filter === "pharmacist_approval" ? (
                <>
                  <div className="flex flex-col gap-1">
                    <h2 className="text-[15px] font-bold text-[#1E293B]">
                      Không có đơn nào đang chờ Dược sĩ duyệt
                    </h2>
                    <p className="text-[12.5px] leading-relaxed text-[#5B697E]">
                      Sau khi bạn bấm xác nhận đặt mua, đơn sẽ chuyển sang đây để Dược sĩ kiểm duyệt trước khi giao Shipper.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFilter("all")}
                    className="mt-1 h-11 px-5 rounded-xl bg-white border border-slate-200/80 hover:bg-[#F0FDFA] text-[#00897B] text-[13px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
                  >
                    Xem tất cả đơn
                  </button>
                </>
              ) : (
                <>
                  <div className="flex flex-col gap-1">
                    <h2 className="text-[15px] font-bold text-[#1E293B]">
                      Chưa có đơn hàng nào
                    </h2>
                    <p className="text-[12.5px] leading-relaxed text-[#5B697E]">
                      Chụp ảnh đơn thuốc để AI đọc nhanh và nhận báo giá từ Dược sĩ VNMED24.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("buyer-camera")}
                    className="mt-1 h-11 px-5 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
                  >
                    Chụp đơn thuốc ngay
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3 shrink-0">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 shrink-0">
                {paginatedOrders.map((order) => {
                  const isCancelled = order.status === "CANCELLED"
                  const isFinished = isFinishedOrder(order.status)

                  const handleOpenOrder = () => {
                    if (isCancelled) {
                      reorderCancelledOrder(order.id)
                    } else if (order.status === "OUT_OF_STOCK_BLOCKED") {
                      navigate("buyer-quote-4b", order.id)
                    } else if (order.status === "REVISED_PENDING") {
                      navigate(revisedOrderSent ? "buyer-chat-9b" : "buyer-chat-9a", order.id)
                    } else if (order.status === "PENDING_CONFIRM") {
                      navigate("buyer-quote-4a", order.id)
                    } else {
                      navigate("buyer-tracking-4d", order.id)
                    }
                  }

                  return (
                    <OrderCard
                      key={order.id}
                      order={order}
                      variant="detailed"
                      isFinished={isFinished}
                      dataOrderCode={order.code}
                      dataOrderFinished={isFinished ? "true" : "false"}
                      onOpen={handleOpenOrder}
                      actionSlot={
                        isCancelled ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              reorderCancelledOrder(order.id)
                            }}
                            className="w-full h-10 rounded-xl bg-white border border-slate-200/80 text-slate-700 hover:border-[#00A896] hover:text-[#00897B] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-[transform,background-color,border-color,color] duration-150"
                          >
                            <RotateCcw className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                            <span>Đặt lại đơn</span>
                          </button>
                        ) : undefined
                      }
                    />
                  )
                })}
              </div>

              {/* Pagination bar (10 orders per page) */}
              <div
                data-testid="orders-pagination"
                className="bg-white rounded-2xl border border-slate-200/80 px-4 py-3 flex flex-col gap-2.5"
              >
                <p className="text-[12px] text-[#5B697E] text-center tabular-nums">
                  Hiển thị <strong>{startIndex + 1}–{startIndex + paginatedOrders.length}</strong> /{" "}
                  <strong>{totalItems}</strong> đơn hàng • Trang{" "}
                  <strong>{safePage}/{totalPages}</strong>
                </p>

                {totalPages > 1 && (
                  <nav
                    aria-label="Phân trang đơn hàng"
                    className="flex items-center justify-center gap-1.5 flex-wrap"
                  >
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => goToPage(safePage - 1)}
                      aria-label="Trang trước"
                      className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center transition-[transform,background-color,border-color] duration-150 ${
                        safePage <= 1
                          ? "bg-slate-50 border-slate-200/80 text-slate-300 cursor-not-allowed"
                          : "bg-[#F4F8FB] border-slate-200/80 text-[#1E293B] hover:border-[#00A896]/50 cursor-pointer active:scale-[0.98]"
                      }`}
                    >
                      <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
                    </button>

                    {pageRange.map((entry, idx) =>
                      entry === "..." ? (
                        <span
                          key={`ellipsis-${idx}`}
                          className="px-1 text-[12px] text-slate-400 select-none"
                        >
                          …
                        </span>
                      ) : (
                        <button
                          key={entry}
                          type="button"
                          onClick={() => goToPage(entry)}
                          aria-label={`Trang ${entry}`}
                          aria-current={safePage === entry ? "page" : undefined}
                          className={`min-w-[36px] h-9 px-2.5 rounded-xl text-[12.5px] tabular-nums cursor-pointer active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ${
                            safePage === entry
                              ? "bg-[#00A896] text-white font-semibold border border-[#00A896]"
                              : "bg-[#F4F8FB] border border-slate-200/80 text-[#1E293B] font-medium hover:border-[#00A896]/50"
                          }`}
                        >
                          {entry}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => goToPage(safePage + 1)}
                      aria-label="Trang sau"
                      className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center transition-[transform,background-color,border-color] duration-150 ${
                        safePage >= totalPages
                          ? "bg-slate-50 border-slate-200/80 text-slate-300 cursor-not-allowed"
                          : "bg-[#F4F8FB] border-slate-200/80 text-[#1E293B] hover:border-[#00A896]/50 cursor-pointer active:scale-[0.98]"
                      }`}
                    >
                      <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </nav>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

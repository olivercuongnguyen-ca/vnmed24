import { useEffect, useRef } from "react"
import {
  AlertCircle,
  ChevronRight,
  ClipboardPlus,
  Pill,
  RotateCcw,
  Sparkles,
  Stethoscope,
} from "lucide-react"
import { motion } from "framer-motion"
import { useDemoApp } from "../../context/DemoAppContext"
import { calcOrderTotal, formatVnd } from "../../mocks/demoData"
import type { BuyerOrderFilter } from "../../types/pharmacy"
import {
  StatusBadge,
  orderStatusCardInteractive,
  orderStatusLeftBorder,
  orderStatusToBadge,
} from "../../components/StatusBadge"
import { SubHeader } from "../../components/TopHeader"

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
  const hasMountedFilterRef = useRef(false)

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
    { id: "delivering", label: "Đang giao" },
    { id: "delivered", label: "Đã giao" },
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
              <motion.button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current.set(tab.id, el)
                }}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setFilter(tab.id)}
                className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? "bg-[#00A896] text-white shadow-sm"
                    : "bg-white border border-[#E2E8F0] text-[#5B697E] hover:border-[#00A896]/40"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === "number" && (
                  <span
                    className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10.5px] leading-none font-bold tabular-nums inline-flex items-center justify-center ${
                      active ? "bg-white/25 text-white" : "bg-slate-100 text-[#5B697E]"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </motion.button>
            )
          })}
        </div>
      </div>

      <main className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-[calc(var(--sab)+96px)]">
        <div className="app-container px-4 md:px-6 py-1.5 flex flex-col gap-3">
          {filtered.length === 0 ? (
            <div className="shrink-0 h-auto min-h-fit mt-6 md:max-w-md md:mx-auto w-full bg-white rounded-[20px] border border-[#E2E8F0] shadow-card px-6 py-10 flex flex-col items-center text-center gap-3.5">
              <div className="w-16 h-16 rounded-full bg-[#F0FDFA] flex items-center justify-center">
                <ClipboardPlus className="w-8 h-8 text-[#00A896]" strokeWidth={1.6} />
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
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setFilter("all")}
                    className="mt-1 h-11 px-5 rounded-xl bg-white border border-[#00A896]/40 hover:bg-[#F0FDFA] text-[#00897B] text-[13px] font-bold transition-colors cursor-pointer"
                  >
                    Xem tất cả đơn
                  </motion.button>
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
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setFilter("all")}
                    className="mt-1 h-11 px-5 rounded-xl bg-white border border-[#00A896]/40 hover:bg-[#F0FDFA] text-[#00897B] text-[13px] font-bold transition-colors cursor-pointer"
                  >
                    Xem tất cả đơn
                  </motion.button>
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
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setFilter("all")}
                    className="mt-1 h-11 px-5 rounded-xl bg-white border border-[#00A896]/40 hover:bg-[#F0FDFA] text-[#00897B] text-[13px] font-bold transition-colors cursor-pointer"
                  >
                    Xem tất cả đơn
                  </motion.button>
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
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigate("buyer-camera")}
                    className="mt-1 h-11 px-5 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13px] font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    Chụp đơn thuốc ngay
                  </motion.button>
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 shrink-0">
              {filtered.map((order) => {
                const badge = orderStatusToBadge(order.status)
                const total = calcOrderTotal(order)
                const leftBorder = orderStatusLeftBorder(order.status)
                const interactiveTone = orderStatusCardInteractive(order.status)
                const isCancelled = order.status === "CANCELLED"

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

                const pendingHint =
                  order.status === "PENDING_CONFIRM"
                    ? {
                        className:
                          "bg-[#FFFBEB] border-[#FDE68A]/80 text-[#B45309]",
                        Icon: Sparkles,
                        text: "AI đã đọc đơn • Chờ bạn duyệt mua",
                        showArrow: true,
                      }
                    : order.status === "REVISED_PENDING"
                    ? {
                        className:
                          "bg-[#F0FDFA] border-[#99F6E4]/80 text-[#00897B]",
                        Icon: Stethoscope,
                        text: "Dược sĩ đã sửa • Chờ bạn chốt đơn",
                        showArrow: true,
                      }
                    : order.status === "OUT_OF_STOCK_BLOCKED"
                    ? {
                        className:
                          "bg-[#FEF2F2] border-[#FECACA]/80 text-[#DC2626]",
                        Icon: AlertCircle,
                        text: "Hết thuốc • Chờ bạn đổi hoặc bỏ",
                        showArrow: true,
                      }
                    : order.status === "PENDING_APPROVAL"
                    ? {
                        className:
                          "bg-[#EEF2FF] border-[#C7D2FE]/80 text-[#4338CA]",
                        Icon: Stethoscope,
                        text: "Đã đặt mua • Chờ Dược sĩ duyệt giao",
                        showArrow: false,
                      }
                    : null

                const cardBody = (
                  <>
                    {/* Row 1: Order code + Pastel StatusBadge */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[12px] font-medium text-slate-400 tabular-nums">
                        {order.code}
                      </span>
                      <StatusBadge variant={badge.variant} label={badge.label} />
                    </div>

                    {/* Row 2: 40x40 Thumbnail + Summary + Item count */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-[12px] bg-[#F0FDFA] flex items-center justify-center shrink-0">
                        <Pill className="w-5 h-5 text-[#00A896]" strokeWidth={1.8} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-semibold text-[#1E293B] truncate">
                          {order.summaryLabel}
                        </p>
                        <p className="text-[12px] text-[#5B697E] tabular-nums mt-0.5">
                          {order.items.length} loại thuốc
                        </p>
                      </div>
                    </div>

                    {/* Explicit clarity strip distinguishing buyer vs pharmacist pending step */}
                    {pendingHint && (
                      <div
                        className={`rounded-xl border px-2.5 py-1.5 flex items-center justify-between gap-1.5 text-[11.5px] font-medium leading-snug ${pendingHint.className}`}
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <pendingHint.Icon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{pendingHint.text}</span>
                        </span>
                        {pendingHint.showArrow && (
                          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </div>
                    )}

                    {/* Row 3: Footer (Updated time + Bold Medical Blue Total) */}
                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                      <span className="text-[11.5px] text-[#5B697E] tabular-nums truncate">
                        {order.createdAt}
                      </span>
                      <span className="font-mono text-[15px] font-bold text-[#00529B] tabular-nums shrink-0">
                        {formatVnd(total)}
                      </span>
                    </div>

                    {/* Row 4: Explicit reorder CTA for cancelled orders */}
                    {isCancelled && (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={(e) => {
                          e.stopPropagation()
                          reorderCancelledOrder(order.id)
                        }}
                        className="w-full h-9 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        <span>Đặt lại đơn</span>
                      </motion.button>
                    )}
                  </>
                )

                const cardClassName = `shrink-0 h-auto min-h-fit w-full text-left bg-white rounded-[20px] border border-[#E2E8F0] border-l-[3px] ${leftBorder} ${interactiveTone} p-4 shadow-card select-none touch-manipulation transition-all duration-150 flex flex-col gap-3 cursor-pointer`

                if (isCancelled) {
                  return (
                    <motion.div
                      key={order.id}
                      role="button"
                      tabIndex={0}
                      whileTap={{ scale: 0.985 }}
                      onClick={handleOpenOrder}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault()
                          handleOpenOrder()
                        }
                      }}
                      className={cardClassName}
                    >
                      {cardBody}
                    </motion.div>
                  )
                }

                return (
                  <motion.button
                    key={order.id}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={handleOpenOrder}
                    className={cardClassName}
                  >
                    {cardBody}
                  </motion.button>
                )
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

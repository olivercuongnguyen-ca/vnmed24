import { useState } from "react"
import { Check, Phone, Sparkles } from "lucide-react"
import { motion } from "framer-motion"
import { ConfirmModal } from "../../components/ConfirmModal"
import { StatusBadge, orderStatusToBadge } from "../../components/StatusBadge"
import { TopHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import { calcOrderSubtotal, calcOrderTotal, formatVnd } from "../../mocks/demoData"

export function OrderTrackingScreen() {
  const { orders, activeOrderId, goBack, navigate, cancelOrder, showToast } = useDemoApp()
  const [cancelOpen, setCancelOpen] = useState(false)

  const order =
    orders.find((o) => o.id === activeOrderId) ??
    orders.find((o) => o.id === "order-084") ??
    orders[0]

  const badge = orderStatusToBadge(order.status)
  const subtotal = calcOrderSubtotal(order)
  const total = calcOrderTotal(order)

  const currentStep =
    order.status === "DELIVERED"
      ? 4
      : order.status === "DELIVERING"
      ? 3
      : order.status === "PICKING"
      ? 2
      : 1

  const canCancel =
    order.status === "PENDING_CONFIRM" ||
    order.status === "PENDING_APPROVAL" ||
    order.status === "REVISED_PENDING"

  const steps = [
    {
      num: 1,
      title: "Đã xác nhận",
      desc: "10:20 • Đơn đã được gửi tới Dược sĩ duyệt",
    },
    {
      num: 2,
      title: "Đang lấy hàng",
      desc: "10:28 • Đóng gói tại kho nhà thuốc VNMED24",
    },
    {
      num: 3,
      title: "Đang giao hàng",
      desc: `10:35 • Shipper ${order.shipperName ?? "Phạm Hùng"} đang giao (gần đến nơi)`,
    },
    {
      num: 4,
      title: "Đã giao thành công",
      desc:
        currentStep >= 4
          ? "Khách hàng đã nhận đầy đủ đơn thuốc"
          : "Chờ xác nhận nhận hàng",
    },
  ]

  return (
    <div className="flex-1 flex flex-col bg-surface overflow-hidden">
      <TopHeader
        title="Chi tiết đơn hàng"
        subtitle={order.code}
        subtitleMono
        onBack={goBack}
        rightSlot={<StatusBadge variant={badge.variant} label={badge.label} />}
      />

      <main className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3.5 pb-24 flex flex-col gap-3.5">
        {/* 4-Step Vertical Delivery Timeline */}
        <section className="bg-surface-card rounded-2xl border border-outline-variant p-4 shadow-card flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-outline-variant">
            <h2 className="text-[15px] font-bold text-primary">
              {currentStep === 4
                ? "Đơn hàng đã giao thành công"
                : currentStep === 3
                ? "Đang trên đường giao đến bạn"
                : currentStep === 2
                ? "Đang chuẩn bị tại kho nhà thuốc"
                : "Đang chờ Dược sĩ kiểm duyệt"}
            </h2>
            {currentStep < 4 && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container border border-secondary/30 text-[11px] font-semibold tabular-nums">
                Dự kiến ~{order.etaMinutes ?? "10–15 phút"}
              </span>
            )}
          </div>

          <ol className="flex flex-col">
            {steps.map((step, idx) => {
              const completed = step.num < currentStep || currentStep === 4
              const active = step.num === currentStep && currentStep < 4
              const isLast = idx === steps.length - 1
              return (
                <li
                  key={step.num}
                  className={`relative flex gap-3 ${isLast ? "" : "pb-4"}`}
                >
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-3 top-6 bottom-0 w-0.5 ${
                        step.num < currentStep ? "bg-success" : "bg-outline-variant"
                      }`}
                    />
                  )}
                  <span
                    className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                      completed
                        ? "bg-success text-white"
                        : active
                        ? "bg-primary-container ring-4 ring-primary-container"
                        : "bg-outline-variant/60"
                    }`}
                  >
                    {completed ? (
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    ) : active ? (
                      <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-slate-400" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-[14px] leading-snug ${
                        active
                          ? "font-bold text-primary"
                          : completed
                          ? "font-semibold text-on-surface"
                          : "font-medium text-on-surface-muted"
                      }`}
                    >
                      {step.title}
                    </p>
                    <p className="text-[12px] text-on-surface-muted tabular-nums mt-0.5">
                      {step.desc}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>

        {/* Shipper Info Strip */}
        <section className="bg-primary-container/50 rounded-2xl border border-outline-variant px-4 py-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center text-[12px] font-bold shrink-0">
              PH
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-on-surface truncate">
                {order.shipperName ?? "Phạm Hùng"}
              </p>
              <p className="text-[12px] text-on-surface-muted tabular-nums truncate">
                Nhân viên giao hàng VNMED24 • 098x xxx 233
              </p>
            </div>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => showToast("Đang gọi Shipper Phạm Hùng (Demo)")}
            aria-label="Gọi cho Shipper"
            className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container border border-secondary/40 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Phone className="w-4 h-4" />
          </motion.button>
        </section>

        {/* Order Items & Price Summary */}
        <section className="bg-surface-card rounded-2xl border border-outline-variant p-4 shadow-card flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold text-on-surface pb-2 border-b border-outline-variant">
            Chi tiết thuốc ({order.items.length})
          </h2>

          <div className="flex flex-col gap-2.5">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant/60 last:border-b-0 last:pb-0"
              >
                <div>
                  <p className="text-[14px] font-semibold text-on-surface">{item.name}</p>
                  <p className="text-[12px] text-on-surface-muted tabular-nums">
                    {item.quantityLabel}
                  </p>
                </div>
                <span className="font-mono text-[13px] font-semibold text-on-surface tabular-nums">
                  {formatVnd(item.price)}
                </span>
              </div>
            ))}
          </div>

          <div className="bg-surface rounded-xl p-3 flex flex-col gap-1.5 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="text-on-surface-muted">Tạm tính tiền thuốc</span>
              <span className="font-mono text-on-surface tabular-nums">
                {formatVnd(subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-on-surface-muted">Phí giao hàng cố định</span>
              <span className="font-mono text-on-surface tabular-nums">
                {formatVnd(order.shippingFee)}
              </span>
            </div>
            <div className="pt-1.5 border-t border-outline-variant flex items-center justify-between">
              <span className="text-[13px] font-semibold text-on-surface">Tổng thanh toán</span>
              <span className="font-mono text-[16px] font-bold text-primary tabular-nums">
                {formatVnd(total)}
              </span>
            </div>
          </div>
        </section>

        {/* Bottom Actions */}
        <section className="flex flex-col gap-2 pb-2">
          {!canCancel && (
            <p className="text-[11.5px] text-on-surface-muted italic text-center">
              Không thể hủy khi đơn đã chuyển sang {badge.label}.
            </p>
          )}
          <div className="flex items-center gap-2.5">
            <motion.button
              type="button"
              whileTap={canCancel ? { scale: 0.96 } : undefined}
              disabled={!canCancel}
              onClick={() => setCancelOpen(true)}
              className="w-[34%] shrink-0 h-11 rounded-xl btn-destructive-outline text-[13px] font-bold cursor-pointer"
            >
              Hủy đơn
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate("buyer-ai-rag")}
              className="flex-1 h-11 rounded-xl bg-white border-[1.5px] border-secondary text-on-secondary-container text-[13px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-secondary-container/40 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-secondary" />
              <span>Hỏi AI về đơn này</span>
            </motion.button>
          </div>
        </section>
      </main>

      <ConfirmModal
        open={cancelOpen}
        title="Hủy đơn hàng này?"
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

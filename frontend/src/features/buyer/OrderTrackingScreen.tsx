import { useState } from "react"
import { Check, Phone, Sparkles } from "lucide-react"
import { motion } from "framer-motion"
import { ConfirmBottomSheet } from "../../components/ConfirmModal"
import { StatusBadge, orderStatusToBadge } from "../../components/StatusBadge"
import { SubHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import { calcOrderSubtotal, calcOrderTotal, formatVnd } from "../../mocks/demoData"

const STEPPER_ITEMS = [
  { num: 1, label: "Đã đặt" },
  { num: 2, label: "Chờ duyệt" },
  { num: 3, label: "Chuẩn bị" },
  { num: 4, label: "Đang giao" },
  { num: 5, label: "Đã giao" },
]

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
      ? 5
      : order.status === "DELIVERING"
      ? 4
      : order.status === "PICKING"
      ? 3
      : order.status === "PENDING_CONFIRM"
      ? 1
      : 2

  const isCancelDisabled =
    order.status === "DELIVERING" ||
    order.status === "DELIVERED" ||
    order.status === "CANCELLED" ||
    order.status === "REJECTED"

  const stepHeadline =
    currentStep === 5
      ? "Đơn hàng đã giao thành công"
      : currentStep === 4
      ? "Đang trên đường giao đến bạn"
      : currentStep === 3
      ? "Đang chuẩn bị tại kho nội bộ"
      : currentStep === 2
      ? "Đang chờ Dược sĩ kiểm duyệt"
      : "Đã ghi nhận đơn thuốc của bạn"

  const progressPct = ((currentStep - 1) / (STEPPER_ITEMS.length - 1)) * 100

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F8FB] overflow-hidden">
      <SubHeader
        title="Chi tiết đơn hàng"
        subtitle={order.code}
        subtitleMono
        onBack={goBack}
        rightSlot={<StatusBadge variant={badge.variant} label={badge.label} />}
      />

      <main className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-[calc(var(--sab)+96px)]">
        <div className="app-container px-4 md:px-6 pt-3.5 md:pt-5 flex flex-col gap-3.5 md:grid md:grid-cols-2 md:items-start md:gap-4 shrink-0">
          {/* Horizontal 5-Step Soft Stepper */}
          <section className="shrink-0 h-auto min-h-fit md:col-span-2 bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-card flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <h2 className="text-[14.5px] font-bold text-[#00529B]">{stepHeadline}</h2>
              {currentStep < 5 && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F0FDFA] text-[#00A896] border border-[#00A896]/25 text-[11px] font-semibold tabular-nums">
                  Dự kiến ~{order.etaMinutes ?? "10–15 phút"}
                </span>
              )}
            </div>

            <div className="relative pt-1">
              {/* Connector track */}
              <div
                aria-hidden="true"
                className="absolute top-[15px] left-[10%] right-[10%] h-[2.5px] rounded-full bg-[#E2E8F0]"
              >
                <div
                  className="h-full rounded-full bg-[#00A896] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <ol className="relative z-10 grid grid-cols-5 gap-0.5">
                {STEPPER_ITEMS.map((step) => {
                  const completed = step.num < currentStep || currentStep === 5
                  const active = step.num === currentStep && currentStep < 5
                  return (
                    <li key={step.num} className="flex flex-col items-center gap-1.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${
                          completed
                            ? "bg-[#00A896] text-white"
                            : active
                            ? "bg-[#F0FDFA] ring-4 ring-[#00A896]/20 border border-[#00A896]"
                            : "bg-white border-2 border-[#E2E8F0]"
                        }`}
                      >
                        {completed ? (
                          <Check className="w-3.5 h-3.5" strokeWidth={3} />
                        ) : active ? (
                          <span className="w-2 h-2 rounded-full bg-[#00A896] animate-pulse" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                        )}
                      </span>
                      <span
                        className={`text-[10px] leading-tight text-center ${
                          active
                            ? "font-bold text-[#00A896]"
                            : completed
                            ? "font-semibold text-[#1E293B]"
                            : "font-medium text-slate-400"
                        }`}
                      >
                        {step.label}
                      </span>
                    </li>
                  )
                })}
              </ol>
            </div>
          </section>

          <div className="flex flex-col gap-3.5 min-w-0">
            {/* Shipper Info Strip */}
            <section className="shrink-0 h-auto min-h-fit bg-[#EFF6FF] rounded-[20px] border border-[#00529B]/10 px-4 py-3 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#00529B] text-white flex items-center justify-center text-[12px] font-bold shrink-0">
                  PH
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#1E293B] truncate">
                    {order.shipperName ?? "Phạm Hùng"}
                  </p>
                  <p className="text-[12px] text-[#5B697E] tabular-nums truncate">
                    Nhân viên giao hàng VNMED24 • 098x xxx 233
                  </p>
                </div>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => showToast("Đang gọi Shipper Phạm Hùng (Demo)")}
                aria-label="Gọi cho Shipper"
                className="w-10 h-10 rounded-full bg-white text-[#00A896] border border-[#00A896]/30 flex items-center justify-center shrink-0 cursor-pointer shadow-xs"
              >
                <Phone className="w-4 h-4" />
              </motion.button>
            </section>

            {/* Bottom Actions */}
            <section className="shrink-0 h-auto min-h-fit flex flex-col gap-2 pb-2">
              {isCancelDisabled && (
                <p className="text-[11.5px] text-[#5B697E] italic text-center">
                  Không thể hủy khi đơn đang ở trạng thái {badge.label}.
                </p>
              )}
              <div className="flex items-center gap-2.5">
                <motion.button
                  type="button"
                  whileTap={!isCancelDisabled ? { scale: 0.97 } : undefined}
                  disabled={isCancelDisabled}
                  onClick={() => setCancelOpen(true)}
                  className="w-[34%] shrink-0 h-11 rounded-xl btn-destructive-outline text-[13px] font-bold cursor-pointer"
                >
                  Hủy đơn
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate("buyer-ai-rag")}
                  className="flex-1 h-11 rounded-xl bg-[#F0FDFA] border border-[#00A896]/40 text-[#00A896] text-[13px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#00A896]/10 transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-[#00A896]" />
                  <span>Hỏi AI về đơn này</span>
                </motion.button>
              </div>
            </section>
          </div>

          {/* Order Items & Price Summary */}
          <section className="shrink-0 h-auto min-h-fit bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-card flex flex-col gap-3">
            <h2 className="text-[15px] font-semibold text-[#1E293B] pb-2 border-b border-slate-100">
              Chi tiết thuốc ({order.items.length})
            </h2>

            <div className="flex flex-col gap-3">
              {order.items.map((item) => {
                const isSubstituted =
                  item.stockStatus === "SUBSTITUTED" || Boolean(item.replacedFrom)
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-1.5 pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-[14px] font-semibold text-[#1E293B]">{item.name}</p>
                          {isSubstituted && (
                            <StatusBadge variant="SUBSTITUTED" label="Đã đổi thuốc" />
                          )}
                        </div>
                        <p className="text-[12px] text-[#5B697E] tabular-nums mt-0.5">
                          {item.quantityLabel}
                          {item.dosage ? ` • ${item.dosage}` : ""}
                        </p>
                        {item.replacedFrom && (
                          <p className="text-[11.5px] text-[#5B697E] mt-0.5">
                            Thay cho:{" "}
                            <span className="line-through text-slate-400">
                              {item.replacedFrom}
                            </span>
                          </p>
                        )}
                      </div>
                      <span className="font-mono text-[13.5px] font-semibold text-[#00529B] tabular-nums shrink-0">
                        {formatVnd(item.price)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>

            {order.revisionNote && (
              <div className="bg-[#F0FDFA] border border-[#00A896]/25 rounded-xl px-3 py-2.5 text-[12px] leading-relaxed text-[#005047]">
                <strong className="text-[#00A896]">Ghi chú Dược sĩ:</strong> {order.revisionNote}
              </div>
            )}

            <div className="bg-[#F4F8FB] rounded-xl p-3 flex flex-col gap-1.5 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-[#5B697E]">Tạm tính tiền thuốc</span>
                <span className="font-mono text-[#1E293B] tabular-nums">
                  {formatVnd(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5B697E]">Phí giao hàng cố định</span>
                <span className="font-mono text-[#1E293B] tabular-nums">
                  {formatVnd(order.shippingFee)}
                </span>
              </div>
              <div className="pt-1.5 border-t border-[#E2E8F0] flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[#1E293B]">Tổng thanh toán</span>
                <span className="font-mono text-[16px] font-bold text-[#00529B] tabular-nums">
                  {formatVnd(total)}
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>

      <ConfirmBottomSheet
        open={cancelOpen}
        title="Hủy đơn hàng này?"
        description={`Bạn chắc chắn muốn hủy đơn ${order.code}? Thao tác này không mất phí khi đơn chưa giao.`}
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

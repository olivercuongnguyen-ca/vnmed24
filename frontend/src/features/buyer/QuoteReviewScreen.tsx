import { useState } from "react"
import { AlertTriangle, Check, Info, MessageCircle } from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"
import { ConfirmBottomSheet, ConfirmModal } from "../../components/ConfirmModal"
import { DrugItemCard } from "../../components/DrugItemCard"
import { SubHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import { calcOrderSubtotal, calcOrderTotal, formatVnd } from "../../mocks/demoData"
import type { DrugItem } from "../../types/pharmacy"
import { BrandSwapSheet } from "./BrandSwapSheet"

export function QuoteReviewScreen({ mode }: { mode: "4a" | "4b" }) {
  const {
    orders,
    activeOrderId,
    goBack,
    navigate,
    removeDrugFromOrder,
    swapDrugBrand,
    confirmOrder,
    cancelOrder,
    revisedOrderSent,
  } = useDemoApp()

  const fallbackId = mode === "4b" ? "order-092" : "order-089"
  const order =
    orders.find((o) => o.id === activeOrderId) ??
    orders.find((o) => o.id === fallbackId) ??
    orders[0]

  const [swapDrug, setSwapDrug] = useState<DrugItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DrugItem | null>(null)
  const [cancelModalOpen, setCancelModalOpen] = useState(false)

  const hasOutOfStock = order.items.some((item) => item.stockStatus === "OUT_OF_STOCK")
  const subtotal = calcOrderSubtotal(order)
  const total = calcOrderTotal(order)

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F8FB] overflow-hidden">
      <SubHeader
        title="Báo giá đơn thuốc"
        subtitle={order.code}
        subtitleMono
        onBack={goBack}
      />

      {/* Horizontal Mini-Stepper */}
      <section className="shrink-0 bg-white border-b border-[#E2E8F0] px-3 sm:px-4 md:px-6 py-2.5">
        <div className="app-container">
        <ol className="grid grid-cols-4 gap-1 items-start text-center md:max-w-[640px] md:mx-auto">
          <li className="flex flex-col items-center gap-1">
            <span className="w-6 h-6 rounded-full bg-success text-white flex items-center justify-center">
              <Check className="w-3.5 h-3.5" strokeWidth={3} />
            </span>
            <span className="text-[10.5px] font-semibold text-on-success-container">AI đọc đơn</span>
          </li>
          <li className="flex flex-col items-center gap-1">
            <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-[11px] font-bold tabular-nums ring-4 ring-primary-container">
              2
            </span>
            <span className="text-[10.5px] font-semibold text-primary">Xác nhận giá</span>
          </li>
          <li className="flex flex-col items-center gap-1">
            <span className="w-6 h-6 rounded-full bg-outline-variant text-on-surface-muted flex items-center justify-center text-[11px] font-bold tabular-nums">
              3
            </span>
            <span className="text-[10.5px] text-on-surface-muted">Dược sĩ duyệt</span>
          </li>
          <li className="flex flex-col items-center gap-1">
            <span className="w-6 h-6 rounded-full bg-outline-variant text-on-surface-muted flex items-center justify-center text-[11px] font-bold tabular-nums">
              4
            </span>
            <span className="text-[10.5px] text-on-surface-muted">Giao hàng</span>
          </li>
        </ol>
        </div>
      </section>

      {/* Scrollable Drug List */}
      <main className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-[calc(224px+var(--sab))] md:pb-[calc(160px+var(--sab))]">
        <div className="app-container px-4 md:px-6 pt-3 md:pt-4 flex flex-col gap-2.5 md:gap-3.5">
        {hasOutOfStock && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            role="alert"
            className="shrink-0 bg-error-container border border-error/30 rounded-2xl p-3.5 flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 text-on-error-container mt-0.5 shrink-0" />
            <p className="text-[12px] leading-snug text-on-error-container">
              Có 1 thuốc hết hàng trong kho. Vui lòng chuyển qua Dược sĩ để được tư vấn đổi thuốc tương tự (hoặc bấm Xóa để bỏ thuốc này).
            </p>
          </motion.div>
        )}

        <div className="shrink-0 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#1E293B]">
            Đơn thuốc ({order.items.length})
          </h2>
          <span className="text-[11.5px] text-on-surface-muted tabular-nums whitespace-nowrap">
            Tạm tính: <strong className="font-mono text-[#00529B]">{formatVnd(subtotal)}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 md:gap-3 shrink-0">
          <AnimatePresence initial={false}>
            {order.items.map((item) => (
              <DrugItemCard
                key={item.id}
                item={item}
                canDelete={order.items.length > 1}
                onDelete={() => setDeleteTarget(item)}
                onOpenBrandSwap={item.brandOptions ? () => setSwapDrug(item) : undefined}
              />
            ))}
          </AnimatePresence>
        </div>

        {/* Policy hint */}
        <div className="shrink-0 bg-[#EFF6FF] border border-[#00529B]/15 rounded-2xl p-3 flex items-start gap-2">
          <Info className="w-4 h-4 text-[#00529B] mt-0.5 shrink-0" />
          <p className="text-[12px] leading-snug text-on-primary-container">
            Bạn có thể <strong>Hủy đơn</strong> miễn phí trước khi trạng thái chuyển sang{" "}
            <em>Đang giao</em>.
          </p>
        </div>
        </div>
      </main>

      {/* Fixed Bottom Action Dock above Bottom Nav */}
      <section className="fixed bottom-[calc(var(--nav-h)+var(--sab))] left-0 right-0 w-full z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-6px_20px_rgba(0,82,155,0.08)]">
        <div className="app-container px-4 md:px-6 pt-3 pb-4 md:pb-5 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-6">
        <div className="flex flex-col gap-1 md:min-w-[230px] md:shrink-0">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-on-surface-muted">Phí giao hàng cố định</span>
            <span className="font-mono text-on-surface tabular-nums whitespace-nowrap">
              {formatVnd(order.shippingFee)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[12.5px] font-semibold text-on-surface block">
                {hasOutOfStock ? "Ước lượng tạm tính" : "Tổng tạm tính"}
              </span>
              {hasOutOfStock && (
                <span className="text-[11px] text-on-surface-muted">
                  (chưa gồm thuốc hết hàng)
                </span>
              )}
            </div>
            <span className="font-mono text-[18px] sm:text-[20px] font-bold text-[#00529B] tabular-nums whitespace-nowrap shrink-0">
              {formatVnd(total)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 md:shrink-0">
          {/* Mandatory Destructive Outline (text only, no X icon) */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => setCancelModalOpen(true)}
            className="shrink-0 px-3 py-2.5 h-auto min-h-[44px] rounded-xl btn-destructive-outline text-[13px] font-bold whitespace-nowrap cursor-pointer"
          >
            Hủy đơn
          </motion.button>

          {hasOutOfStock ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() =>
                navigate(revisedOrderSent ? "buyer-chat-9b" : "buyer-chat-9a", order.id)
              }
              className="flex-1 min-w-0 px-3 py-2.5 h-auto min-h-[44px] rounded-xl bg-[linear-gradient(135deg,#00529B_0%,#0077B6_100%)] text-white text-[13px] font-bold whitespace-nowrap shadow-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Chat với Dược sĩ ngay</span>
            </motion.button>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => confirmOrder(order.id)}
              className="flex-1 min-w-0 px-3 py-2.5 h-auto min-h-[44px] rounded-xl bg-primary hover:bg-primary-mid text-white text-[13px] font-bold whitespace-nowrap shadow-sm cursor-pointer transition-colors"
            >
              Xác nhận đặt đơn
            </motion.button>
          )}
        </div>
        </div>
      </section>

      {/* 4E Equivalent Brand Bottom Sheet */}
      <BrandSwapSheet
        key={swapDrug?.id ?? "none"}
        open={Boolean(swapDrug)}
        drug={swapDrug}
        onClose={() => setSwapDrug(null)}
        onApply={(brand) => {
          if (swapDrug) swapDrugBrand(order.id, swapDrug.id, brand)
        }}
      />

      {/* Delete Drug Confirmation Bottom Sheet */}
      <ConfirmBottomSheet
        open={Boolean(deleteTarget)}
        title="Xóa thuốc khỏi đơn?"
        description={
          deleteTarget
            ? `Bạn có chắc muốn xóa "${deleteTarget.name}" (${deleteTarget.quantityLabel}) khỏi đơn ${order.code}? Tổng tiền đơn hàng sẽ được cập nhật lại.`
            : ""
        }
        cancelLabel="Giữ lại"
        confirmLabel="Xóa thuốc"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            removeDrugFromOrder(order.id, deleteTarget.id)
          }
          setDeleteTarget(null)
        }}
      />

      {/* Cancel Order Confirmation Modal */}
      <ConfirmModal
        open={cancelModalOpen}
        title="Hủy đơn hàng này?"
        description={`Đơn ${order.code} sẽ bị hủy miễn phí vì chưa chuyển sang trạng thái Đang giao.`}
        confirmLabel="Hủy đơn"
        cancelLabel="Giữ lại"
        onClose={() => setCancelModalOpen(false)}
        onConfirm={() => {
          setCancelModalOpen(false)
          cancelOrder(order.id)
        }}
      />
    </div>
  )
}

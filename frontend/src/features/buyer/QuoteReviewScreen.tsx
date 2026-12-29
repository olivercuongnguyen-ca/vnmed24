import { useState } from "react"
import { AlertTriangle, Check, Info, MessageCircle } from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"
import { ConfirmModal } from "../../components/ConfirmModal"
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
  const [cancelModalOpen, setCancelModalOpen] = useState(false)

  const hasOutOfStock = order.items.some((item) => item.stockStatus === "OUT_OF_STOCK")
  const subtotal = calcOrderSubtotal(order)
  const total = calcOrderTotal(order)

  return (
    <div className="flex-1 flex flex-col bg-surface overflow-hidden">
      <SubHeader
        title="Báo giá đơn thuốc"
        subtitle={order.code}
        subtitleMono
        onBack={goBack}
      />

      {/* Horizontal Mini-Stepper */}
      <section className="shrink-0 bg-surface-card border-b border-outline-variant px-4 py-3">
        <ol className="grid grid-cols-4 gap-1 items-start text-center">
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
      </section>

      {/* Scrollable Drug List */}
      <main className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3.5 pb-60 flex flex-col gap-3">
        {hasOutOfStock && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            role="alert"
            className="bg-error-container border border-error/30 rounded-2xl p-3.5 flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 text-on-error-container mt-0.5 shrink-0" />
            <p className="text-[12px] leading-snug text-on-error-container">
              Có 1 thuốc hết hàng trong kho. Vui lòng chuyển qua Dược sĩ để được tư vấn đổi thuốc tương tự (hoặc bấm Xóa để bỏ thuốc này).
            </p>
          </motion.div>
        )}

        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-on-surface">
            Đơn thuốc ({order.items.length})
          </h2>
          <span className="text-[11.5px] text-on-surface-muted tabular-nums">
            Tạm tính: <strong className="font-mono text-primary">{formatVnd(subtotal)}</strong>
          </span>
        </div>

        <AnimatePresence initial={false}>
          {order.items.map((item) => (
            <DrugItemCard
              key={item.id}
              item={item}
              canDelete={order.items.length > 1}
              onDelete={() => removeDrugFromOrder(order.id, item.id)}
              onOpenBrandSwap={item.brandOptions ? () => setSwapDrug(item) : undefined}
            />
          ))}
        </AnimatePresence>

        {/* Policy hint */}
        <div className="bg-primary-container/65 border border-primary/15 rounded-2xl p-3 flex items-start gap-2">
          <Info className="w-4 h-4 text-primary mt-0.5 shrink-0" />
          <p className="text-[12px] leading-snug text-on-primary-container">
            Bạn có thể <strong>Hủy đơn</strong> miễn phí trước khi trạng thái chuyển sang{" "}
            <em>Đang giao</em>.
          </p>
        </div>
      </main>

      {/* Fixed Bottom Action Dock above Bottom Nav */}
      <section className="absolute bottom-[calc(64px+env(safe-area-inset-bottom))] left-0 right-0 bg-surface-card border-t border-outline-variant rounded-t-2xl px-4 py-3 shadow-[0_-6px_20px_rgba(0,82,155,0.08)] z-30 flex flex-col gap-2.5">
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-on-surface-muted">Phí giao hàng cố định</span>
            <span className="font-mono text-on-surface tabular-nums">
              {formatVnd(order.shippingFee)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[12.5px] font-semibold text-on-surface block">
                {hasOutOfStock ? "Ước lượng tạm tính" : "Tổng tạm tính"}
              </span>
              {hasOutOfStock && (
                <span className="text-[11px] text-on-surface-muted">
                  (chưa gồm thuốc hết hàng)
                </span>
              )}
            </div>
            <span className="font-mono text-[20px] font-bold text-primary tabular-nums">
              {formatVnd(total)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Mandatory Destructive Outline (text only, no X icon) */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => setCancelModalOpen(true)}
            className="w-[32%] shrink-0 h-12 rounded-xl btn-destructive-outline text-[13.5px] font-bold cursor-pointer"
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
              className="flex-1 h-12 rounded-xl bg-[linear-gradient(135deg,#00529B_0%,#0077B6_100%)] text-white text-[13.5px] font-bold shadow-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Chat với Dược sĩ ngay</span>
            </motion.button>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => confirmOrder(order.id)}
              className="flex-1 h-12 rounded-xl bg-primary hover:bg-primary-mid text-white text-[14px] font-bold shadow-sm cursor-pointer transition-colors"
            >
              Xác nhận đặt đơn
            </motion.button>
          )}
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

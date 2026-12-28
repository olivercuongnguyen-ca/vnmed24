import { useState } from "react"
import { motion } from "framer-motion"
import { ConfirmModal } from "../../components/ConfirmModal"
import { DrugItemCard } from "../../components/DrugItemCard"
import { TopHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import { calcOrderTotal, formatVnd } from "../../mocks/demoData"

export function OrderApprovalScreen() {
  const {
    orders,
    activeOrderId,
    goBack,
    approveOrderPharmacist,
    rejectOrderPharmacist,
    requestRequotePharmacist,
  } = useDemoApp()

  const order =
    orders.find((o) => o.id === activeOrderId) ??
    orders.find((o) => o.id === "order-089") ??
    orders[0]

  const [activeTab, setActiveTab] = useState<"ai" | "orig">("ai")
  const [rejectOpen, setRejectOpen] = useState(false)

  const total = calcOrderTotal(order)

  return (
    <div className="flex-1 flex flex-col bg-surface overflow-hidden">
      <div className="shrink-0 bg-surface-card border-b border-outline-variant sticky top-0 z-30">
        <TopHeader
          title={`Duyệt ${order.code}`}
          subtitle={`KH: ${order.customerName} • ${order.customerPhone}`}
          onBack={goBack}
          leftSlot={
            <img
              src="/assets/vnmed24-mark.png"
              alt="VNMED24"
              className="w-7 h-7 object-contain shrink-0"
            />
          }
          rightSlot={
            <span className="font-mono text-[13px] font-bold text-primary tabular-nums">
              {formatVnd(total)}
            </span>
          }
        />

        {/* Segmented Tabs with sliding layoutId indicator */}
        <div className="px-4 py-2.5">
          <div
            role="tablist"
            aria-label="Chế độ xem đơn thuốc"
            className="grid grid-cols-2 p-1 rounded-xl bg-outline-variant/60 gap-1"
          >
            {(
              [
                { id: "ai", label: "Đơn thuốc AI" },
                { id: "orig", label: "Xem ảnh/PDF gốc" },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative py-2 px-3 rounded-lg text-[12.5px] font-semibold transition-colors cursor-pointer ${
                    selected ? "text-primary" : "text-on-surface-muted hover:text-on-surface"
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="approval-tab-bg"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3.5 pb-60 flex flex-col gap-3">
        {activeTab === "ai" ? (
          order.items.map((item) => (
            <DrugItemCard key={item.id} item={item} showInternalStockCount />
          ))
        ) : (
          <div className="bg-white rounded-2xl border border-outline-variant p-2.5 shadow-card">
            <img
              src="/assets/prescription-sample.png"
              alt="Ảnh chụp đơn thuốc gốc của khách hàng"
              className="w-full rounded-xl object-cover aspect-[3/4]"
            />
            <div className="flex items-center justify-between px-2 pt-2.5 text-[12px]">
              <span className="text-on-surface-muted tabular-nums">
                {order.sourceFileName ?? "IMG_20261228_1023.jpg"}
              </span>
              <span className="font-semibold text-primary">Rõ nét • 100%</span>
            </div>
          </div>
        )}
      </main>

      {/* Sticky Action Bar above Pharmacist Bottom Nav */}
      <section className="absolute bottom-[60px] left-0 right-0 bg-surface-card border-t border-outline-variant shadow-[0_-6px_20px_rgba(0,82,155,0.08)] px-4 py-3 z-30 flex flex-col gap-2">
        <div className="flex items-center justify-between text-[12px] tabular-nums">
          <span className="text-on-surface-muted">
            Phí ship cố định: {formatVnd(order.shippingFee)}
          </span>
          <span className="font-mono font-bold text-primary text-[13px]">
            Tổng đơn: {formatVnd(total)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => approveOrderPharmacist(order.id)}
            className="flex-1 h-11 rounded-xl bg-primary hover:bg-primary-mid text-white text-[13px] font-bold shadow-sm cursor-pointer"
          >
            Duyệt bán &amp; Đi đơn
          </motion.button>

          {/* Mandatory Destructive Outline (text only, no X icon) */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => setRejectOpen(true)}
            className="w-[32%] shrink-0 h-11 rounded-xl btn-destructive-outline text-[13px] font-bold cursor-pointer"
          >
            Từ chối
          </motion.button>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => requestRequotePharmacist(order.id)}
          className="w-full h-9 rounded-xl bg-warning-container/70 text-on-warning-container border border-warning/45 text-[12px] font-semibold cursor-pointer hover:bg-warning-container transition-colors"
        >
          Gửi xác nhận lại giá
        </motion.button>
      </section>

      <ConfirmModal
        open={rejectOpen}
        title="Từ chối đơn hàng này?"
        description={`Đơn ${order.code} sẽ chuyển sang trạng thái Đã từ chối và thông báo đến khách hàng ${order.customerName}.`}
        confirmLabel="Từ chối"
        cancelLabel="Quay lại"
        onClose={() => setRejectOpen(false)}
        onConfirm={() => {
          setRejectOpen(false)
          rejectOrderPharmacist(order.id)
        }}
      />
    </div>
  )
}

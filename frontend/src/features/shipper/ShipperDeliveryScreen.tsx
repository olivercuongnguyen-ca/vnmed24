import {
  Check,
  CheckCircle2,
  MapPin,
  Navigation,
  Package,
  Phone,
  Store,
  Truck,
} from "lucide-react"
import { motion } from "framer-motion"
import { StatusBadge } from "../../components/StatusBadge"
import { useDemoApp } from "../../context/DemoAppContext"
import {
  PHARMACY_PICKUP_POINT,
  calcOrderTotal,
  formatVnd,
} from "../../mocks/demoData"
import type { ShipperStep } from "../../types/pharmacy"

const STEP_ORDER: { key: ShipperStep; label: string; desc: string }[] = [
  { key: "PICKED_UP", label: "Đã lấy hàng", desc: "Tại kho nhà thuốc VNMED24" },
  { key: "DELIVERING", label: "Đang giao", desc: "Trên đường đến khách hàng" },
  { key: "DELIVERED", label: "Giao thành công", desc: "Khách đã nhận đủ thuốc" },
]

export function ShipperDeliveryScreen() {
  const { orders, shipperOrderId, shipperStep, advanceShipperStep, showToast } =
    useDemoApp()

  const order =
    orders.find((o) => o.id === shipperOrderId) ??
    orders.find((o) => o.id === "order-084") ??
    orders[0]

  const total = calcOrderTotal(order)
  const stepIndex = STEP_ORDER.findIndex((s) => s.key === shipperStep)

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-surface overflow-hidden">
      {/* Header Gradient */}
      <header className="shrink-0 bg-gradient-to-br from-primary via-primary-mid to-secondary-deep text-white pt-5 pb-6">
        <div className="app-container px-4 md:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-white/15 border border-white/25 flex items-center justify-center font-bold text-[14px]">
              PH
            </div>
            <div>
              <p className="text-[11.5px] text-white/80">Shipper nội bộ VNMED24</p>
              <h1 className="text-[18px] font-bold leading-tight">Phạm Văn Hùng</h1>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-primary text-[11px] font-bold">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
            </span>
            Đang trực tuyến
          </span>
        </div>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-[calc(7rem+var(--sab))]">
        <div className="app-container px-4 md:px-6 pt-3.5 md:pt-5 flex flex-col gap-3.5 md:grid md:grid-cols-2 md:items-start md:gap-4">
        {/* Trip Summary Card */}
        <section className="shrink-0 h-auto min-h-fit bg-surface-card rounded-2xl border border-outline-variant p-4 shadow-card flex flex-col gap-3">
          <header className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant">
            <div>
              <span className="text-[11px] font-semibold text-on-surface-muted uppercase tracking-wide">
                Chuyến giao đang chạy
              </span>
              <p className="font-mono text-[14px] font-bold text-primary tabular-nums">
                {order.code}
              </p>
            </div>
            <StatusBadge
              variant={
                shipperStep === "DELIVERED"
                  ? "DELIVERED"
                  : shipperStep === "DELIVERING"
                  ? "DELIVERING"
                  : "PENDING"
              }
              label={
                shipperStep === "DELIVERED"
                  ? "Giao thành công"
                  : shipperStep === "DELIVERING"
                  ? "Đang giao"
                  : "Đã lấy hàng"
              }
            />
          </header>

          {/* Single Pickup Point Route */}
          <div className="flex flex-col gap-3 relative pl-1">
            <div className="flex items-start gap-3">
              <span className="w-8 h-8 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
                <Store className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-primary">
                  Điểm lấy hàng duy nhất
                </p>
                <p className="text-[13.5px] font-bold text-on-surface">
                  {PHARMACY_PICKUP_POINT.name}
                </p>
                <p className="text-[12px] text-on-surface-muted leading-snug">
                  {PHARMACY_PICKUP_POINT.address}
                </p>
              </div>
            </div>

            <div className="ml-4 h-5 border-l-2 border-dashed border-secondary/60" />

            <div className="flex items-start gap-3">
              <span className="w-8 h-8 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-on-secondary-container">
                    Điểm giao khách hàng
                  </p>
                  <span className="text-[11px] font-bold text-primary tabular-nums">
                    {order.distanceKm}km
                  </span>
                </div>
                <p className="text-[13.5px] font-bold text-on-surface">
                  {order.customerName}
                </p>
                <p className="text-[12px] text-on-surface-muted leading-snug">
                  {order.customerAddress}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-outline-variant/60">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => showToast(`Đang gọi ${order.customerName} (Demo)`)}
              className="flex-1 h-10 rounded-xl bg-secondary-container text-on-secondary-container border border-secondary/35 text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Phone className="w-4 h-4" />
              <span>Gọi khách</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => showToast("Mở bản đồ chỉ đường VNMED24 (Demo)")}
              className="flex-1 h-10 rounded-xl bg-primary-container text-primary text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Navigation className="w-4 h-4" />
              <span>Chỉ đường</span>
            </motion.button>
          </div>
        </section>

        {/* Right column wrapper for Progress & Parcel */}
        <div className="flex flex-col gap-3.5 min-w-0">
        {/* 3-Step Delivery Progress */}
        <section className="bg-surface-card rounded-2xl border border-outline-variant p-4 shadow-card flex flex-col gap-3">
          <h2 className="text-[14px] font-bold text-on-surface">
            Tiến độ giao hàng (Đồng bộ màn 4D)
          </h2>

          <div className="grid grid-cols-3 gap-2">
            {STEP_ORDER.map((step, idx) => {
              const done = idx < stepIndex || shipperStep === "DELIVERED"
              const active = idx === stepIndex && shipperStep !== "DELIVERED"
              return (
                <div
                  key={step.key}
                  className={`rounded-xl border p-2.5 flex flex-col items-center text-center gap-1.5 transition-colors ${
                    done
                      ? "bg-success-container border-success/40"
                      : active
                      ? "bg-primary-container border-primary/40"
                      : "bg-surface border-outline-variant"
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      done
                        ? "bg-success text-white"
                        : active
                        ? "bg-primary text-white"
                        : "bg-outline-variant text-on-surface-muted"
                    }`}
                  >
                    {done ? (
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    ) : active ? (
                      <Truck className="w-3.5 h-3.5" />
                    ) : (
                      <span className="text-[10px] font-bold">{idx + 1}</span>
                    )}
                  </span>
                  <span
                    className={`text-[11px] font-bold leading-tight ${
                      done
                        ? "text-on-success-container"
                        : active
                        ? "text-primary"
                        : "text-on-surface-muted"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              )
            })}
          </div>
        </section>

        {/* Parcel Info */}
        <section className="bg-surface-card rounded-2xl border border-outline-variant p-4 shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-on-surface inline-flex items-center gap-1.5">
              <Package className="w-4 h-4 text-primary" />
              Kiện thuốc ({order.items.length} loại)
            </span>
            <span className="font-mono text-[14px] font-bold text-primary tabular-nums">
              COD: {formatVnd(total)}
            </span>
          </div>
          <p className="text-[12px] text-on-surface-muted">
            Đã bao gồm phí giao hàng cố định {formatVnd(order.shippingFee)}.
          </p>
        </section>
        </div>
        </div>
      </main>

      {/* Bottom Action Bar */}
      <footer className="fixed bottom-0 left-0 right-0 bg-surface-card border-t border-outline-variant pt-3 pb-[max(20px,var(--sab))] shadow-[0_-6px_20px_rgba(0,82,155,0.08)]">
        <div className="app-container px-4 md:px-6 md:max-w-md md:mx-auto">
        {shipperStep === "PICKED_UP" && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => advanceShipperStep("DELIVERING")}
            className="w-full h-12 rounded-xl bg-primary hover:bg-primary-mid text-white text-[14px] font-bold shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Truck className="w-4 h-4" />
            <span>Bắt đầu giao hàng</span>
          </motion.button>
        )}

        {shipperStep === "DELIVERING" && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => advanceShipperStep("DELIVERED")}
            className="w-full h-12 rounded-xl bg-secondary hover:opacity-95 text-slate-950 text-[14px] font-bold shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>Giao thành công</span>
          </motion.button>
        )}

        {shipperStep === "DELIVERED" && (
          <div className="flex flex-col gap-2">
            <div className="text-center text-[13px] font-bold text-on-success-container bg-success-container rounded-xl py-2.5 border border-success/30">
              ✓ Đã hoàn tất giao hàng {order.code}
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => advanceShipperStep("PICKED_UP")}
              className="w-full h-10 rounded-xl bg-white border border-outline-variant text-on-surface-muted text-[12.5px] font-semibold cursor-pointer"
            >
              Chạy lại chu trình giao hàng (Demo)
            </motion.button>
          </div>
        )}
        </div>
      </footer>
    </div>
  )
}

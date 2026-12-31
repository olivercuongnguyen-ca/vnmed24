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
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F8FB] overflow-hidden">
      {/* Flat Brand Header */}
      <header className="shrink-0 bg-[#00529B] text-white pt-5 pb-5">
        <div className="app-container px-4 md:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-white/15 border border-white/25 flex items-center justify-center font-bold text-[14px]">
              PH
            </div>
            <div>
              <p className="text-[11.5px] text-white/85">Shipper nội bộ VNMED24</p>
              <h1 className="text-[18px] font-bold leading-tight">Phạm Văn Hùng</h1>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-[#00529B] text-[11px] font-semibold">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            Đang trực tuyến
          </span>
        </div>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-[calc(6.5rem+var(--sab))]">
        <div className="app-container px-4 md:px-6 pt-3.5 md:pt-5 flex flex-col gap-3.5 md:grid md:grid-cols-2 md:items-start md:gap-4">
          {/* Trip Summary Card */}
          <section className="shrink-0 h-auto min-h-fit bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-semibold text-[#5B697E] uppercase tracking-wide">
                  Chuyến giao đang chạy
                </span>
                <p className="font-mono text-[14px] font-bold text-[#00529B] tabular-nums">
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
                <span className="w-8 h-8 rounded-xl bg-[#EFF6FF] text-[#00529B] flex items-center justify-center shrink-0">
                  <Store className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#00529B]">
                    Điểm lấy hàng duy nhất
                  </p>
                  <p className="text-[13.5px] font-semibold text-[#1E293B]">
                    {PHARMACY_PICKUP_POINT.name}
                  </p>
                  <p className="text-[12px] text-[#5B697E] leading-snug">
                    {PHARMACY_PICKUP_POINT.address}
                  </p>
                </div>
              </div>

              <div className="ml-4 h-5 border-l-2 border-dashed border-slate-300" />

              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-xl bg-[#F0FDFA] text-[#00897B] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold text-[#00897B]">
                      Điểm giao khách hàng
                    </p>
                    <span className="text-[11.5px] font-semibold text-[#00529B] tabular-nums">
                      {order.distanceKm}km
                    </span>
                  </div>
                  <p className="text-[13.5px] font-semibold text-[#1E293B]">
                    {order.customerName}
                  </p>
                  <p className="text-[12px] text-[#5B697E] leading-snug">
                    {order.customerAddress}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => showToast(`Đang gọi ${order.customerName} (Demo)`)}
                className="flex-1 h-10 rounded-xl bg-[#F0FDFA] text-[#00897B] border border-[#00A896]/25 text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
              >
                <Phone className="w-4 h-4" strokeWidth={1.75} />
                <span>Gọi khách</span>
              </button>
              <button
                type="button"
                onClick={() => showToast("Mở bản đồ chỉ đường VNMED24 (Demo)")}
                className="flex-1 h-10 rounded-xl bg-[#EFF6FF] text-[#00529B] border border-[#00529B]/15 text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
              >
                <Navigation className="w-4 h-4" strokeWidth={1.75} />
                <span>Chỉ đường</span>
              </button>
            </div>
          </section>

          {/* Right column wrapper for Progress & Parcel */}
          <div className="flex flex-col gap-3.5 min-w-0">
            {/* 3-Step Delivery Progress */}
            <section className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3">
              <h2 className="text-[14px] font-semibold text-[#1E293B]">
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
                          ? "bg-[#ECFDF5] border-[#059669]/25"
                          : active
                          ? "bg-[#EFF6FF] border-[#00529B]/25"
                          : "bg-[#F4F8FB] border-slate-200/80"
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center ${
                          done
                            ? "bg-[#059669] text-white"
                            : active
                            ? "bg-[#00529B] text-white"
                            : "bg-slate-200 text-[#5B697E]"
                        }`}
                      >
                        {done ? (
                          <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                        ) : active ? (
                          <Truck className="w-3.5 h-3.5" strokeWidth={1.75} />
                        ) : (
                          <span className="text-[10px] font-bold tabular-nums">{idx + 1}</span>
                        )}
                      </span>
                      <span
                        className={`text-[11px] font-semibold leading-tight ${
                          done
                            ? "text-[#059669]"
                            : active
                            ? "text-[#00529B]"
                            : "text-[#5B697E]"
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
            <section className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[#1E293B] inline-flex items-center gap-1.5 tabular-nums">
                  <Package className="w-4 h-4 text-[#00529B]" strokeWidth={1.75} />
                  Kiện thuốc ({order.items.length} loại)
                </span>
                <span className="text-[14.5px] font-bold text-[#00529B] tabular-nums">
                  COD: {formatVnd(total)}
                </span>
              </div>
              <p className="text-[12px] text-[#5B697E] tabular-nums">
                Đã bao gồm phí giao hàng cố định {formatVnd(order.shippingFee)}.
              </p>
            </section>
          </div>
        </div>
      </main>

      {/* Bottom Action Bar */}
      <footer className="fixed bottom-0 left-0 -right-[2px] bg-white border-t border-slate-200/80 pt-3 pb-[max(16px,var(--sab))]">
        <div className="app-container px-4 md:px-6 md:max-w-md md:mx-auto">
          {shipperStep === "PICKED_UP" && (
            <button
              type="button"
              onClick={() => advanceShipperStep("DELIVERING")}
              className="w-full h-11 rounded-xl bg-[#00529B] hover:bg-[#004482] text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
            >
              <Truck className="w-4 h-4" strokeWidth={1.75} />
              <span>Bắt đầu giao hàng</span>
            </button>
          )}

          {shipperStep === "DELIVERING" && (
            <button
              type="button"
              onClick={() => advanceShipperStep("DELIVERED")}
              className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
            >
              <CheckCircle2 className="w-5 h-5" strokeWidth={1.75} />
              <span>Giao thành công</span>
            </button>
          )}

          {shipperStep === "DELIVERED" && (
            <div className="flex flex-col gap-2">
              <div className="text-center text-[13px] font-semibold text-[#059669] bg-[#ECFDF5] rounded-xl py-2.5 border border-[#059669]/20">
                ✓ Đã hoàn tất giao hàng {order.code}
              </div>
              <button
                type="button"
                onClick={() => advanceShipperStep("PICKED_UP")}
                className="w-full h-10 rounded-xl bg-white border border-slate-200/80 text-[#5B697E] text-[12.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
              >
                Chạy lại chu trình giao hàng (Demo)
              </button>
            </div>
          )}
        </div>
      </footer>
    </div>
  )
}

import { useState } from "react"
import { AlertTriangle, MessageSquareWarning, Package, Plus } from "lucide-react"
import { motion } from "framer-motion"
import { AppIcon } from "../../components/AppIcon"
import { AppBottomSheet } from "../../components/AppBottomSheet"
import { StatusBadge, orderStatusToBadge } from "../../components/StatusBadge"
import { SubHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import { getLowStockThreshold, getRestockPresets, isInventoryAlert } from "../../mocks/demoData"
import type { InventoryItem } from "../../types/pharmacy"

export function ConsultInboxScreen() {
  const { orders, inventory, navigate, restockInventoryItem } = useDemoApp()
  const [tab, setTab] = useState<"consult" | "stock">("consult")
  const [restockTarget, setRestockTarget] = useState<InventoryItem | null>(null)
  const [addQty, setAddQty] = useState<number>(20)

  const consultOrders = orders.filter(
    (o) => o.status === "OUT_OF_STOCK_BLOCKED" || o.status === "REVISED_PENDING"
  )
  const stockAlerts = inventory.filter(isInventoryAlert)
  const outStockCount = stockAlerts.filter((i) => i.status === "OUT_OF_STOCK").length
  const lowStockCount = stockAlerts.filter((i) => i.status === "LOW_STOCK").length
  const restockPresets = restockTarget ? getRestockPresets(restockTarget.unit) : [10, 20, 50]

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F8FB] overflow-hidden">
      <SubHeader
        title="Tiếp nhận tư vấn"
        subtitle="Xử lý đơn hết hàng & cảnh báo kho"
      />

      <main className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {/* Teal Arch enclosing the 2 overview cards */}
        <div
          data-testid="consult-teal-arch"
          className="relative overflow-hidden bg-gradient-to-b from-[#00A896] to-[#00897B] rounded-b-[28px] md:rounded-b-[36px] pt-3 pb-5 shadow-[0_6px_20px_rgba(0,168,150,0.16)]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 390 140"
            fill="none"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.12]"
          >
            <path d="M-16 14C24 8 54 34 50 74C10 76 -20 50 -16 14Z" fill="#FFFFFF" />
            <path d="M398 70C354 66 322 98 326 138C368 140 400 110 398 70Z" fill="#FFFFFF" />
            <path d="M332 18V36M323 27H341" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
          </svg>

          <div className="relative z-10 app-container px-4 md:px-6">
            <section
              className="grid grid-cols-2 auto-rows-fr gap-2.5"
              aria-label="Tổng quan tiếp nhận"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                aria-pressed={tab === "consult"}
                onClick={() => setTab("consult")}
                className={`h-full min-h-[82px] rounded-2xl px-3 py-2.5 flex flex-col justify-between gap-2 text-left bg-white/95 shadow-[0_6px_18px_rgba(0,48,96,0.08)] active:scale-[0.98] transition-all cursor-pointer ${
                  tab === "consult"
                    ? "border border-[#00A896] ring-1 ring-[#00A896]/40"
                    : "border border-slate-200/75 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#00A896]/40 focus-visible:border-[#00A896]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12px] leading-snug font-semibold text-slate-700 min-w-0 flex-1">
                    Cần tư vấn hết hàng
                  </p>
                  <span className="w-8 h-8 rounded-xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
                    <MessageSquareWarning className="w-[17px] h-[17px]" strokeWidth={1.85} />
                  </span>
                </div>
                <div className="flex items-end justify-between gap-1.5 min-w-0">
                  <p className="text-2xl font-bold text-[#DC2626] tabular-nums leading-none shrink-0">
                    {consultOrders.length}
                  </p>
                  <span className="text-[10.5px] font-medium px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#DC2626] leading-tight whitespace-nowrap">
                    Đang chờ
                  </span>
                </div>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                aria-pressed={tab === "stock"}
                onClick={() => setTab("stock")}
                className={`h-full min-h-[82px] rounded-2xl px-3 py-2.5 flex flex-col justify-between gap-2 text-left bg-white/95 shadow-[0_6px_18px_rgba(0,48,96,0.08)] active:scale-[0.98] transition-all cursor-pointer ${
                  tab === "stock"
                    ? "border border-[#00A896] ring-1 ring-[#00A896]/40"
                    : "border border-slate-200/75 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#00A896]/40 focus-visible:border-[#00A896]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12px] leading-snug font-semibold text-slate-700 min-w-0 flex-1">
                    Cảnh báo kho
                  </p>
                  <span className="w-8 h-8 rounded-xl bg-[#FFFBEB] text-[#B45309] flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-[17px] h-[17px]" strokeWidth={1.85} />
                  </span>
                </div>
                <div className="flex items-end justify-between gap-1.5 min-w-0">
                  <p className="text-2xl font-bold text-[#B45309] tabular-nums leading-none shrink-0">
                    {stockAlerts.length}
                  </p>
                  <span
                    data-testid="consult-stock-pill"
                    className="text-[10.5px] font-medium px-1.5 py-0.5 rounded-full bg-[#FFFBEB] text-[#B45309] tabular-nums leading-tight whitespace-nowrap truncate"
                  >
                    {stockAlerts.length > 0
                      ? `${outStockCount} hết · ${lowStockCount} sắp`
                      : "Ổn định"}
                  </span>
                </div>
              </motion.button>
            </section>
          </div>
        </div>

        <div className="app-container px-4 md:px-6 pt-3.5 flex flex-col gap-3.5">

          {/* Compact Segmented Pill Bar */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-1 grid grid-cols-2 gap-1 shadow-[0_2px_10px_rgba(0,168,150,0.04)] md:max-w-md">
            <button
              type="button"
              onClick={() => setTab("consult")}
              className={`relative h-9 rounded-xl text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                tab === "consult"
                  ? "bg-[#F0FDFA] text-[#00897B]"
                  : "text-[#5B697E] hover:text-[#00529B]"
              }`}
            >
              <span>Cần tư vấn ({consultOrders.length})</span>
              {consultOrders.length > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab("stock")}
              className={`h-9 rounded-xl text-[12.5px] font-semibold transition-colors cursor-pointer ${
                tab === "stock"
                  ? "bg-[#FFFBEB] text-[#B45309]"
                  : "text-[#5B697E] hover:text-[#00529B]"
              }`}
            >
              Cảnh báo kho ({stockAlerts.length})
            </button>
          </div>

          {tab === "consult" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {consultOrders.length === 0 ? (
                <div className="md:col-span-2 bg-white rounded-[20px] border border-slate-200/80 p-8 text-center shadow-[0_4px_16px_rgba(0,168,150,0.06)]">
                  <p className="text-[13.5px] font-medium text-[#5B697E]">
                    Không có hội thoại tư vấn đang chờ.
                  </p>
                </div>
              ) : (
                consultOrders.map((order) => {
                  const badge = orderStatusToBadge(order.status)
                  const flaggedItem =
                    order.items.find((i) => i.stockStatus === "OUT_OF_STOCK") ??
                    order.items.find((i) => i.stockStatus === "LOW_STOCK")

                  return (
                    <article
                      key={order.id}
                      className="bg-white rounded-[20px] border border-slate-200/80 p-4 shadow-[0_4px_16px_rgba(0,168,150,0.06)] flex flex-col gap-3"
                    >
                      {/* Tier 1: Order code + wait time + status badge */}
                      <header className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono text-[12px] font-semibold text-[#00529B] tabular-nums">
                            {order.code}
                          </span>
                          <span className="text-[11.5px] text-slate-400 tabular-nums truncate">
                            • {order.waitTimeLabel ?? order.createdAt}
                          </span>
                        </div>
                        <StatusBadge variant={badge.variant} label={badge.label} />
                      </header>

                      {/* Tier 2: Customer name + out-of-stock drug summary */}
                      <div className="flex flex-col gap-1.5">
                        <h2 className="text-[15px] font-semibold text-[#1E293B] truncate">
                          {order.customerName}
                        </h2>
                        {flaggedItem && (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FEF2F2] text-[#DC2626] text-[12px] font-medium">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {flaggedItem.stockStatus === "OUT_OF_STOCK"
                                ? "Hết hàng: "
                                : "Sắp hết: "}
                              <strong>{flaggedItem.name}</strong>
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Tier 3: Last message preview */}
                      <p className="text-[12.5px] text-slate-600 leading-snug line-clamp-2 bg-[#F4F8FB] rounded-xl px-3 py-2">
                        {order.lastChatPreview ??
                          "Khách hàng đang chờ Dược sĩ tư vấn đổi thuốc tương đương..."}
                      </p>

                      {/* Tier 4: Unified #00A896 CTA */}
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => navigate("pharmacist-chat-11", order.id)}
                        className="w-full h-10 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13px] font-bold shadow-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <AppIcon name="chat" size={17} variant="white" />
                        <span>Tiếp nhận &amp; Chat ngay</span>
                      </motion.button>
                    </article>
                  )
                })
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {stockAlerts.length === 0 ? (
                <div className="md:col-span-2 bg-white rounded-[20px] border border-slate-200/80 p-8 text-center shadow-[0_4px_16px_rgba(0,168,150,0.06)]">
                  <p className="text-[13.5px] font-medium text-[#00897B]">
                    Tất cả thuốc trong kho nội bộ đều đã đạt ngưỡng an toàn.
                  </p>
                </div>
              ) : (
                stockAlerts.map((item) => {
                  const isOut = item.status === "OUT_OF_STOCK"
                  const pct = Math.min(
                    100,
                    Math.round((item.stockCount / Math.max(1, item.maxStock)) * 100)
                  )
                  return (
                    <article
                      key={item.id}
                      className={`bg-white rounded-[20px] border border-slate-200/80 border-l-[3px] ${
                        isOut ? "border-l-[#EF4444]" : "border-l-[#F59E0B]"
                      } p-4 shadow-[0_4px_16px_rgba(0,168,150,0.06)] flex flex-col gap-2.5`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-[14.5px] font-semibold text-[#1E293B] truncate">
                            {item.name}
                          </h3>
                          <p className="text-[12px] text-[#5B697E]">{item.category}</p>
                        </div>
                        <StatusBadge variant={item.status} />
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#5B697E] tabular-nums">
                          <span className="inline-flex items-center gap-1 min-w-0 truncate">
                            <Package className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              Ngưỡng: ≤ {getLowStockThreshold(item.unit, item.low_stock_threshold)} {item.unit}
                            </span>
                          </span>
                          <span className="font-semibold text-[#1E293B] shrink-0">
                            {item.stockCount} / {item.maxStock} {item.unit}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isOut ? "bg-[#EF4444]" : "bg-[#F59E0B]"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          const presets = getRestockPresets(item.unit)
                          setAddQty(presets[1])
                          setRestockTarget(item)
                        }}
                        className="self-end h-9 px-3.5 rounded-xl bg-[#F0FDFA] border border-[#00A896]/35 text-[#00A896] text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-[#00A896]/10"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Nhập thêm kho</span>
                      </motion.button>
                    </article>
                  )
                })
              )}
            </div>
          )}
        </div>
      </main>

      {/* Spring Bottom Sheet: Nhập thêm kho nhanh */}
      <AppBottomSheet
        open={Boolean(restockTarget)}
        onClose={() => setRestockTarget(null)}
        title="Nhập thêm kho nội bộ"
        subtitle={
          restockTarget
            ? `${restockTarget.name} • Hiện còn ${restockTarget.stockCount} ${restockTarget.unit}`
            : undefined
        }
        heightClass="max-h-[70dvh]"
        footer={
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              if (restockTarget) {
                restockInventoryItem(restockTarget.id, addQty)
              }
              setRestockTarget(null)
            }}
            className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[14px] font-bold cursor-pointer transition-colors"
          >
            Xác nhận nhập +{addQty} {restockTarget?.unit ?? ""}
          </motion.button>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-[12.5px] font-medium text-[#5B697E]">Chọn nhanh số lượng nhập:</p>
          <div className="grid grid-cols-3 gap-2">
            {restockPresets.map((preset) => (
              <motion.button
                key={preset}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setAddQty(preset)}
                className={`h-10 rounded-xl text-[13px] font-bold cursor-pointer transition-colors ${
                  addQty === preset
                    ? "bg-[#00A896] text-white"
                    : "bg-[#F4F8FB] border border-[#E2E8F0] text-[#1E293B]"
                }`}
              >
                +{preset}
              </motion.button>
            ))}
          </div>
          <label className="flex flex-col gap-1.5 mt-1">
            <span className="text-[12px] font-semibold text-[#5B697E]">Hoặc nhập số tùy chỉnh</span>
            <input
              type="number"
              min={1}
              value={addQty}
              onChange={(e) => setAddQty(Math.max(1, Number(e.target.value) || 1))}
              className="w-full h-11 rounded-xl bg-[#F4F8FB] border border-[#E2E8F0] px-3.5 text-[14px] font-semibold text-[#1E293B] tabular-nums focus:border-[#00A896] focus:bg-white focus:outline-none"
            />
          </label>
        </div>
      </AppBottomSheet>
    </div>
  )
}

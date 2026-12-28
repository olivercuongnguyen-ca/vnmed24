import { useState } from "react"
import { Plus } from "lucide-react"
import { motion } from "framer-motion"
import { AppIcon } from "../../components/AppIcon"
import { BottomSheet } from "../../components/BottomSheet"
import { StatusBadge } from "../../components/StatusBadge"
import { SubHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import type { InventoryItem } from "../../types/pharmacy"

export function ConsultInboxScreen() {
  const { orders, inventory, navigate, restockInventoryItem } = useDemoApp()
  const [tab, setTab] = useState<"consult" | "stock">("consult")
  const [restockTarget, setRestockTarget] = useState<InventoryItem | null>(null)
  const [addQty, setAddQty] = useState<number>(20)

  const consultOrders = orders.filter(
    (o) => o.status === "OUT_OF_STOCK_BLOCKED" || o.status === "REVISED_PENDING"
  )
  const stockAlerts = inventory.filter((i) => i.status !== "IN_STOCK")

  return (
    <div className="flex-1 flex flex-col bg-[#F4F8FB] overflow-hidden">
      <SubHeader
        title="Tiếp nhận tư vấn"
        subtitle="Xử lý đơn hết hàng & cảnh báo kho"
      />

      <main className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3.5 pb-24 flex flex-col gap-3.5">
        {/* 2 Segmented Tabs */}
        <div className="bg-[#E2E8F0]/60 rounded-2xl p-1 grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setTab("consult")}
            className={`relative h-10 rounded-xl text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              tab === "consult"
                ? "bg-white text-[#00529B] shadow-xs"
                : "text-[#5B697E] hover:text-[#00529B]"
            }`}
          >
            <span>Cần tư vấn ({consultOrders.length})</span>
            {consultOrders.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-[#DC2626]" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab("stock")}
            className={`h-10 rounded-xl text-[12.5px] font-semibold transition-colors cursor-pointer ${
              tab === "stock"
                ? "bg-white text-[#00529B] shadow-xs"
                : "text-[#5B697E] hover:text-[#00529B]"
            }`}
          >
            Cảnh báo kho ({stockAlerts.length})
          </button>
        </div>

        {tab === "consult" ? (
          <div className="flex flex-col gap-3">
            {consultOrders.length === 0 ? (
              <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-8 text-center shadow-card">
                <p className="text-[13.5px] font-medium text-[#5B697E]">
                  Không có hội thoại tư vấn đang chờ.
                </p>
              </div>
            ) : (
              consultOrders.map((order, idx) => {
                const flaggedItem =
                  order.items.find((i) => i.stockStatus === "OUT_OF_STOCK") ??
                  order.items.find((i) => i.stockStatus === "LOW_STOCK")
                const isPrimary = idx === 0

                return (
                  <article
                    key={order.id}
                    className="bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-card flex flex-col gap-2.5"
                  >
                    <header className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-[15px] font-semibold text-[#1E293B] truncate">
                          {order.customerName}
                        </h2>
                        <span className="font-mono text-[11.5px] text-[#00529B] tabular-nums">
                          {order.code} • {order.waitTimeLabel ?? order.createdAt}
                        </span>
                      </div>
                      {flaggedItem && (
                        <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] text-[10.5px] font-semibold max-w-[160px] truncate">
                          {flaggedItem.stockStatus === "OUT_OF_STOCK" ? "Hết: " : "Thiếu: "}
                          {flaggedItem.name}
                        </span>
                      )}
                    </header>

                    <p className="text-[12.5px] text-slate-500 truncate bg-[#F4F8FB] rounded-xl px-3 py-2">
                      {order.lastChatPreview ??
                        "Khách hàng đang chờ Dược sĩ tư vấn đổi thuốc tương đương..."}
                    </p>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => navigate("pharmacist-chat-11", order.id)}
                      className={`w-full h-10 rounded-xl text-[13px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        isPrimary
                          ? "bg-[#00A896] hover:bg-[#00897B] text-white"
                          : "bg-[#F0FDFA] border border-[#00A896]/40 text-[#00A896] hover:bg-[#00A896]/10"
                      }`}
                    >
                      <AppIcon
                        name="chat"
                        size={17}
                        variant={isPrimary ? "white" : "default"}
                      />
                      <span>Tiếp nhận &amp; Chat ngay</span>
                    </motion.button>
                  </article>
                )
              })
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {stockAlerts.length === 0 ? (
              <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-8 text-center shadow-card">
                <p className="text-[13.5px] font-medium text-[#059669]">
                  Tất cả thuốc trong kho nội bộ đều còn đủ hàng.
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
                    className={`bg-white rounded-[20px] border border-[#E2E8F0] border-l-[3px] ${
                      isOut ? "border-l-[#EF4444]" : "border-l-[#F59E0B]"
                    } p-4 shadow-card flex flex-col gap-2.5`}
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
                      <div className="flex items-center justify-between text-[11.5px] text-[#5B697E] tabular-nums">
                        <span>Tồn kho hiện tại</span>
                        <span className="font-semibold text-[#1E293B]">
                          {item.stockCount} / {item.maxStock} {item.unit}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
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
                        setAddQty(20)
                        setRestockTarget(item)
                      }}
                      className="self-end h-9 px-3.5 rounded-xl bg-[#F0FDFA] border border-[#00A896]/40 text-[#00A896] text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-[#00A896]/10"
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
      </main>

      {/* Spring Bottom Sheet: Nhập thêm kho nhanh */}
      <BottomSheet
        open={Boolean(restockTarget)}
        onClose={() => setRestockTarget(null)}
        title="Nhập thêm kho nội bộ"
        subtitle={
          restockTarget
            ? `${restockTarget.name} • Hiện còn ${restockTarget.stockCount} ${restockTarget.unit}`
            : undefined
        }
        heightClass="max-h-[55%]"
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
            {[10, 20, 50].map((preset) => (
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
      </BottomSheet>
    </div>
  )
}

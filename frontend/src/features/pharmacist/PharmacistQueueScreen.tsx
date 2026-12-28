import { useState } from "react"
import {
  AlertTriangle,
  Package,
  Plus,
  Search,
} from "lucide-react"
import { motion } from "framer-motion"
import { BottomSheet } from "../../components/BottomSheet"
import { ConfirmBottomSheet } from "../../components/ConfirmModal"
import { StatusBadge, orderStatusToBadge } from "../../components/StatusBadge"
import { SubHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import { calcOrderTotal, formatVnd } from "../../mocks/demoData"
import type { InventoryItem, ReturnRequest } from "../../types/pharmacy"

type QueueFilter = "all" | "pending" | "oos" | "delivering"
type ReturnFilter = "PENDING" | "APPROVED" | "REJECTED"

export function PharmacistQueueScreen() {
  const { orders, inventory, navigate } = useDemoApp()
  const [filter, setFilter] = useState<QueueFilter>("all")
  const [query, setQuery] = useState("")

  const pendingCount = orders.filter(
    (o) => o.status === "PENDING_APPROVAL" || o.status === "PENDING_CONFIRM"
  ).length
  const oosConsultCount = orders.filter(
    (o) => o.status === "OUT_OF_STOCK_BLOCKED" || o.status === "REVISED_PENDING"
  ).length
  const pickingCount = orders.filter((o) => o.status === "PICKING").length
  const stockAlertCount = inventory.filter((i) => i.status !== "IN_STOCK").length

  const queueOrders = orders.filter((o) => {
    if (o.status === "CANCELLED" || o.status === "REJECTED") return false
    const q = query.trim().toLowerCase()
    if (
      q &&
      !o.code.toLowerCase().includes(q) &&
      !o.customerName.toLowerCase().includes(q)
    ) {
      return false
    }
    if (filter === "pending") {
      return o.status === "PENDING_APPROVAL" || o.status === "PENDING_CONFIRM"
    }
    if (filter === "oos") {
      return o.status === "OUT_OF_STOCK_BLOCKED" || o.status === "REVISED_PENDING"
    }
    if (filter === "delivering") {
      return o.status === "DELIVERING" || o.status === "PICKING"
    }
    return true
  })

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar pb-24 bg-[#F4F8FB]">
      {/* Soft MyVinmec Teal Header */}
      <header className="bg-gradient-to-b from-[#00A896] to-[#00897B] rounded-b-[28px] text-white px-4 pt-4 pb-12 shadow-[0_6px_20px_rgba(0,168,150,0.16)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 shadow-xs">
              <img
                src="/assets/vnmed24-mark.png"
                alt="VNMED24"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[11.5px] text-white/85 truncate">Dược sĩ phụ trách</p>
              <h1 className="text-[18px] leading-tight font-bold truncate">
                DS. Trần Thị Lan
              </h1>
            </div>
          </div>

          <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 text-[#00529B] text-[10.5px] font-semibold shadow-xs whitespace-nowrap">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
            </span>
            Ca trực sáng
          </span>
        </div>
      </header>

      <main className="px-4 -mt-7 flex flex-col gap-3.5">
        {/* 2x2 Soft Pastel KPI Cards */}
        <section className="grid grid-cols-2 gap-2.5" aria-label="Thống kê hàng đợi">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setFilter("pending")}
            className="text-left bg-[#EFF6FF] rounded-[18px] border border-[#00529B]/10 p-3.5 shadow-card cursor-pointer"
          >
            <p className="text-[11.5px] font-medium text-[#5B697E]">Chờ duyệt</p>
            <p className="text-[22px] font-bold text-[#00529B] tabular-nums mt-0.5 leading-tight">
              {pendingCount}
            </p>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setFilter("oos")}
            className="text-left bg-[#FEF2F2] rounded-[18px] border border-[#DC2626]/10 p-3.5 shadow-card cursor-pointer"
          >
            <p className="text-[11.5px] font-medium text-[#5B697E] leading-tight">
              Cần tư vấn hết hàng
            </p>
            <p className="text-[22px] font-bold text-[#DC2626] tabular-nums mt-0.5 leading-tight">
              {oosConsultCount}
            </p>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setFilter("delivering")}
            className="text-left bg-[#FFFBEB] rounded-[18px] border border-[#D97706]/15 p-3.5 shadow-card cursor-pointer"
          >
            <p className="text-[11.5px] font-medium text-[#5B697E]">Đang chuẩn bị</p>
            <p className="text-[22px] font-bold text-[#D97706] tabular-nums mt-0.5 leading-tight">
              {pickingCount}
            </p>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate("pharmacist-inventory")}
            className="text-left bg-[#F0FDFA] rounded-[18px] border border-[#00A896]/15 p-3.5 shadow-card cursor-pointer"
          >
            <p className="text-[11.5px] font-medium text-[#5B697E]">Cảnh báo tồn kho</p>
            <p className="text-[22px] font-bold text-[#00A896] tabular-nums mt-0.5 leading-tight">
              {stockAlertCount}
            </p>
          </motion.button>
        </section>

        {/* Search Input + Quick Filter Pills */}
        <section className="flex flex-col gap-2.5">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm mã đơn, tên khách..."
              className="w-full h-10 rounded-xl bg-white border border-[#E2E8F0] pl-9 pr-3 text-[13px] text-[#1E293B] placeholder:text-slate-400 focus:border-[#00A896] focus:outline-none focus:ring-2 focus:ring-[#00A896]/15"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                { id: "all", label: "Tất cả" },
                { id: "pending", label: "Chờ duyệt" },
                { id: "oos", label: "Hết hàng" },
                { id: "delivering", label: "Đang giao" },
              ] as const
            ).map((pill) => {
              const active = filter === pill.id
              return (
                <motion.button
                  key={pill.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setFilter(pill.id)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
                    active
                      ? "bg-[#00A896] text-white shadow-xs"
                      : "bg-white border border-[#E2E8F0] text-[#5B697E] hover:border-[#00A896]/40"
                  }`}
                >
                  {pill.label}
                </motion.button>
              )
            })}
          </div>
        </section>

        {/* Queue Cards */}
        <section className="flex flex-col gap-3">
          {queueOrders.length === 0 ? (
            <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-8 text-center shadow-card">
              <p className="text-[13.5px] font-medium text-[#5B697E]">
                Không tìm thấy đơn hàng phù hợp.
              </p>
            </div>
          ) : (
            queueOrders.map((order) => {
              const badge = orderStatusToBadge(order.status)
              const isOos = order.status === "OUT_OF_STOCK_BLOCKED"
              const outItems = order.items.filter((i) => i.stockStatus === "OUT_OF_STOCK")
              const lowItems = order.items.filter((i) => i.stockStatus === "LOW_STOCK")

              const stockPill =
                outItems.length > 0
                  ? {
                      label: `Hết ${outItems.length} thuốc`,
                      className: "bg-[#FEF2F2] text-[#DC2626]",
                    }
                  : lowItems.length > 0
                  ? {
                      label: `Thiếu ${lowItems.length} thuốc`,
                      className: "bg-[#FFFBEB] text-[#D97706]",
                    }
                  : {
                      label: "Đủ hàng",
                      className: "bg-[#ECFDF5] text-[#059669]",
                    }

              return (
                <motion.article
                  key={order.id}
                  whileTap={{ scale: 0.98 }}
                  className="bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-card flex flex-col gap-3"
                >
                  {/* Top row: Code + wait time + status */}
                  <header className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[12px] font-semibold text-[#00529B] tabular-nums">
                        {order.code}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums truncate">
                        • {order.waitTimeLabel ?? order.createdAt}
                      </span>
                    </div>
                    <StatusBadge variant={badge.variant} label={badge.label} />
                  </header>

                  {/* Middle row: Customer + stock condition pill */}
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[#1E293B] truncate">
                        {order.customerName}
                      </p>
                      <p className="text-[12px] text-[#5B697E] truncate mt-0.5">
                        {order.summaryLabel}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[10.5px] font-semibold whitespace-nowrap ${stockPill.className}`}
                    >
                      {stockPill.label}
                    </span>
                  </div>

                  {/* Bottom row: Total + CTA */}
                  <footer className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="font-mono text-[15px] font-bold text-[#00529B] tabular-nums">
                      {formatVnd(calcOrderTotal(order))}
                    </span>

                    {isOos ? (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => navigate("pharmacist-consult-10", order.id)}
                        className="h-9 px-4 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[12.5px] font-bold cursor-pointer transition-colors shrink-0"
                      >
                        Tiếp nhận
                      </motion.button>
                    ) : (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => navigate("pharmacist-approval-7", order.id)}
                        className="h-9 px-3.5 rounded-xl bg-[#00529B] hover:bg-[#003F7A] text-white text-[12.5px] font-bold cursor-pointer transition-colors shrink-0"
                      >
                        Kiểm tra &amp; Duyệt
                      </motion.button>
                    )}
                  </footer>
                </motion.article>
              )
            })
          )}
        </section>
      </main>
    </div>
  )
}

export function PharmacistInventoryScreen() {
  const { goBack, inventory, restockInventoryItem } = useDemoApp()
  const [restockTarget, setRestockTarget] = useState<InventoryItem | null>(null)
  const [addQty, setAddQty] = useState<number>(20)

  const outCount = inventory.filter((i) => i.status === "OUT_OF_STOCK").length
  const lowCount = inventory.filter((i) => i.status === "LOW_STOCK").length
  const alertCount = outCount + lowCount

  return (
    <div className="flex-1 flex flex-col bg-[#F4F8FB] overflow-hidden">
      <SubHeader
        title="Kho thuốc nội bộ"
        subtitle="Theo dõi & nhập tồn kho VNMED24"
        onBack={goBack}
        rightSlot={
          <span className="px-2.5 py-1 rounded-full bg-[#FEF2F2] text-[#DC2626] text-[11px] font-semibold">
            {alertCount} cảnh báo
          </span>
        }
      />

      <main className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3.5 pb-24 flex flex-col gap-3">
        {alertCount > 0 && (
          <div className="bg-[#FFFBEB] border border-[#D97706]/25 rounded-[18px] p-3 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[#D97706] mt-0.5 shrink-0" />
            <p className="text-[12px] text-[#92400E] leading-snug">
              Có <strong>{outCount} thuốc hết hàng</strong> và{" "}
              <strong>{lowCount} thuốc sắp hết</strong> cần nhập bổ sung.
            </p>
          </div>
        )}

        {inventory.map((item) => {
          const leftBorder =
            item.status === "OUT_OF_STOCK"
              ? "border-l-[#EF4444]"
              : item.status === "LOW_STOCK"
              ? "border-l-[#F59E0B]"
              : "border-l-[#10B981]"
          const barColor =
            item.status === "OUT_OF_STOCK"
              ? "bg-[#EF4444]"
              : item.status === "LOW_STOCK"
              ? "bg-[#F59E0B]"
              : "bg-[#00A896]"
          const pct = Math.min(100, Math.round((item.stockCount / Math.max(1, item.maxStock)) * 100))

          return (
            <article
              key={item.id}
              className={`bg-white rounded-[20px] border border-[#E2E8F0] border-l-[3px] ${leftBorder} p-4 shadow-card flex flex-col gap-2.5`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-[14.5px] font-semibold text-[#1E293B] truncate">
                    {item.name}
                  </h3>
                  <p className="text-[12px] text-[#5B697E]">
                    {item.category} • {item.packaging}
                  </p>
                </div>
                <span className="font-mono text-[13.5px] font-bold text-[#00529B] tabular-nums shrink-0">
                  {formatVnd(item.price)}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11.5px] text-[#5B697E] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Package className="w-3.5 h-3.5" />
                    {item.stockCount} / {item.maxStock} {item.unit}
                  </span>
                  <StatusBadge variant={item.status} />
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {item.status !== "IN_STOCK" && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setAddQty(20)
                    setRestockTarget(item)
                  }}
                  className="self-end h-8 px-3 rounded-lg bg-[#F0FDFA] border border-[#00A896]/40 text-[#00A896] text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-[#00A896]/10"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nhập thêm kho</span>
                </motion.button>
              )}
            </article>
          )
        })}
      </main>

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

export function PharmacistReturnsScreen() {
  const { goBack, returns, handleReturnDecision } = useDemoApp()
  const [filter, setFilter] = useState<ReturnFilter>("PENDING")
  const [rejectTarget, setRejectTarget] = useState<ReturnRequest | null>(null)

  const counts = {
    PENDING: returns.filter((r) => r.status === "PENDING").length,
    APPROVED: returns.filter((r) => r.status === "APPROVED").length,
    REJECTED: returns.filter((r) => r.status === "REJECTED").length,
  }

  const filtered = returns.filter((r) => r.status === filter)

  return (
    <div className="flex-1 flex flex-col bg-[#F4F8FB] overflow-hidden">
      <SubHeader
        title="Yêu cầu hoàn trả"
        subtitle="Đối soát lý do & hoàn tồn kho nội bộ"
        onBack={goBack}
      />

      {/* Filter Tabs */}
      <div className="px-4 pt-3 pb-2 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
        {(
          [
            { id: "PENDING", label: `Chờ xử lý (${counts.PENDING})` },
            { id: "APPROVED", label: `Đã duyệt (${counts.APPROVED})` },
            { id: "REJECTED", label: `Từ chối (${counts.REJECTED})` },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id
          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setFilter(tab.id)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-[#00A896] text-white shadow-xs"
                  : "bg-white border border-[#E2E8F0] text-[#5B697E] hover:border-[#00A896]/40"
              }`}
            >
              {tab.label}
            </motion.button>
          )
        })}
      </div>

      <main className="flex-1 overflow-y-auto no-scrollbar px-4 py-1.5 pb-24 flex flex-col gap-3">
        {filtered.length === 0 ? (
          <div className="mt-4 bg-white rounded-[20px] border border-[#E2E8F0] p-8 text-center shadow-card">
            <p className="text-[13.5px] font-medium text-[#5B697E]">
              Chưa có yêu cầu hoàn trả nào trong mục này.
            </p>
          </div>
        ) : (
          filtered.map((ret) => (
            <article
              key={ret.id}
              className="bg-white rounded-[20px] border border-[#E2E8F0] p-4 shadow-card flex flex-col gap-3"
            >
              {/* Header */}
              <header className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono text-[12px] font-semibold text-[#00529B] tabular-nums">
                    {ret.orderCode}
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="font-mono text-[12px] font-medium text-slate-400 tabular-nums">
                    {ret.returnCode}
                  </span>
                </div>
                {ret.status === "PENDING" ? (
                  <StatusBadge variant="WARNING" label="Chờ xử lý" />
                ) : ret.status === "APPROVED" ? (
                  <StatusBadge variant="DELIVERED" label="Đã duyệt" />
                ) : (
                  <StatusBadge variant="CANCELLED" label="Từ chối" />
                )}
              </header>

              {/* Customer & Reason Block */}
              <div className="bg-[#F4F8FB] rounded-xl p-3 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 flex flex-col gap-1">
                  <h3 className="text-[14.5px] font-bold text-[#1E293B] truncate">
                    {ret.customerName}
                  </h3>
                  <p className="text-[12.5px] font-medium text-[#1E293B]">{ret.itemSummary}</p>
                  <p className="text-[12px] text-[#5B697E] leading-snug">
                    Lý do: <span className="italic">{ret.reason}</span>
                  </p>
                  <p className="text-[11.5px] text-slate-400 tabular-nums mt-0.5">
                    {ret.requestedAt} • Hoàn:{" "}
                    <strong className="font-mono text-[#00529B]">{formatVnd(ret.amount)}</strong>
                  </p>
                </div>

                {ret.evidenceImage && (
                  <img
                    src={ret.evidenceImage}
                    alt="Ảnh minh chứng hoàn trả"
                    className="w-14 h-14 rounded-lg object-cover border border-[#E2E8F0] shrink-0"
                  />
                )}
              </div>

              {/* Soft Teal Inventory Restock Strip */}
              <div className="bg-[#F0FDFA] border border-[#00A896]/20 rounded-xl px-3 py-2 flex items-center gap-2 text-[12px] font-semibold text-[#00A896]">
                <Package className="w-3.5 h-3.5 shrink-0" />
                <span>{ret.restockLabel}</span>
              </div>

              {/* Action Row (only when PENDING) */}
              {ret.status === "PENDING" && (
                <div className="flex items-center gap-2 pt-0.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setRejectTarget(ret)}
                    className="w-[35%] shrink-0 h-10 rounded-xl btn-destructive-outline text-[12.5px] font-bold cursor-pointer"
                  >
                    Từ chối
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleReturnDecision(ret.id, "APPROVED")}
                    className="flex-1 h-10 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[12.5px] font-bold transition-colors cursor-pointer"
                  >
                    Duyệt hoàn trả
                  </motion.button>
                </div>
              )}
            </article>
          ))
        )}
      </main>

      <ConfirmBottomSheet
        open={Boolean(rejectTarget)}
        title="Từ chối yêu cầu hoàn trả?"
        description={
          rejectTarget
            ? `Yêu cầu ${rejectTarget.returnCode} của đơn ${rejectTarget.orderCode} (${rejectTarget.customerName}) sẽ chuyển sang trạng thái Từ chối.`
            : ""
        }
        confirmLabel="Từ chối"
        cancelLabel="Quay lại"
        onClose={() => setRejectTarget(null)}
        onConfirm={() => {
          if (rejectTarget) {
            handleReturnDecision(rejectTarget.id, "REJECTED")
          }
          setRejectTarget(null)
        }}
      />
    </div>
  )
}

import { useState } from "react"
import {
  AlertTriangle,
  ClipboardCheck,
  Package,
  RefreshCcw,
  RotateCcw,
  Truck,
} from "lucide-react"
import { motion } from "framer-motion"
import { StatusBadge, orderStatusToBadge } from "../../components/StatusBadge"
import { TopHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import {
  INVENTORY_ITEMS,
  calcOrderSubtotal,
  formatVnd,
} from "../../mocks/demoData"

type QueueFilter = "all" | "pending" | "oos" | "returns"

export function PharmacistQueueScreen() {
  const { orders, navigate, returns } = useDemoApp()
  const [filter, setFilter] = useState<QueueFilter>("all")

  const pendingCount = orders.filter(
    (o) => o.status === "PENDING_APPROVAL" || o.status === "PENDING_CONFIRM"
  ).length
  const revisedCount = orders.filter((o) => o.status === "REVISED_PENDING").length
  const deliveringCount = orders.filter(
    (o) => o.status === "DELIVERING" || o.status === "PICKING"
  ).length
  const returnCount = returns.filter((r) => r.status === "PENDING").length

  const queueOrders = orders.filter((o) => {
    if (filter === "pending") {
      return o.status === "PENDING_APPROVAL" || o.status === "PENDING_CONFIRM"
    }
    if (filter === "oos") {
      return o.status === "OUT_OF_STOCK_BLOCKED" || o.status === "REVISED_PENDING"
    }
    if (filter === "returns") return false
    return o.status !== "CANCELLED" && o.status !== "REJECTED"
  })

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar pb-24 bg-surface">
      {/* Pharmacist Top Header */}
      <header className="bg-gradient-to-br from-primary via-primary-mid to-secondary-deep text-white px-4 pt-5 pb-10">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 shadow-sm">
              <img
                src="/assets/vnmed24-mark.png"
                alt="VNMED24"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <p className="text-[12px] text-white/85">Dược sĩ phụ trách</p>
              <h1 className="text-[19px] leading-tight font-bold">DS. Trần Thị Lan</h1>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-primary text-[11px] font-bold shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
            </span>
            Ca trực sáng
          </span>
        </div>
      </header>

      <main className="px-4 -mt-6 flex flex-col gap-4">
        {/* 2x2 Compact KPI Cards */}
        <section className="grid grid-cols-2 gap-3" aria-label="Thống kê đơn hàng">
          <div className="bg-surface-card rounded-2xl border border-outline-variant p-3 shadow-card flex items-center justify-between">
            <div>
              <p className="text-[11.5px] text-on-surface-muted">Chờ duyệt</p>
              <p className="text-[20px] font-bold text-primary tabular-nums mt-0.5">
                {pendingCount}
              </p>
            </div>
            <span className="w-9 h-9 rounded-xl bg-primary-container text-primary flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" />
            </span>
          </div>

          <div className="bg-surface-card rounded-2xl border border-outline-variant p-3 shadow-card flex items-center justify-between">
            <div>
              <p className="text-[11.5px] text-on-surface-muted">Chờ xác nhận lại</p>
              <p className="text-[20px] font-bold text-on-warning-container tabular-nums mt-0.5">
                {revisedCount}
              </p>
            </div>
            <span className="w-9 h-9 rounded-xl bg-warning-container text-on-warning-container flex items-center justify-center">
              <RefreshCcw className="w-5 h-5" />
            </span>
          </div>

          <div className="bg-surface-card rounded-2xl border border-outline-variant p-3 shadow-card flex items-center justify-between">
            <div>
              <p className="text-[11.5px] text-on-surface-muted">Đang giao</p>
              <p className="text-[20px] font-bold text-on-info-container tabular-nums mt-0.5">
                {deliveringCount}
              </p>
            </div>
            <span className="w-9 h-9 rounded-xl bg-info-container text-on-info-container flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </span>
          </div>

          <div className="bg-surface-card rounded-2xl border border-outline-variant p-3 shadow-card flex items-center justify-between">
            <div>
              <p className="text-[11.5px] text-on-surface-muted">Hoàn trả</p>
              <p className="text-[20px] font-bold text-on-error-container tabular-nums mt-0.5">
                {returnCount}
              </p>
            </div>
            <span className="w-9 h-9 rounded-xl bg-error-container text-on-error-container flex items-center justify-center">
              <RotateCcw className="w-5 h-5" />
            </span>
          </div>
        </section>

        {/* Filter Pills */}
        <section className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {(
            [
              { id: "all", label: "Tất cả" },
              { id: "pending", label: "Chờ duyệt" },
              { id: "oos", label: "Hết hàng" },
              { id: "returns", label: "Hoàn trả" },
            ] as const
          ).map((pill) => {
            const active = filter === pill.id
            return (
              <motion.button
                key={pill.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setFilter(pill.id)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
                  active
                    ? "bg-primary text-white shadow-sm"
                    : "bg-white border border-outline-variant text-on-surface"
                }`}
              >
                {pill.label}
              </motion.button>
            )
          })}
        </section>

        {/* Queue Cards */}
        {filter === "returns" ? (
          <div className="flex flex-col gap-3">
            {returns.map((ret) => (
              <div
                key={ret.id}
                className="bg-surface-card rounded-2xl border border-outline-variant p-4 shadow-card flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[12px] text-primary">{ret.orderCode}</span>
                  <StatusBadge variant="WARNING" label="Chờ xử lý hoàn trả" />
                </div>
                <p className="text-[14px] font-semibold text-on-surface">{ret.customerName}</p>
                <p className="text-[12px] text-on-surface-muted">{ret.reason}</p>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate("pharmacist-returns")}
                  className="mt-1 h-10 rounded-xl bg-primary text-white text-[13px] font-semibold cursor-pointer"
                >
                  Xem yêu cầu hoàn trả
                </motion.button>
              </div>
            ))}
          </div>
        ) : (
          <section className="flex flex-col gap-3">
            {queueOrders.map((order) => {
              const badge = orderStatusToBadge(order.status)
              const isOos = order.status === "OUT_OF_STOCK_BLOCKED"
              return (
                <article
                  key={order.id}
                  className="bg-surface-card rounded-2xl border border-outline-variant p-4 shadow-card flex flex-col gap-3"
                >
                  <header className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[12px] font-semibold text-primary tabular-nums">
                        {order.code}
                      </span>
                      <span className="text-[11.5px] text-on-surface-muted tabular-nums">
                        {order.createdAt.replace("Hôm nay, ", "")}
                      </span>
                    </div>
                    <StatusBadge
                      variant={isOos ? "WARNING" : badge.variant}
                      label={isOos ? "Cần đổi thuốc" : badge.label}
                    />
                  </header>

                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-on-surface truncate">
                        {order.customerName}
                      </p>
                      <p className="text-[12px] text-on-surface-muted truncate">
                        {order.summaryLabel}
                      </p>
                    </div>
                    <span className="font-mono text-[14px] font-bold text-on-surface tabular-nums shrink-0">
                      {formatVnd(calcOrderSubtotal(order))}
                    </span>
                  </div>

                  <footer className="pt-2.5 border-t border-outline-variant">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        if (isOos) {
                          navigate("pharmacist-consult-10", order.id)
                        } else {
                          navigate("pharmacist-approval-7", order.id)
                        }
                      }}
                      className="w-full h-10 rounded-xl bg-primary hover:bg-primary-mid text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <ClipboardCheck className="w-4 h-4" />
                      <span>Kiểm tra &amp; Duyệt</span>
                    </motion.button>
                  </footer>
                </article>
              )
            })}
          </section>
        )}
      </main>
    </div>
  )
}

export function PharmacistInventoryScreen() {
  const { goBack } = useDemoApp()
  const alertCount = INVENTORY_ITEMS.filter((i) => i.status !== "IN_STOCK").length

  return (
    <div className="flex-1 flex flex-col bg-surface overflow-hidden">
      <TopHeader
        title="Kho thuốc nội bộ"
        subtitle="Chỉ theo dõi tồn kho nhà thuốc VNMED24"
        onBack={goBack}
        rightSlot={
          <span className="px-2.5 py-1 rounded-full bg-error-container text-on-error-container text-[11px] font-bold">
            {alertCount} cảnh báo
          </span>
        }
      />

      <main className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3.5 pb-24 flex flex-col gap-3">
        <div className="bg-warning-container/70 border border-warning/35 rounded-2xl p-3 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-on-warning-container mt-0.5 shrink-0" />
          <p className="text-[12px] text-on-warning-container leading-snug">
            Có <strong>1 thuốc hết hàng</strong> (OUT_OF_STOCK) và <strong>1 thuốc sắp hết</strong>{" "}
            (LOW_STOCK) cần nhập bổ sung.
          </p>
        </div>

        {INVENTORY_ITEMS.map((item) => {
          const leftBorder =
            item.status === "OUT_OF_STOCK"
              ? "border-l-error"
              : item.status === "LOW_STOCK"
              ? "border-l-warning"
              : "border-l-success"

          return (
            <article
              key={item.id}
              className={`bg-white rounded-2xl border border-outline-variant border-l-4 ${leftBorder} p-4 shadow-card flex flex-col gap-2`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[14.5px] font-semibold text-on-surface">{item.name}</h3>
                  <p className="text-[12px] text-on-surface-muted">
                    {item.category} • {item.packaging}
                  </p>
                </div>
                <span className="font-mono text-[13.5px] font-bold text-primary tabular-nums">
                  {formatVnd(item.price)}
                </span>
              </div>

              <div className="flex items-center justify-between pt-1">
                <StatusBadge variant={item.status} />
                <span className="text-[12px] font-medium text-on-surface-muted tabular-nums inline-flex items-center gap-1">
                  <Package className="w-3.5 h-3.5" />
                  Tồn: {item.stockCount} {item.unit}
                </span>
              </div>
            </article>
          )
        })}
      </main>
    </div>
  )
}

export function PharmacistReturnsScreen() {
  const { goBack, returns, handleReturnDecision } = useDemoApp()

  return (
    <div className="flex-1 flex flex-col bg-surface overflow-hidden">
      <TopHeader
        title="Yêu cầu hoàn trả"
        subtitle="Kiểm tra lý do & tình trạng thuốc"
        onBack={goBack}
      />

      <main className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3.5 pb-24 flex flex-col gap-3">
        {returns.map((ret) => (
          <article
            key={ret.id}
            className="bg-white rounded-2xl border border-outline-variant p-4 shadow-card flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[12px] font-semibold text-primary">
                {ret.orderCode}
              </span>
              {ret.status === "PENDING" ? (
                <StatusBadge variant="WARNING" label="Chờ duyệt" />
              ) : ret.status === "APPROVED" ? (
                <StatusBadge variant="DELIVERED" label="Đã chấp thuận" />
              ) : (
                <StatusBadge variant="CANCELLED" label="Đã từ chối" />
              )}
            </div>

            <div>
              <h3 className="text-[15px] font-bold text-on-surface">{ret.customerName}</h3>
              <p className="text-[12.5px] text-on-surface mt-0.5">{ret.itemSummary}</p>
              <p className="text-[12px] text-on-surface-muted mt-1">Lý do: {ret.reason}</p>
              <p className="text-[11.5px] text-on-surface-muted tabular-nums mt-0.5">
                {ret.requestedAt} • Hoàn dự kiến:{" "}
                <strong className="font-mono text-primary">{formatVnd(ret.amount)}</strong>
              </p>
            </div>

            {ret.status === "PENDING" && (
              <div className="flex items-center gap-2 pt-1">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleReturnDecision(ret.id, "REJECTED")}
                  className="w-[36%] h-10 rounded-xl btn-destructive-outline text-[12.5px] font-bold cursor-pointer"
                >
                  Từ chối
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleReturnDecision(ret.id, "APPROVED")}
                  className="flex-1 h-10 rounded-xl bg-primary text-white text-[12.5px] font-bold cursor-pointer"
                >
                  Chấp thuận hoàn trả
                </motion.button>
              </div>
            )}
          </article>
        ))}
      </main>
    </div>
  )
}

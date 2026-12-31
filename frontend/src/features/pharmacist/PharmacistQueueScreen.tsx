import { useEffect, useMemo, useRef, useState } from "react"
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  MessageSquareWarning,
  Package,
  PackageX,
  Plus,
  Search,
  X,
} from "lucide-react"
import { AppBottomSheet } from "../../components/AppBottomSheet"
import { RejectReasonBottomSheet } from "../../components/RejectReasonBottomSheet"
import { StatusBadge, orderStatusToBadge } from "../../components/StatusBadge"
import { TealArchBackdrop } from "../../components/TealArchBackdrop"
import { SubHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import {
  calcOrderTotal,
  formatVnd,
  getLowStockThreshold,
  getRestockPresets,
  isInventoryAlert,
  normalizeSearchText,
  sortInventoryByLowestStock,
} from "../../mocks/demoData"
import type { InventoryItem, ReturnRequest } from "../../types/pharmacy"

type QueueFilter = "all" | "pending" | "oos" | "delivering"
type ReturnFilter = "PENDING" | "APPROVED" | "REJECTED"

export function PharmacistQueueScreen() {
  const { orders, inventory, navigate, openInventoryAlerts } = useDemoApp()
  const [filter, setFilter] = useState<QueueFilter>("all")
  const [query, setQuery] = useState("")

  const pendingCount = orders.filter(
    (o) => o.status === "PENDING_APPROVAL" || o.status === "PENDING_CONFIRM"
  ).length
  const oosConsultCount = orders.filter(
    (o) => o.status === "OUT_OF_STOCK_BLOCKED" || o.status === "REVISED_PENDING"
  ).length
  const outOfStockCount = inventory.filter((i) => i.status === "OUT_OF_STOCK").length
  const lowStockCount = inventory.filter((i) => i.status === "LOW_STOCK").length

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
    <div className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden no-scrollbar pb-[calc(var(--nav-h)+var(--sab)+32px)] bg-[#F4F8FB]">
      <div className="relative min-h-full">
        {/* Flat teal arch backdrop (distinct from Profile header) */}
        <TealArchBackdrop />

        <div className="relative z-10">
          {/* Pharmacist Greeting Header */}
          <header className="app-container px-4 md:px-6 pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0">
                  <img
                    src="/assets/vnmed24-mark.png"
                    alt="VNMED24"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[11.5px] text-white/90 truncate">Dược sĩ phụ trách</p>
                  <h1 className="text-[18px] leading-tight font-bold text-white truncate">
                    DS. Trần Thị Lan
                  </h1>
                </div>
              </div>

              <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-[#00529B] text-[11px] font-semibold whitespace-nowrap">
                <span className="h-2 w-2 rounded-full bg-[#10B981] shrink-0" />
                Đang trực tuyến
              </span>
            </div>
          </header>

          {/* 2x2 Flat White KPI Cards (4-col on Tablet) */}
          <div className="app-container px-4 md:px-6 pt-4">
            <section
              className="grid grid-cols-2 md:grid-cols-4 auto-rows-fr gap-2.5 md:gap-3"
              aria-label="Thống kê hàng đợi"
            >
              <button
                type="button"
                aria-pressed={filter === "pending"}
                onClick={() => setFilter("pending")}
                className={`h-full min-h-[84px] rounded-2xl p-3 flex flex-col justify-between gap-2 text-left bg-white active:scale-[0.98] transition-[transform,border-color] duration-150 cursor-pointer border ${
                  filter === "pending"
                    ? "border-[#00529B] ring-2 ring-white/80"
                    : "border-slate-200/80 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px] leading-snug font-medium text-[#5B697E] min-w-0 flex-1 truncate">
                    Chờ duyệt
                  </p>
                  <span className="w-8 h-8 rounded-xl bg-[#EFF6FF] text-[#00529B] flex items-center justify-center shrink-0">
                    <ClipboardCheck className="w-[17px] h-[17px]" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="flex items-end justify-between gap-1.5 min-w-0">
                  <p className="text-[24px] font-bold tracking-tight text-[#00529B] tabular-nums leading-none shrink-0">
                    {pendingCount}
                  </p>
                  <span className="text-[11px] font-medium text-[#00529B] leading-tight whitespace-nowrap truncate">
                    Cần kiểm
                  </span>
                </div>
              </button>

              <button
                type="button"
                aria-pressed={filter === "oos"}
                onClick={() => setFilter("oos")}
                className={`h-full min-h-[84px] rounded-2xl p-3 flex flex-col justify-between gap-2 text-left bg-white active:scale-[0.98] transition-[transform,border-color] duration-150 cursor-pointer border ${
                  filter === "oos"
                    ? "border-[#00A896] ring-2 ring-white/80"
                    : "border-slate-200/80 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px] leading-snug font-medium text-[#5B697E] min-w-0 flex-1 truncate">
                    Tư vấn hết hàng
                  </p>
                  <span className="w-8 h-8 rounded-xl bg-[#F0FDFA] text-[#00897B] flex items-center justify-center shrink-0">
                    <MessageSquareWarning className="w-[17px] h-[17px]" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="flex items-end justify-between gap-1.5 min-w-0">
                  <p className="text-[24px] font-bold tracking-tight text-[#00897B] tabular-nums leading-none shrink-0">
                    {oosConsultCount}
                  </p>
                  <span className="text-[11px] font-medium text-[#00897B] leading-tight whitespace-nowrap truncate">
                    Ưu tiên
                  </span>
                </div>
              </button>

              <button
                type="button"
                data-testid="kpi-out-of-stock"
                onClick={() => openInventoryAlerts("out_of_stock")}
                className="h-full min-h-[84px] rounded-2xl p-3 flex flex-col justify-between gap-2 text-left bg-white border border-slate-200/80 hover:border-slate-300 active:scale-[0.98] transition-[transform,border-color] duration-150 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] leading-tight font-medium text-[#5B697E] min-w-0 flex-1">
                    Thuốc đã hết hàng
                  </p>
                  <span className="w-8 h-8 rounded-xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
                    <PackageX className="w-[17px] h-[17px]" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="flex items-end justify-between gap-1.5 min-w-0">
                  <p className="text-[24px] font-bold tracking-tight text-[#DC2626] tabular-nums leading-none shrink-0">
                    {outOfStockCount}
                  </p>
                  <span
                    className={`text-[11px] font-medium leading-tight whitespace-nowrap truncate ${
                      outOfStockCount > 0 ? "text-[#DC2626]" : "text-[#059669]"
                    }`}
                  >
                    {outOfStockCount > 0 ? "Nhập gấp ›" : "Ổn định ›"}
                  </span>
                </div>
              </button>

              <button
                type="button"
                data-testid="kpi-low-stock"
                onClick={() => openInventoryAlerts("low_stock")}
                className="h-full min-h-[84px] rounded-2xl p-3 flex flex-col justify-between gap-2 text-left bg-white border border-slate-200/80 hover:border-slate-300 active:scale-[0.98] transition-[transform,border-color] duration-150 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] leading-tight font-medium text-[#5B697E] min-w-0 flex-1">
                    Thuốc sắp hết hàng
                  </p>
                  <span className="w-8 h-8 rounded-xl bg-[#FFFBEB] text-[#B45309] flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-[17px] h-[17px]" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="flex items-end justify-between gap-1.5 min-w-0">
                  <p className="text-[24px] font-bold tracking-tight text-[#B45309] tabular-nums leading-none shrink-0">
                    {lowStockCount}
                  </p>
                  <span
                    className={`text-[11px] font-medium leading-tight whitespace-nowrap truncate ${
                      lowStockCount > 0 ? "text-[#B45309]" : "text-[#059669]"
                    }`}
                  >
                    {lowStockCount > 0 ? "Bổ sung ›" : "Ổn định ›"}
                  </span>
                </div>
              </button>
            </section>
          </div>

          <main className="app-container px-4 md:px-6 pt-3.5 flex flex-col gap-3.5">
            {/* Search Input + Quick Filter Pills */}
            <section className="bg-white rounded-2xl border border-slate-200/80 p-3 flex flex-col gap-2.5">
              <div className="relative flex items-center">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm mã đơn, tên khách..."
                  className="w-full h-10 rounded-xl bg-[#F4F8FB] border border-slate-200/80 pl-9 pr-3 text-[13px] text-[#1E293B] placeholder:text-slate-400 focus:bg-white focus:border-[#00A896] focus:outline-none focus:ring-2 focus:ring-[#00A896]/15"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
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
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setFilter(pill.id)}
                      className={`flex-1 shrink-0 px-2.5 py-1.5 rounded-full text-[11.5px] sm:text-[12px] font-semibold whitespace-nowrap text-center cursor-pointer active:scale-[0.98] transition-[transform,background-color,border-color,color] duration-150 ${
                        active
                          ? "bg-[#00A896] text-white border border-[#00A896]"
                          : "bg-[#F4F8FB] border border-slate-200/80 text-[#5B697E] hover:border-[#00A896]/40"
                      }`}
                    >
                      {pill.label}
                    </button>
                  )
                })}
              </div>
            </section>

            {/* Queue Cards */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {queueOrders.length === 0 ? (
                <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-8 text-center">
                  <p className="text-[13.5px] font-medium text-[#5B697E]">
                    Không tìm thấy đơn hàng phù hợp.
                  </p>
                </div>
              ) : (
                queueOrders.map((order) => {
                  const badge = orderStatusToBadge(order.status, "pharmacist")
                  const isOos = order.status === "OUT_OF_STOCK_BLOCKED"
                  const outItems = order.items.filter((i) => i.stockStatus === "OUT_OF_STOCK")
                  const lowItems = order.items.filter((i) => i.stockStatus === "LOW_STOCK")

                  const stockPill =
                    outItems.length > 0
                      ? {
                          label: `Hết ${outItems.length} thuốc`,
                          variant: "OUT_OF_STOCK" as const,
                        }
                      : lowItems.length > 0
                      ? {
                          label: `Thiếu ${lowItems.length} thuốc`,
                          variant: "LOW_STOCK" as const,
                        }
                      : {
                          label: "Đủ hàng",
                          variant: "IN_STOCK" as const,
                        }

                  return (
                    <article
                      key={order.id}
                      className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3"
                    >
                      {/* Top row: Code + wait time + status */}
                      <header className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono text-[12px] font-medium text-[#00529B] tabular-nums">
                            {order.code}
                          </span>
                          <span className="text-[11px] text-slate-400 tabular-nums truncate">
                            • {order.waitTimeLabel ?? order.createdAt}
                          </span>
                        </div>
                        <StatusBadge variant={badge.variant} label={badge.label} />
                      </header>

                      {/* Middle row: Customer + stock condition badge (max 2 badges/card) */}
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="min-w-0">
                          <p className="text-[15px] font-semibold text-[#1E293B] truncate">
                            {order.customerName}
                          </p>
                          <p className="text-[12px] text-[#5B697E] truncate mt-0.5">
                            {order.summaryLabel}
                          </p>
                        </div>
                        <StatusBadge variant={stockPill.variant} label={stockPill.label} />
                      </div>

                      {/* Bottom row: Total + CTA */}
                      <footer className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="text-[15px] font-bold text-[#00529B] tabular-nums">
                          {formatVnd(calcOrderTotal(order))}
                        </span>

                        {isOos ? (
                          <button
                            type="button"
                            onClick={() => navigate("pharmacist-chat-11", order.id)}
                            className="h-10 px-4 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[12.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150 shrink-0"
                          >
                            Tiếp nhận
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigate("pharmacist-approval-7", order.id)}
                            className="h-10 px-3.5 rounded-xl bg-[#00529B] hover:bg-[#004482] text-white text-[12.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150 shrink-0"
                          >
                            Kiểm tra &amp; Duyệt
                          </button>
                        )}
                      </footer>
                    </article>
                  )
                })
              )}
            </section>
          </main>
        </div>
      </div>
    </div>
  )
}

const INVENTORY_PAGE_SIZE = 10

function buildPaginationRange(current: number, total: number): (number | "...")[] {
  if (total <= 5) return Array.from({ length: total }, (_, idx) => idx + 1)
  const pages: (number | "...")[] = [1]
  if (current > 3) pages.push("...")
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let p = start; p <= end; p++) pages.push(p)
  if (current < total - 2) pages.push("...")
  pages.push(total)
  return pages
}

export function PharmacistInventoryScreen() {
  const {
    goBack,
    inventory,
    inventoryFilter,
    setInventoryFilter,
    restockInventoryItem,
  } = useDemoApp()
  const [restockTarget, setRestockTarget] = useState<InventoryItem | null>(null)
  const [addQty, setAddQty] = useState<number>(20)
  const [searchQuery, setSearchQuery] = useState("")
  const [currentPage, setCurrentPage] = useState(1)

  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const listScrollRef = useRef<HTMLElement | null>(null)

  const trimmedQuery = searchQuery.trim()
  const normalizedQuery = normalizeSearchText(trimmedQuery)
  const isAlertFilter =
    inventoryFilter === "alerts" ||
    inventoryFilter === "out_of_stock" ||
    inventoryFilter === "low_stock"

  const outCount = inventory.filter((i) => i.status === "OUT_OF_STOCK").length
  const lowCount = inventory.filter((i) => i.status === "LOW_STOCK").length
  const alertCount = outCount + lowCount

  useEffect(() => {
    setCurrentPage(1)
  }, [normalizedQuery, inventoryFilter])

  const filteredInventory = useMemo(() => {
    const base =
      inventoryFilter === "out_of_stock"
        ? inventory.filter((i) => i.status === "OUT_OF_STOCK")
        : inventoryFilter === "low_stock"
          ? inventory.filter((i) => i.status === "LOW_STOCK")
          : inventoryFilter === "alerts"
            ? inventory.filter(isInventoryAlert)
            : inventory
    const matched = !normalizedQuery
      ? base
      : base.filter((item) => {
          const nameNorm = normalizeSearchText(item.name)
          const ingredientNorm = normalizeSearchText(item.activeIngredient ?? "")
          const codeNorm = normalizeSearchText(item.code ?? "")
          const categoryNorm = normalizeSearchText(item.category)
          return (
            nameNorm.includes(normalizedQuery) ||
            ingredientNorm.includes(normalizedQuery) ||
            codeNorm.includes(normalizedQuery) ||
            categoryNorm.includes(normalizedQuery)
          )
        })
    return sortInventoryByLowestStock(matched)
  }, [inventory, inventoryFilter, normalizedQuery])

  const totalItems = filteredInventory.length
  const totalPages = Math.max(1, Math.ceil(totalItems / INVENTORY_PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const startIndex = (safePage - 1) * INVENTORY_PAGE_SIZE
  const paginatedItems = filteredInventory.slice(
    startIndex,
    startIndex + INVENTORY_PAGE_SIZE
  )
  const pageRange = buildPaginationRange(safePage, totalPages)

  const goToPage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage))
    setCurrentPage(clamped)
    listScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })
  }

  const restockPresets = restockTarget ? getRestockPresets(restockTarget.unit) : [10, 20, 50]

  const renderInventoryCard = (item: InventoryItem) => {
    const threshold = getLowStockThreshold(item.unit, item.low_stock_threshold)
    const leftBorder =
      item.status === "OUT_OF_STOCK"
        ? "border-l-[#EF4444]"
        : item.status === "LOW_STOCK"
        ? "border-l-[#D97706]"
        : "border-l-[#00A896]"
    const barColor =
      item.status === "OUT_OF_STOCK"
        ? "bg-[#EF4444]"
        : item.status === "LOW_STOCK"
        ? "bg-[#D97706]"
        : "bg-[#00A896]"
    const pct = Math.min(100, Math.round((item.stockCount / Math.max(1, item.maxStock)) * 100))

    return (
      <article
        key={item.id}
        className={`bg-white rounded-2xl border border-slate-200/80 border-l-[3px] ${leftBorder} p-4 flex flex-col gap-2.5`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              {item.code && (
                <span className="shrink-0 font-mono text-[11px] font-medium text-[#00529B] bg-[#EFF6FF] px-1.5 py-0.5 rounded tabular-nums">
                  {item.code}
                </span>
              )}
              <h3 className="text-[14.5px] font-semibold text-[#1E293B] truncate">
                {item.name}
              </h3>
            </div>
            <p className="text-[12px] text-[#5B697E] truncate mt-0.5">
              {item.activeIngredient ? `${item.activeIngredient} • ` : ""}
              {item.packaging}
            </p>
          </div>
          <span className="text-[14px] font-bold text-[#00529B] tabular-nums shrink-0">
            {formatVnd(item.price)}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#5B697E] tabular-nums">
            <span className="inline-flex items-center gap-1 min-w-0">
              <Package className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span className="truncate">
                {item.stockCount} / {item.maxStock} {item.unit} • Ngưỡng: ≤ {threshold} {item.unit}
              </span>
            </span>
            <StatusBadge variant={item.status} />
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-200 ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const presets = getRestockPresets(item.unit)
            setAddQty(presets[1])
            setRestockTarget(item)
          }}
          className="self-end h-9 px-3 rounded-xl bg-[#F0FDFA] border border-[#00A896]/40 text-[#00897B] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-[#00A896]/10 active:scale-[0.98] transition-[transform,background-color] duration-150"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>Nhập Kho Thêm</span>
        </button>
      </article>
    )
  }

  return (
    <div className="flex-1 flex flex-col bg-[#F4F8FB] overflow-hidden">
      <SubHeader
        title="Kho thuốc nội bộ"
        subtitle="Theo dõi tồn kho & nhập hàng"
        onBack={goBack}
        rightSlot={
          <button
            type="button"
            onClick={() => {
              setInventoryFilter(isAlertFilter ? "all" : "alerts")
            }}
            aria-label="Lọc nhanh danh sách cảnh báo"
            className={`px-2.5 py-1 rounded-full border text-[11px] leading-4 font-semibold whitespace-nowrap cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150 tabular-nums ${
              alertCount > 0
                ? isAlertFilter
                  ? "bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]"
                  : "bg-[#FFFBEB] border-[#FCD34D] text-[#B45309] hover:bg-[#FEF3C7]"
                : "bg-[#F0FDFA] border-[#00A896]/25 text-[#00897B]"
            }`}
          >
            {alertCount} cảnh báo
          </button>
        }
      />

      {/* Search Bar + Filter Pills */}
      <div className="shrink-0 w-full bg-white border-b border-slate-200/80">
        <div className="app-container px-4 md:px-6 pt-3 pb-2.5 flex flex-col gap-2">
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-[#00A896] absolute left-3.5 pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên thuốc, hoạt chất hoặc mã thuốc..."
              aria-label="Tìm kiếm thuốc trong kho nội bộ"
              className="w-full h-10 rounded-xl bg-[#F4F8FB] border border-slate-200/80 pl-10 pr-10 text-[13.5px] text-[#1E293B] placeholder:text-slate-400 focus:bg-white focus:border-[#00A896] focus:outline-none focus:ring-2 focus:ring-[#00A896]/15"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("")
                  searchInputRef.current?.focus()
                }}
                aria-label="Xóa từ khóa"
                className="w-7 h-7 rounded-full bg-slate-200/70 hover:bg-slate-200 text-[#5B697E] flex items-center justify-center absolute right-2 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setInventoryFilter("all")}
              aria-pressed={inventoryFilter === "all"}
              className={`shrink-0 px-3 py-1 rounded-full text-[11.5px] font-semibold whitespace-nowrap cursor-pointer tabular-nums active:scale-[0.98] transition-[transform,background-color,border-color,color] duration-150 ${
                inventoryFilter === "all"
                  ? "bg-[#00A896] text-white border border-[#00A896]"
                  : "bg-[#F4F8FB] border border-slate-200/80 text-[#5B697E] hover:border-[#00A896]/40"
              }`}
            >
              Tất cả ({inventory.length})
            </button>
            <button
              type="button"
              onClick={() => setInventoryFilter("out_of_stock")}
              aria-pressed={inventoryFilter === "out_of_stock"}
              className={`shrink-0 px-3 py-1 rounded-full text-[11.5px] font-semibold whitespace-nowrap cursor-pointer tabular-nums active:scale-[0.98] transition-[transform,background-color,border-color,color] duration-150 ${
                inventoryFilter === "out_of_stock"
                  ? "bg-[#DC2626] text-white border border-[#DC2626]"
                  : "bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] hover:bg-[#FEE2E2]"
              }`}
            >
              Thuốc đã hết hàng ({outCount})
            </button>
            <button
              type="button"
              onClick={() => setInventoryFilter("low_stock")}
              aria-pressed={inventoryFilter === "low_stock"}
              className={`shrink-0 px-3 py-1 rounded-full text-[11.5px] font-semibold whitespace-nowrap cursor-pointer tabular-nums active:scale-[0.98] transition-[transform,background-color,border-color,color] duration-150 ${
                inventoryFilter === "low_stock"
                  ? "bg-[#D97706] text-white border border-[#D97706]"
                  : "bg-[#FFFBEB] border border-[#FCD34D] text-[#B45309] hover:bg-[#FEF3C7]"
              }`}
            >
              Thuốc sắp hết hàng ({lowCount})
            </button>
          </div>
        </div>
      </div>

      <main
        ref={listScrollRef}
        className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-[calc(var(--nav-h)+var(--sab)+32px)]"
      >
        <div className="app-container px-4 md:px-6 pt-3 flex flex-col gap-3">
          {inventoryFilter === "out_of_stock" && outCount > 0 && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-2xl p-3 flex items-start gap-2">
              <PackageX className="w-4 h-4 text-[#DC2626] mt-0.5 shrink-0" strokeWidth={1.75} />
              <p className="text-[12px] text-[#DC2626] leading-snug">
                Có <strong>{outCount} thuốc đã hết hàng</strong> (tồn kho = 0) cần nhập gấp.
              </p>
            </div>
          )}

          {inventoryFilter === "low_stock" && lowCount > 0 && (
            <div className="bg-[#FFFBEB] border border-[#FCD34D] rounded-2xl p-3 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[#B45309] mt-0.5 shrink-0" strokeWidth={1.75} />
              <p className="text-[12px] text-[#B45309] leading-snug">
                Có <strong>{lowCount} thuốc sắp hết hàng</strong> (Hộp ≤ 20, Vỉ ≤ 30, Viên ≤ 100) cần nhập bổ sung.
              </p>
            </div>
          )}

          {inventoryFilter === "alerts" && alertCount > 0 && (
            <div className="bg-[#FFFBEB] border border-[#FCD34D] rounded-2xl p-3 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[#B45309] mt-0.5 shrink-0" strokeWidth={1.75} />
              <p className="text-[12px] text-[#B45309] leading-snug">
                Có <strong>{outCount} thuốc đã hết</strong> và{" "}
                <strong>{lowCount} thuốc sắp hết</strong> (Hộp ≤ 20, Vỉ ≤ 30, Viên ≤ 100) cần nhập bổ sung.
              </p>
            </div>
          )}

          {totalItems === 0 ? (
            <div className="mt-2 bg-white rounded-2xl border border-slate-200/80 p-7 text-center flex flex-col items-center gap-2.5">
              <p className="text-[14.5px] font-semibold text-[#1E293B]">
                {normalizedQuery
                  ? "Không tìm thấy thuốc phù hợp"
                  : inventoryFilter === "out_of_stock"
                  ? "Không có thuốc nào đang hết hàng"
                  : inventoryFilter === "low_stock"
                  ? "Không có thuốc nào sắp hết hàng"
                  : isAlertFilter
                  ? "Tất cả thuốc trong kho đều đạt ngưỡng an toàn"
                  : "Kho thuốc hiện chưa có sản phẩm"}
              </p>
              <p className="text-[12.5px] text-[#5B697E] max-w-[300px] leading-relaxed">
                {normalizedQuery
                  ? "Thử xóa từ khóa hoặc tìm theo hoạt chất, mã thuốc (ví dụ: Paracetamol, MED-001)."
                  : "Chuyển sang mục Tất cả để xem toàn bộ danh sách thuốc trong kho."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("")
                  setInventoryFilter("all")
                }}
                className="mt-1 h-10 px-4 rounded-xl bg-[#F0FDFA] border border-[#00A896]/35 text-[#00897B] text-[12.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
              >
                {normalizedQuery ? "Xóa từ khóa" : "Xem tất cả thuốc"}
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 shrink-0">
                {paginatedItems.map(renderInventoryCard)}
              </div>

              {/* Pagination Bar (10 items / page) */}
              <div className="mt-1 bg-white rounded-2xl border border-slate-200/80 px-3.5 py-3 flex flex-col items-center gap-2.5">
                <p className="text-[11.5px] text-[#5B697E] tabular-nums text-center">
                  Hiển thị <strong>{startIndex + 1}–{startIndex + paginatedItems.length}</strong> /{" "}
                  <strong>{totalItems}</strong> sản phẩm • Trang{" "}
                  <strong>{safePage}/{totalPages}</strong>
                </p>

                {totalPages > 1 && (
                  <nav
                    aria-label="Phân trang kho thuốc"
                    className="flex items-center justify-center gap-1.5 flex-wrap"
                  >
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => goToPage(safePage - 1)}
                      aria-label="Trang trước"
                      className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center transition-[transform,background-color,border-color] duration-150 ${
                        safePage <= 1
                          ? "bg-slate-50 border-slate-200/80 text-slate-300 cursor-not-allowed"
                          : "bg-[#F4F8FB] border-slate-200/80 text-[#1E293B] hover:border-[#00A896]/50 cursor-pointer active:scale-[0.98]"
                      }`}
                    >
                      <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
                    </button>

                    {pageRange.map((entry, idx) =>
                      entry === "..." ? (
                        <span
                          key={`ellipsis-${idx}`}
                          className="w-7 h-9 inline-flex items-center justify-center text-[12px] font-semibold text-slate-400"
                        >
                          …
                        </span>
                      ) : (
                        <button
                          key={entry}
                          type="button"
                          onClick={() => goToPage(entry)}
                          aria-label={`Trang ${entry}`}
                          aria-current={safePage === entry ? "page" : undefined}
                          className={`min-w-[36px] h-9 px-2.5 rounded-xl text-[12.5px] tabular-nums cursor-pointer active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ${
                            safePage === entry
                              ? "bg-[#00A896] text-white font-semibold border border-[#00A896]"
                              : "bg-[#F4F8FB] border border-slate-200/80 text-[#1E293B] font-medium hover:border-[#00A896]/50"
                          }`}
                        >
                          {entry}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => goToPage(safePage + 1)}
                      aria-label="Trang sau"
                      className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center transition-[transform,background-color,border-color] duration-150 ${
                        safePage >= totalPages
                          ? "bg-slate-50 border-slate-200/80 text-slate-300 cursor-not-allowed"
                          : "bg-[#F4F8FB] border-slate-200/80 text-[#1E293B] hover:border-[#00A896]/50 cursor-pointer active:scale-[0.98]"
                      }`}
                    >
                      <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </nav>
                )}
              </div>
            </>
          )}
        </div>
      </main>

      <AppBottomSheet
        open={Boolean(restockTarget)}
        onClose={() => setRestockTarget(null)}
        title="Nhập Kho Thêm"
        subtitle={
          restockTarget
            ? `${restockTarget.name} • Hiện còn ${restockTarget.stockCount} ${restockTarget.unit}`
            : undefined
        }
        heightClass="max-h-[70dvh]"
        footer={
          <button
            type="button"
            onClick={() => {
              if (restockTarget) {
                restockInventoryItem(restockTarget.id, addQty)
              }
              setRestockTarget(null)
            }}
            className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150 tabular-nums"
          >
            Xác nhận nhập +{addQty} {restockTarget?.unit ?? ""}
          </button>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-[12.5px] font-medium text-[#5B697E]">Chọn nhanh số lượng nhập:</p>
          <div className="grid grid-cols-3 gap-2">
            {restockPresets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAddQty(preset)}
                className={`h-10 rounded-xl text-[13px] font-semibold cursor-pointer tabular-nums active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ${
                  addQty === preset
                    ? "bg-[#00A896] text-white border border-[#00A896]"
                    : "bg-[#F4F8FB] border border-slate-200/80 text-[#1E293B]"
                }`}
              >
                +{preset}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1.5 mt-1">
            <span className="text-[12px] font-semibold text-[#5B697E]">Hoặc nhập số tùy chỉnh</span>
            <input
              type="number"
              min={1}
              value={addQty}
              onChange={(e) => setAddQty(Math.max(1, Number(e.target.value) || 1))}
              className="w-full h-11 rounded-xl bg-[#F4F8FB] border border-slate-200/80 px-3.5 text-[14px] font-semibold text-[#1E293B] tabular-nums focus:border-[#00A896] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A896]/15"
            />
          </label>
        </div>
      </AppBottomSheet>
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
      <div className="shrink-0 w-full">
        <div className="app-container px-4 md:px-6 pt-3 pb-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(
            [
              { id: "PENDING", label: `Chờ xử lý (${counts.PENDING})` },
              { id: "APPROVED", label: `Đã duyệt (${counts.APPROVED})` },
              { id: "REJECTED", label: `Từ chối (${counts.REJECTED})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer tabular-nums active:scale-[0.98] transition-[transform,background-color,border-color,color] duration-150 ${
                  active
                    ? "bg-[#00A896] text-white border border-[#00A896]"
                    : "bg-white border border-slate-200/80 text-[#5B697E] hover:border-[#00A896]/40"
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      <main className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-[calc(var(--nav-h)+var(--sab)+32px)]">
        <div className="app-container px-4 md:px-6 py-1.5 flex flex-col gap-3">
          {filtered.length === 0 ? (
            <div className="mt-4 md:max-w-md md:mx-auto w-full bg-white rounded-2xl border border-slate-200/80 p-8 text-center">
              <p className="text-[13.5px] font-medium text-[#5B697E]">
                Chưa có yêu cầu hoàn trả nào trong mục này.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 shrink-0">
              {filtered.map((ret) => (
                <article
                  key={ret.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3"
                >
                  {/* Header */}
                  <header className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-[12px] font-medium text-[#00529B] tabular-nums">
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
                      <h3 className="text-[14.5px] font-semibold text-[#1E293B] truncate">
                        {ret.customerName}
                      </h3>
                      <p className="text-[12.5px] font-medium text-[#1E293B]">{ret.itemSummary}</p>
                      <p className="text-[12px] text-[#5B697E] leading-snug">
                        Lý do: <span className="italic">{ret.reason}</span>
                      </p>
                      <p className="text-[11.5px] text-slate-500 tabular-nums mt-0.5">
                        {ret.requestedAt} • Hoàn:{" "}
                        <strong className="font-bold text-[#00529B]">{formatVnd(ret.amount)}</strong>
                      </p>
                    </div>

                    {ret.evidenceImage && (
                      <img
                        src={ret.evidenceImage}
                        alt="Ảnh minh chứng hoàn trả"
                        className="w-14 h-14 rounded-lg object-cover border border-slate-200/80 shrink-0"
                      />
                    )}
                  </div>

                  {/* Soft Teal Inventory Restock Strip */}
                  <div className="bg-[#F0FDFA] border border-[#00A896]/20 rounded-xl px-3 py-2 flex items-center gap-2 text-[12px] font-semibold text-[#00897B]">
                    <Package className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                    <span className="tabular-nums">{ret.restockLabel}</span>
                  </div>

                  {/* Rejection Reason Strip (when REJECTED) */}
                  {ret.status === "REJECTED" && ret.rejectionReason && (
                    <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3 py-2 text-[12px] leading-snug text-[#991B1B]">
                      <strong>Lý do từ chối:</strong> {ret.rejectionReason}
                      {ret.rejectedAt && (
                        <span className="text-[#DC2626]/75 tabular-nums ml-1">
                          ({ret.rejectedAt})
                        </span>
                      )}
                    </div>
                  )}

                  {/* Action Row (only when PENDING) */}
                  {ret.status === "PENDING" && (
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setRejectTarget(ret)}
                        className="w-[35%] shrink-0 h-10 rounded-xl btn-destructive-outline text-[12.5px] font-semibold cursor-pointer active:scale-[0.98]"
                      >
                        Từ chối
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReturnDecision(ret.id, "APPROVED")}
                        className="flex-1 h-10 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[12.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
                      >
                        Duyệt hoàn trả
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </main>

      <RejectReasonBottomSheet
        open={Boolean(rejectTarget)}
        title="Từ chối yêu cầu hoàn trả?"
        subtitle={
          rejectTarget
            ? `${rejectTarget.returnCode} • ${rejectTarget.orderCode} • ${rejectTarget.customerName}`
            : undefined
        }
        description={
          rejectTarget
            ? `Yêu cầu ${rejectTarget.returnCode} của đơn ${rejectTarget.orderCode} (${rejectTarget.customerName}) sẽ chuyển sang trạng thái Từ chối.`
            : undefined
        }
        quickReasons={[
          "Sản phẩm không đủ điều kiện hoàn trả",
          "Đơn/ảnh không rõ nét",
          "Sai hàm lượng/liều dùng",
          "Hết thuốc trong kho",
          "Khách yêu cầu hủy",
        ]}
        confirmLabel="Xác nhận từ chối"
        cancelLabel="Quay lại"
        onClose={() => setRejectTarget(null)}
        onConfirm={(reason) => {
          if (rejectTarget) {
            handleReturnDecision(rejectTarget.id, "REJECTED", reason)
          }
          setRejectTarget(null)
        }}
      />
    </div>
  )
}

import type { OrderStatus, StockStatus } from "../types/pharmacy"

export type BadgeVariant =
  | "IN_STOCK"
  | "LOW_STOCK"
  | "OUT_OF_STOCK"
  | "SUBSTITUTED"
  | "DELIVERING"
  | "PENDING"
  | "WARNING"
  | "DELIVERED"
  | "CANCELLED"

const BADGE_MAP: Record<BadgeVariant, { label: string; className: string }> = {
  IN_STOCK: {
    label: "Còn hàng",
    className: "bg-success-container text-on-success-container border-success/30",
  },
  LOW_STOCK: {
    label: "Sắp hết",
    className: "bg-warning-container text-on-warning-container border-warning/35",
  },
  OUT_OF_STOCK: {
    label: "Hết hàng",
    className: "bg-error-container text-on-error-container border-error/30",
  },
  SUBSTITUTED: {
    label: "Đã đổi thuốc",
    className: "bg-secondary-container text-on-secondary-container border-secondary/35",
  },
  DELIVERING: {
    label: "Đang giao",
    className: "bg-primary-container text-primary border-primary/25",
  },
  PENDING: {
    label: "Chờ duyệt",
    className: "bg-pending-container text-pending border-slate-300",
  },
  WARNING: {
    label: "Chờ xác nhận",
    className: "bg-warning-container text-on-warning-container border-warning/35",
  },
  DELIVERED: {
    label: "Đã giao",
    className: "bg-success-container text-on-success-container border-success/30",
  },
  CANCELLED: {
    label: "Đã hủy",
    className: "bg-error-container text-on-error-container border-error/30",
  },
}

export function stockStatusToVariant(status: StockStatus): BadgeVariant {
  return status
}

export function orderStatusToBadge(status: OrderStatus): { variant: BadgeVariant; label: string } {
  switch (status) {
    case "PENDING_CONFIRM":
      return { variant: "WARNING", label: "Chờ xác nhận" }
    case "OUT_OF_STOCK_BLOCKED":
      return { variant: "OUT_OF_STOCK", label: "Hết hàng" }
    case "PENDING_APPROVAL":
      return { variant: "PENDING", label: "Chờ duyệt" }
    case "REVISED_PENDING":
      return { variant: "SUBSTITUTED", label: "Đơn mới chờ chốt" }
    case "PICKING":
      return { variant: "DELIVERING", label: "Đang lấy hàng" }
    case "DELIVERING":
      return { variant: "DELIVERING", label: "Đang giao" }
    case "DELIVERED":
      return { variant: "DELIVERED", label: "Đã giao" }
    case "CANCELLED":
      return { variant: "CANCELLED", label: "Đã hủy" }
    case "REJECTED":
      return { variant: "CANCELLED", label: "Đã từ chối" }
  }
}

export function StatusBadge({
  variant,
  label,
  className = "",
}: {
  variant: BadgeVariant
  label?: string
  className?: string
}) {
  const cfg = BADGE_MAP[variant]
  return (
    <span
      role="status"
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] leading-4 font-semibold whitespace-nowrap ${cfg.className} ${className}`}
    >
      {label ?? cfg.label}
    </span>
  )
}

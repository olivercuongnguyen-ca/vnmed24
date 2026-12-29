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
    className: "bg-[#ECFDF5] text-[#059669] border-[#059669]/20",
  },
  LOW_STOCK: {
    label: "Sắp hết",
    className: "bg-[#FFFBEB] text-[#D97706] border-[#D97706]/25",
  },
  OUT_OF_STOCK: {
    label: "Hết hàng",
    className: "bg-[#FEF2F2] text-[#DC2626] border-[#DC2626]/20",
  },
  SUBSTITUTED: {
    label: "Đã đổi thuốc",
    className: "bg-[#F0FDFA] text-[#00A896] border-[#00A896]/25",
  },
  DELIVERING: {
    label: "Đang giao",
    className: "bg-[#EFF6FF] text-[#00529B] border-[#00529B]/20",
  },
  PENDING: {
    label: "Chờ duyệt",
    className: "bg-[#FFFBEB] text-[#D97706] border-[#D97706]/25",
  },
  WARNING: {
    label: "Chờ xác nhận",
    className: "bg-[#FFFBEB] text-[#D97706] border-[#D97706]/25",
  },
  DELIVERED: {
    label: "Đã giao",
    className: "bg-[#ECFDF5] text-[#059669] border-[#059669]/20",
  },
  CANCELLED: {
    label: "Đã hủy",
    className: "bg-[#FEF2F2] text-[#DC2626] border-[#DC2626]/20",
  },
}

export function stockStatusToVariant(status: StockStatus): BadgeVariant {
  return status
}

export function orderStatusLeftBorder(status: OrderStatus): string {
  switch (status) {
    case "DELIVERING":
    case "PICKING":
    case "REVISED_PENDING":
      return "border-l-[#00A896]"
    case "DELIVERED":
      return "border-l-[#059669]"
    case "OUT_OF_STOCK_BLOCKED":
    case "CANCELLED":
    case "REJECTED":
      return "border-l-[#F87171]"
    default:
      return "border-l-[#F59E0B]"
  }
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
      return { variant: "WARNING", label: "Đang chuẩn bị" }
    case "DELIVERING":
      return { variant: "DELIVERING", label: "Đang giao" }
    case "DELIVERED":
      return { variant: "DELIVERED", label: "Đã giao" }
    case "CANCELLED":
      return { variant: "CANCELLED", label: "Đã hủy" }
    case "REJECTED":
      return { variant: "CANCELLED", label: "Từ chối" }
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

import type { OrderStatus, StockStatus } from "../types/pharmacy"

export type BadgeVariant =
  | "IN_STOCK"
  | "LOW_STOCK"
  | "OUT_OF_STOCK"
  | "SUBSTITUTED"
  | "DELIVERING"
  | "PENDING"
  | "PHARMACIST_PENDING"
  | "WARNING"
  | "DELIVERED"
  | "CANCELLED"

const BADGE_MAP: Record<BadgeVariant, { label: string; className: string }> = {
  IN_STOCK: {
    label: "Còn hàng",
    className: "bg-[#F0FDFA] text-[#00897B] border-[#00A896]/25",
  },
  LOW_STOCK: {
    label: "Sắp hết",
    className: "bg-[#FFFBEB] text-[#B45309] border-[#FCD34D]",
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
  PHARMACIST_PENDING: {
    label: "Chờ dược sĩ duyệt",
    className: "bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]",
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
      return "border-l-[#0077B6]"
    case "PENDING_APPROVAL":
      return "border-l-[#6366F1]"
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

export function orderStatusCardInteractive(status: OrderStatus): string {
  switch (status) {
    case "DELIVERING":
      return "hover:bg-[#EFF6FF] hover:border-[#0077B6]/55 hover:border-l-[#00529B] active:bg-[#DBEAFE]/80 active:border-[#00529B] active:border-l-[#00529B] focus-visible:outline-none focus-visible:bg-[#EFF6FF] focus-visible:border-[#00529B] focus-visible:border-l-[#00529B] focus-visible:ring-2 focus-visible:ring-[#00529B]/25"
    case "PENDING_APPROVAL":
      return "hover:bg-[#EEF2FF] hover:border-[#6366F1]/55 hover:border-l-[#4338CA] active:bg-[#E0E7FF]/80 active:border-[#4338CA] active:border-l-[#4338CA] focus-visible:outline-none focus-visible:bg-[#EEF2FF] focus-visible:border-[#4338CA] focus-visible:border-l-[#4338CA] focus-visible:ring-2 focus-visible:ring-[#6366F1]/25"
    case "REVISED_PENDING":
      return "hover:bg-[#F0FDFA] hover:border-[#00A896]/60 hover:border-l-[#00897B] active:bg-[#CCFBF1]/70 active:border-[#00897B] active:border-l-[#00897B] focus-visible:outline-none focus-visible:bg-[#F0FDFA] focus-visible:border-[#00897B] focus-visible:border-l-[#00897B] focus-visible:ring-2 focus-visible:ring-[#00A896]/30"
    case "DELIVERED":
      return "hover:bg-[#ECFDF5] hover:border-[#059669]/55 hover:border-l-[#047857] active:bg-[#D1FAE5]/75 active:border-[#059669] active:border-l-[#047857] focus-visible:outline-none focus-visible:bg-[#ECFDF5] focus-visible:border-[#059669] focus-visible:border-l-[#047857] focus-visible:ring-2 focus-visible:ring-[#059669]/25"
    case "OUT_OF_STOCK_BLOCKED":
    case "CANCELLED":
    case "REJECTED":
      return "hover:bg-[#FEF2F2] hover:border-[#EF4444]/70 hover:border-l-[#DC2626] active:bg-[#FEE2E2]/85 active:border-[#EF4444] active:border-l-[#DC2626] focus-visible:outline-none focus-visible:bg-[#FEF2F2] focus-visible:border-[#EF4444] focus-visible:border-l-[#DC2626] focus-visible:ring-2 focus-visible:ring-[#EF4444]/25"
    default:
      return "hover:bg-[#FFFBEB] hover:border-[#F59E0B]/65 hover:border-l-[#D97706] active:bg-[#FEF3C7]/75 active:border-[#D97706] active:border-l-[#D97706] focus-visible:outline-none focus-visible:bg-[#FFFBEB] focus-visible:border-[#D97706] focus-visible:border-l-[#D97706] focus-visible:ring-2 focus-visible:ring-[#F59E0B]/30"
  }
}

export function orderStatusToBadge(status: OrderStatus): { variant: BadgeVariant; label: string } {
  switch (status) {
    case "PENDING_CONFIRM":
      return { variant: "WARNING", label: "Chờ bạn duyệt mua" }
    case "OUT_OF_STOCK_BLOCKED":
      return { variant: "OUT_OF_STOCK", label: "Hết hàng" }
    case "PENDING_APPROVAL":
      return { variant: "PHARMACIST_PENDING", label: "Chờ dược sĩ duyệt" }
    case "REVISED_PENDING":
      return { variant: "SUBSTITUTED", label: "Chờ bạn chốt đơn mới" }
    case "PICKING":
      return { variant: "SUBSTITUTED", label: "Đang chuẩn bị" }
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

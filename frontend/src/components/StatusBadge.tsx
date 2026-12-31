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
  | "NEUTRAL"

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
    className: "bg-[#F0FDFA] text-[#00897B] border-[#00A896]/25",
  },
  DELIVERING: {
    label: "Đang giao",
    className: "bg-[#EFF6FF] text-[#00529B] border-[#00529B]/20",
  },
  PENDING: {
    label: "Chờ duyệt",
    className: "bg-[#FFFBEB] text-[#B45309] border-[#D97706]/25",
  },
  PHARMACIST_PENDING: {
    label: "Chờ dược sĩ duyệt",
    className: "bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]",
  },
  WARNING: {
    label: "Chờ xác nhận",
    className: "bg-[#FFFBEB] text-[#B45309] border-[#D97706]/25",
  },
  DELIVERED: {
    label: "Đã giao",
    className: "bg-[#ECFDF5] text-[#059669] border-[#059669]/20",
  },
  CANCELLED: {
    label: "Đã hủy",
    className: "bg-[#FEF2F2] text-[#DC2626] border-[#DC2626]/20",
  },
  NEUTRAL: {
    label: "Đã đóng",
    className: "bg-slate-100 text-slate-600 border-slate-200/80",
  },
}

export function stockStatusToVariant(status: StockStatus): BadgeVariant {
  return status
}

export function orderStatusLeftBorder(status: OrderStatus): string {
  switch (status) {
    case "DELIVERING":
      return "border-l-[#00529B]"
    case "PENDING_APPROVAL":
      return "border-l-[#6366F1]"
    case "REVISED_PENDING":
      return "border-l-[#00A896]"
    case "DELIVERED":
      return "border-l-[#059669]"
    case "OUT_OF_STOCK_BLOCKED":
    case "CANCELLED":
    case "REJECTED":
      return "border-l-[#EF4444]"
    default:
      return "border-l-[#D97706]"
  }
}

export function orderStatusCardInteractive(status: OrderStatus): string {
  switch (status) {
    case "DELIVERING":
      return "hover:border-slate-300/90 hover:border-l-[#00529B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00529B]/20"
    case "PENDING_APPROVAL":
      return "hover:border-slate-300/90 hover:border-l-[#4338CA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]/20"
    case "REVISED_PENDING":
      return "hover:border-slate-300/90 hover:border-l-[#00897B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A896]/25"
    case "DELIVERED":
      return "hover:border-slate-300/90 hover:border-l-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]/20"
    case "OUT_OF_STOCK_BLOCKED":
    case "CANCELLED":
    case "REJECTED":
      return "hover:border-slate-300/90 hover:border-l-[#DC2626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444]/20"
    default:
      return "hover:border-slate-300/90 hover:border-l-[#B45309] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]/25"
  }
}

export function orderStatusToBadge(
  status: OrderStatus,
  perspective: "buyer" | "pharmacist" = "buyer"
): { variant: BadgeVariant; label: string } {
  switch (status) {
    case "PENDING_CONFIRM":
      return {
        variant: "WARNING",
        label: perspective === "pharmacist" ? "Chờ khách duyệt mua" : "Chờ bạn duyệt mua",
      }
    case "OUT_OF_STOCK_BLOCKED":
      return { variant: "OUT_OF_STOCK", label: "Hết hàng" }
    case "PENDING_APPROVAL":
      return {
        variant: "PHARMACIST_PENDING",
        label: perspective === "pharmacist" ? "Cần duyệt" : "Chờ dược sĩ duyệt",
      }
    case "REVISED_PENDING":
      return {
        variant: "SUBSTITUTED",
        label: perspective === "pharmacist" ? "Chờ khách chốt đơn mới" : "Chờ bạn chốt đơn mới",
      }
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
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] leading-4 font-semibold whitespace-nowrap ${cfg.className} ${className}`}
    >
      {label ?? cfg.label}
    </span>
  )
}

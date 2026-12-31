import { useState } from "react"
import type { ReactNode } from "react"
import { ArrowLeft, Bell, CheckCheck, ChevronRight, Sparkles, Stethoscope, Truck } from "lucide-react"
import { useDemoApp } from "../context/DemoAppContext"
import type { NotificationKind } from "../types/pharmacy"
import { AppBottomSheet } from "./AppBottomSheet"
import { AppIcon } from "./AppIcon"

const NOTIF_META: Record<
  NotificationKind,
  { tag: string; iconBg: string; tagClass: string; Icon: typeof Bell }
> = {
  ai_confirm: {
    tag: "Xác nhận với AI",
    iconBg: "bg-[#FFFBEB] text-[#D97706]",
    tagClass: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
    Icon: Sparkles,
  },
  pharmacist_confirm: {
    tag: "Dược sĩ nhờ xác nhận",
    iconBg: "bg-[#F0FDFA] text-[#00897B]",
    tagClass: "bg-[#F0FDFA] text-[#00897B] border-[#99F6E4]",
    Icon: Stethoscope,
  },
  order_approved: {
    tag: "Đã duyệt đơn",
    iconBg: "bg-[#EEF2FF] text-[#4338CA]",
    tagClass: "bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]",
    Icon: Stethoscope,
  },
  delivery: {
    tag: "Giao hàng",
    iconBg: "bg-[#EFF6FF] text-[#00529B]",
    tagClass: "bg-[#EFF6FF] text-[#00529B] border-[#BFDBFE]",
    Icon: Truck,
  },
  pharmacist_task: {
    tag: "Cần xử lý",
    iconBg: "bg-[#FEF2F2] text-[#DC2626]",
    tagClass: "bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]",
    Icon: Bell,
  },
}

/**
 * Global fixed TopHeader shown on every screen after login.
 * Uses VNMED24's signature ice-blue/teal medical tint for clear brand presence.
 */
export function TopHeader() {
  const {
    role,
    navigate,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    revisedOrderSent,
  } = useDemoApp()
  const [notifOpen, setNotifOpen] = useState(false)

  const unreadNotifications = notifications.filter((n) => n.role === role && !n.read)
  const unreadCount = unreadNotifications.length

  const handleGoHome = () => {
    if (role === "pharmacist") navigate("pharmacist-queue")
    else if (role === "shipper") navigate("shipper-delivery")
    else navigate("buyer-home")
  }

  return (
    <>
      <header className="fixed top-0 left-0 -right-[2px] pt-[calc(var(--preview-status-bar-h)+var(--sat))] z-50 bg-white border-b border-slate-200/80">
        <div className="app-container h-[var(--header-h)] px-4 md:px-6 flex items-center justify-between">
          <button
            type="button"
            onClick={handleGoHome}
            aria-label="Về trang chủ VNMED24"
            className="flex items-center cursor-pointer shrink-0 active:scale-[0.98] transition-transform duration-150"
          >
            <img
              src="/assets/vnmed24-logo.png"
              alt="VNMED24"
              width={150}
              height={72}
              decoding="sync"
              className="w-[150px] h-[72px] object-contain -my-1.5 select-none [image-rendering:-webkit-optimize-contrast]"
            />
          </button>

          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            aria-label="Thông báo"
            className="relative w-10 h-10 rounded-full bg-white border border-slate-200/80 hover:bg-slate-50 flex items-center justify-center shrink-0 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            <AppIcon name="bell" size={22} />
            {unreadCount > 0 && (
              <span
                data-testid="bell-unread-badge"
                className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] leading-none font-bold tabular-nums border-2 border-white absolute -top-0.5 -right-0.5 flex items-center justify-center"
              >
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <AppBottomSheet
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Thông báo"
        subtitle={
          unreadCount > 0
            ? `Bạn có ${unreadCount} thông báo chưa đọc`
            : "Tất cả thông báo đã được đọc"
        }
        heightClass="max-h-[78dvh]"
      >
        <div className="flex flex-col gap-2.5">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllNotificationsRead(role)}
              className="self-end inline-flex items-center gap-1 text-[12px] font-semibold text-[#00897B] hover:text-[#00529B] cursor-pointer transition-colors"
            >
              <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Đánh dấu đã đọc tất cả</span>
            </button>
          )}

          {unreadNotifications.length === 0 ? (
            <div className="bg-[#F4F8FB] rounded-2xl border border-slate-200/80 p-6 flex flex-col items-center gap-2 text-center">
              <span className="w-10 h-10 rounded-full bg-[#F0FDFA] text-[#00A896] flex items-center justify-center">
                <CheckCheck className="w-5 h-5" strokeWidth={1.75} />
              </span>
              <p className="text-[13px] font-medium text-[#5B697E]">
                Không có thông báo chưa đọc nào.
              </p>
            </div>
          ) : (
            unreadNotifications.map((notif) => {
              const meta = NOTIF_META[notif.kind]
              const Icon = meta.Icon
              return (
                <button
                  key={notif.id}
                  data-testid="notification-item"
                  type="button"
                  onClick={() => {
                    markNotificationRead(notif.id)
                    setNotifOpen(false)
                    const nextScreen =
                      notif.targetScreen === "buyer-chat-9a" &&
                      notif.orderId === "order-092" &&
                      revisedOrderSent
                        ? "buyer-chat-9b"
                        : notif.targetScreen
                    navigate(nextScreen, notif.orderId)
                  }}
                  className="w-full text-left rounded-2xl border border-slate-200/80 p-3.5 flex items-start gap-3 transition-[transform,background-color,border-color] duration-150 cursor-pointer bg-[#F4F8FB] hover:border-[#00A896]/40 active:scale-[0.98]"
                >
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${meta.iconBg}`}
                  >
                    <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} />
                  </span>

                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[10.5px] leading-4 font-semibold whitespace-nowrap ${meta.tagClass}`}
                      >
                        {meta.tag}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10.5px] text-slate-400 tabular-nums">
                          {notif.time}
                        </span>
                        {!notif.read && (
                          <span className="w-2 h-2 rounded-full bg-[#DC2626]" />
                        )}
                      </div>
                    </div>

                    <p className="text-[13px] leading-snug font-semibold text-[#1E293B]">
                      {notif.title}
                    </p>
                    <p className="text-[12px] leading-relaxed text-[#5B697E]">
                      {notif.message}
                    </p>
                  </div>

                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 self-center" strokeWidth={1.75} />
                </button>
              )
            })
          )}
        </div>
      </AppBottomSheet>
    </>
  )
}

interface SubHeaderProps {
  title: string
  subtitle?: string
  subtitleMono?: boolean
  onBack?: () => void
  rightSlot?: ReactNode
  leftSlot?: ReactNode
  dark?: boolean
}

/**
 * Contextual sub-header rendered directly below the global TopHeader
 * on inner screens that need a Back button, order code, or action control.
 */
export function SubHeader({
  title,
  subtitle,
  subtitleMono = false,
  onBack,
  rightSlot,
  leftSlot,
  dark = false,
}: SubHeaderProps) {
  return (
    <div
      data-testid="screen-subheader"
      className={`shrink-0 sticky top-0 z-30 border-b ${
        dark
          ? "bg-camera-bg border-white/10 text-on-camera"
          : "bg-white border-slate-200/80 text-on-surface"
      }`}
    >
      <div className="app-container px-4 md:px-6 py-2.5 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5 min-w-0">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Quay lại"
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150 ${
              dark
                ? "bg-white/15 hover:bg-white/25 text-white"
                : "bg-[#F4F8FB] border border-slate-200/80 hover:bg-[#F0FDFA] text-[#00529B]"
            }`}
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </button>
        )}
        {leftSlot}
        <div className="min-w-0">
          <h1 className="text-[15px] leading-tight font-semibold truncate">{title}</h1>
          {subtitle && (
            <p
              className={`text-[12px] leading-snug truncate mt-0.5 ${
                subtitleMono
                  ? "font-mono text-primary font-medium tabular-nums"
                  : dark
                  ? "text-white/75"
                  : "text-on-surface-muted"
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {rightSlot && <div className="shrink-0 flex items-center gap-1.5">{rightSlot}</div>}
      </div>
    </div>
  )
}

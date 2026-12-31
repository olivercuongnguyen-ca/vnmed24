import type { ReactNode } from "react"
import { ChevronRight } from "lucide-react"

export type ProfileMenuTone = "neutral" | "primary" | "teal" | "danger"

const TONE_ICON_BOX: Record<ProfileMenuTone, string> = {
  neutral: "bg-slate-100 text-slate-600",
  primary: "bg-[#EFF6FF] text-[#00529B]",
  teal: "bg-[#F0FDFA] text-[#00897B]",
  danger: "bg-[#FEF2F2] text-[#DC2626]",
}

export function ProfileMenuGroup({
  title,
  children,
  className = "",
}: {
  title: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`shrink-0 ${className}`}>
      <h2 className="px-1 py-2 text-[12px] font-semibold uppercase tracking-wide text-[#5B697E]">
        {title}
      </h2>
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden divide-y divide-slate-100">
        {children}
      </div>
    </section>
  )
}

interface ProfileMenuRowProps {
  icon: ReactNode
  tone?: ProfileMenuTone
  title: string
  subtitle?: string
  showChevron?: boolean
  onClick: () => void
  danger?: boolean
}

export function ProfileMenuRow({
  icon,
  tone = "neutral",
  title,
  subtitle,
  showChevron = true,
  onClick,
  danger = false,
}: ProfileMenuRowProps) {
  const iconTone: ProfileMenuTone = danger ? "danger" : tone
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full h-auto min-h-fit px-4 py-3.5 flex items-center gap-3.5 text-left cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150 ${
        danger ? "bg-white hover:bg-[#FEF2F2]/60" : "bg-white hover:bg-slate-50"
      }`}
    >
      <span
        className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${TONE_ICON_BOX[iconTone]}`}
      >
        {icon}
      </span>
      <div className="flex-1 min-w-0">
        <p
          className={`text-[14.5px] leading-snug font-medium break-words ${
            danger ? "text-[#DC2626]" : "text-[#1E293B]"
          }`}
        >
          {title}
        </p>
        {subtitle && (
          <p className="text-[12px] text-[#5B697E] leading-snug break-words mt-0.5 tabular-nums">
            {subtitle}
          </p>
        )}
      </div>
      {showChevron && (
        <ChevronRight className="w-4 h-4 shrink-0 text-slate-400" strokeWidth={1.75} />
      )}
    </button>
  )
}

import { useState } from "react"
import type { ReactNode } from "react"
import {
  ArrowLeftRight,
  BadgeCheck,
  Camera,
  ChevronRight,
  FileText,
  Lock,
  MapPin,
  ShieldCheck,
  Truck,
  User,
} from "lucide-react"
import { motion } from "framer-motion"
import { AppIcon } from "../../components/AppIcon"
import { PopupModal } from "../../components/PopupModal"
import { useDemoApp } from "../../context/DemoAppContext"
import { DEMO_ACCOUNTS, PHARMACY_PICKUP_POINT } from "../../mocks/demoData"

type ProfileModal =
  | null
  | "shift"
  | "info"
  | "password"
  | "role"
  | "terms"
  | "privacy"

interface MenuRowProps {
  iconBg: string
  icon: ReactNode
  title: string
  subtitle?: string
  onClick: () => void
  isLast?: boolean
}

function MenuRow({
  iconBg,
  icon,
  title,
  subtitle,
  onClick,
  isLast = false,
}: MenuRowProps) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-left active:bg-slate-50 transition-colors cursor-pointer ${
        isLast ? "" : "border-b border-slate-100"
      }`}
    >
      <span
        style={{ backgroundColor: iconBg }}
        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
      >
        {icon}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] leading-snug font-medium text-[#1E293B] truncate">
          {title}
        </p>
        {subtitle && (
          <p className="text-[12px] text-on-surface-muted truncate mt-0.5">{subtitle}</p>
        )}
      </div>
      <ChevronRight className="w-4 h-4 text-[#94A3B8] shrink-0" />
    </motion.button>
  )
}

const SHIFT_OPTIONS = [
  { value: "Ca trực sáng", label: "Ca trực sáng (07:30 – 13:30)" },
  { value: "Ca trực chiều", label: "Ca trực chiều (13:30 – 19:30)" },
  { value: "Ca trực tối", label: "Ca trực tối (19:30 – 22:30)" },
]

export function PharmacistProfileScreen() {
  const { navigate, switchRole, logout, showToast } = useDemoApp()
  const account = DEMO_ACCOUNTS.pharmacist

  const [activeModal, setActiveModal] = useState<ProfileModal>(null)
  const [shift, setShift] = useState<string>("Ca trực sáng")
  const [altAvatar, setAltAvatar] = useState(false)
  const [oldPass, setOldPass] = useState("")
  const [newPass, setNewPass] = useState("")

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F4F8FB] pb-28">
      {/* Curved Teal Brand Header + Centered Avatar */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#00A896] to-[#26A69A] rounded-b-[32px] px-4 pt-5 pb-6 flex flex-col items-center text-center shadow-[0_6px_20px_rgba(0,168,150,0.18)]">
        {/* Subtle decorative leaf & medical plus shapes (~15% opacity) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 390 190"
          fill="none"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.15]"
        >
          <path
            d="M-12 24C28 18 58 46 54 88C14 90 -16 64 -12 24Z"
            fill="#FFFFFF"
          />
          <path
            d="M398 118C354 114 322 146 326 186C368 188 400 158 398 118Z"
            fill="#FFFFFF"
          />
          <path d="M58 134V156M47 145H69" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          <path d="M332 30V52M321 41H343" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          <circle cx="88" cy="40" r="7" stroke="#FFFFFF" strokeWidth="2.5" />
          <circle cx="308" cy="96" r="10" stroke="#FFFFFF" strokeWidth="2.5" />
        </svg>

        {/* Centered Avatar + Camera Badge */}
        <div className="relative z-10">
          <div className="w-20 h-20 rounded-full border-4 border-white shadow-md bg-[#E0F2FE] flex items-center justify-center overflow-hidden">
            {altAvatar ? (
              <span className="text-[26px] font-bold text-[#00529B]">
                {account.initials}
              </span>
            ) : (
              <img
                src="/assets/pharmacist-avatar.png"
                alt={account.name}
                className="w-full h-full object-cover"
              />
            )}
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            onClick={() => {
              setAltAvatar((prev) => !prev)
              showToast("Đã cập nhật ảnh đại diện mẫu")
            }}
            aria-label="Đổi ảnh đại diện"
            className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white shadow border border-teal-100 flex items-center justify-center text-[#00A896] cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" strokeWidth={2.3} />
          </motion.button>
        </div>

        {/* Name, Contact Info & GPP Badge */}
        <h1 className="relative z-10 text-[18px] leading-snug font-bold text-white mt-3">
          {account.name}
        </h1>
        <p className="relative z-10 text-[13px] text-white/90 mt-0.5">
          {account.title ?? "Dược sĩ phụ trách"} • {account.account}
        </p>
        <span className="relative z-10 inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-full bg-white/20 border border-white/30 text-white text-[11px] font-semibold">
          <BadgeCheck className="w-3.5 h-3.5" />
          Chuẩn GPP
        </span>
      </section>

      {/* Group 1 — Quản lý công việc & hỗ trợ */}
      <section className="mt-3">
        <h2 className="px-4 py-2 text-[12px] font-bold uppercase tracking-wide text-on-surface-muted">
          Quản lý công việc &amp; hỗ trợ
        </h2>
        <div className="bg-white border-y border-slate-100">
          <MenuRow
            iconBg="#FEF3C7"
            icon={<AppIcon name="queue" size={20} />}
            title="Hàng đợi duyệt đơn"
            onClick={() => navigate("pharmacist-queue")}
          />
          <MenuRow
            iconBg="#CCFBF1"
            icon={<AppIcon name="chat" size={20} />}
            title="Tiếp nhận tư vấn khách hàng"
            onClick={() => navigate("pharmacist-consult-10")}
          />
          <MenuRow
            iconBg="#DBEAFE"
            icon={<MapPin className="w-[18px] h-[18px] text-[#00529B]" />}
            title="Kho nhà thuốc & ca trực"
            subtitle={`${PHARMACY_PICKUP_POINT.name} • ${shift}`}
            onClick={() => setActiveModal("shift")}
            isLast
          />
        </div>
      </section>

      {/* Group 2 — Tài khoản & Cài đặt */}
      <section className="mt-3">
        <h2 className="px-4 py-2 text-[12px] font-bold uppercase tracking-wide text-on-surface-muted">
          Tài khoản &amp; Cài đặt
        </h2>
        <div className="bg-white border-y border-slate-100">
          <MenuRow
            iconBg="#E0F2FE"
            icon={<User className="w-[18px] h-[18px] text-[#0077B6]" />}
            title="Thông tin dược sĩ"
            subtitle="Vai trò: Dược sĩ duyệt • Chuẩn GPP"
            onClick={() => setActiveModal("info")}
          />
          <MenuRow
            iconBg="#CCFBF1"
            icon={<Lock className="w-[18px] h-[18px] text-[#00897B]" />}
            title="Đổi mật khẩu"
            onClick={() => setActiveModal("password")}
          />
          <MenuRow
            iconBg="#EDE9FE"
            icon={<ArrowLeftRight className="w-[18px] h-[18px] text-violet-600" />}
            title="Chuyển vai trò (Demo)"
            subtitle="Khách hàng • Shipper"
            onClick={() => setActiveModal("role")}
            isLast
          />
        </div>
      </section>

      {/* Group 3 — Điều khoản & quy định */}
      <section className="mt-3">
        <h2 className="px-4 py-2 text-[12px] font-bold uppercase tracking-wide text-on-surface-muted">
          Điều khoản &amp; quy định
        </h2>
        <div className="bg-white border-y border-slate-100">
          <MenuRow
            iconBg="#DBEAFE"
            icon={<FileText className="w-[18px] h-[18px] text-[#00529B]" />}
            title="Quy định sử dụng"
            onClick={() => setActiveModal("terms")}
          />
          <MenuRow
            iconBg="#FEE2E2"
            icon={<ShieldCheck className="w-[18px] h-[18px] text-[#EF4444]" />}
            title="Chính sách bảo mật dữ liệu y tế"
            onClick={() => setActiveModal("privacy")}
            isLast
          />
        </div>
      </section>

      {/* Logout Button (Destructive Outline, text only, no icon) */}
      <div className="px-4 pt-5">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={logout}
          className="w-full h-12 rounded-xl btn-destructive-outline text-[14px] font-bold cursor-pointer"
        >
          Đăng xuất
        </motion.button>
      </div>

      {/* Popup: Kho nhà thuốc & ca trực */}
      <PopupModal
        open={activeModal === "shift"}
        onClose={() => setActiveModal(null)}
        title="Kho nhà thuốc & ca trực"
        subtitle="Thông tin kho nội bộ và chọn nhanh ca trực (Demo)"
      >
        <div className="flex flex-col gap-3">
          <div className="bg-surface rounded-2xl border border-outline-variant p-3.5 text-[13px] flex flex-col gap-1.5">
            <p className="font-bold text-on-surface">{PHARMACY_PICKUP_POINT.name}</p>
            <p className="text-on-surface-muted leading-snug">{PHARMACY_PICKUP_POINT.address}</p>
            <p className="text-on-surface-muted font-mono tabular-nums">
              Hotline: {PHARMACY_PICKUP_POINT.phone}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            {SHIFT_OPTIONS.map((option) => {
              const selected = shift === option.value
              return (
                <motion.button
                  key={option.value}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setShift(option.value)
                    setActiveModal(null)
                    showToast("Đã cập nhật ca trực")
                  }}
                  className={`w-full h-11 px-3.5 rounded-xl border text-[13px] font-semibold text-left transition-colors cursor-pointer ${
                    selected
                      ? "bg-[#CCFBF1] border-[#00A896] text-[#006B5F]"
                      : "bg-white border-outline-variant text-on-surface hover:bg-slate-50"
                  }`}
                >
                  {option.label}
                </motion.button>
              )
            })}
          </div>
        </div>
      </PopupModal>

      {/* Popup: Thông tin dược sĩ */}
      <PopupModal
        open={activeModal === "info"}
        onClose={() => setActiveModal(null)}
        title="Thông tin dược sĩ"
        footer={
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveModal(null)}
            className="w-full h-11 rounded-xl bg-surface border border-outline-variant text-on-surface text-[13.5px] font-semibold hover:bg-slate-100 cursor-pointer"
          >
            Đóng
          </motion.button>
        }
      >
        <div className="bg-surface rounded-2xl border border-outline-variant p-4 flex flex-col gap-3 text-[13.5px]">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant">
            <span className="text-on-surface-muted">Họ và tên</span>
            <span className="font-semibold text-on-surface">{account.name}</span>
          </div>
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant">
            <span className="text-on-surface-muted">Chức danh</span>
            <span className="font-semibold text-on-surface">
              {account.title ?? "Dược sĩ phụ trách"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant">
            <span className="text-on-surface-muted">Email</span>
            <span className="font-semibold text-on-surface truncate">{account.account}</span>
          </div>
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant">
            <span className="text-on-surface-muted">Ca trực</span>
            <span className="font-semibold text-on-surface">{shift}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-on-surface-muted">Chứng nhận</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[12px] font-bold">
              <BadgeCheck className="w-3.5 h-3.5" />
              Chuẩn GPP
            </span>
          </div>
        </div>
      </PopupModal>

      {/* Popup: Đổi mật khẩu */}
      <PopupModal
        open={activeModal === "password"}
        onClose={() => setActiveModal(null)}
        title="Đổi mật khẩu"
        subtitle="Thiết lập mật khẩu mới (giả lập)"
        footer={
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setOldPass("")
              setNewPass("")
              setActiveModal(null)
              showToast("Đã cập nhật mật khẩu (Demo)")
            }}
            className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[14px] font-bold cursor-pointer transition-colors"
          >
            Xác nhận đổi mật khẩu
          </motion.button>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-semibold text-on-surface">Mật khẩu hiện tại</span>
            <input
              type="password"
              value={oldPass}
              onChange={(e) => setOldPass(e.target.value)}
              placeholder="Nhập mật khẩu hiện tại"
              className="w-full h-11 rounded-xl border border-outline-variant bg-surface px-3.5 text-[13.5px] focus:border-[#00A896] focus:outline-none focus:ring-2 focus:ring-[#00A896]/20"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-semibold text-on-surface">Mật khẩu mới</span>
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Tối thiểu 8 ký tự"
              className="w-full h-11 rounded-xl border border-outline-variant bg-surface px-3.5 text-[13.5px] focus:border-[#00A896] focus:outline-none focus:ring-2 focus:ring-[#00A896]/20"
            />
          </label>
        </div>
      </PopupModal>

      {/* Popup: Chuyển vai trò Demo */}
      <PopupModal
        open={activeModal === "role"}
        onClose={() => setActiveModal(null)}
        title="Chuyển vai trò (Demo)"
        subtitle="Chuyển nhanh để kiểm thử các luồng nghiệp vụ"
      >
        <div className="flex flex-col gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setActiveModal(null)
              switchRole("buyer")
            }}
            className="w-full h-12 px-4 rounded-xl bg-primary-container text-primary font-semibold text-[13.5px] flex items-center gap-3 cursor-pointer"
          >
            <User className="w-5 h-5" />
            <span>Khách hàng (Nguyễn Văn Minh)</span>
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setActiveModal(null)
              switchRole("shipper")
            }}
            className="w-full h-12 px-4 rounded-xl bg-secondary-container text-on-secondary-container font-semibold text-[13.5px] flex items-center gap-3 cursor-pointer"
          >
            <Truck className="w-5 h-5" />
            <span>Shipper (Phạm Văn Hùng)</span>
          </motion.button>
        </div>
      </PopupModal>

      {/* Popup: Quy định sử dụng */}
      <PopupModal
        open={activeModal === "terms"}
        onClose={() => setActiveModal(null)}
        title="Quy định sử dụng"
        footer={
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveModal(null)}
            className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13.5px] font-bold cursor-pointer transition-colors"
          >
            Đã hiểu
          </motion.button>
        }
      >
        <div className="bg-surface rounded-2xl border border-outline-variant p-4 text-[13px] leading-relaxed text-on-surface flex flex-col gap-2">
          <p>
            • Dược sĩ chịu trách nhiệm kiểm duyệt toàn bộ đơn thuốc do AI trích xuất trước khi xác nhận xuất kho nội bộ.
          </p>
          <p>
            • Khi thuốc hết hàng, việc đề xuất thuốc thay thế phải dựa trên hoạt chất tương đương và gửi đơn mới (<strong>REVISED</strong>) để khách hàng xác nhận.
          </p>
          <p>
            • Mọi tư vấn trên khung chat tuân thủ quy chuẩn chuyên môn GPP của nhà thuốc VNMED24.
          </p>
        </div>
      </PopupModal>

      {/* Popup: Chính sách bảo mật dữ liệu y tế */}
      <PopupModal
        open={activeModal === "privacy"}
        onClose={() => setActiveModal(null)}
        title="Chính sách bảo mật dữ liệu y tế"
        footer={
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveModal(null)}
            className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13.5px] font-bold cursor-pointer transition-colors"
          >
            Đã hiểu
          </motion.button>
        }
      >
        <div className="bg-surface rounded-2xl border border-outline-variant p-4 text-[13px] leading-relaxed text-on-surface flex flex-col gap-2">
          <p>
            • Ảnh đơn thuốc, hồ sơ bệnh nhân và lịch sử tư vấn phải được bảo mật chuẩn GPP, không chia sẻ ra ngoài phạm vi xử lý đơn hàng.
          </p>
          <p>
            • Phiên bản Demo UI v1.3 chạy hoàn toàn bằng dữ liệu giả lập cục bộ, không kết nối thanh toán hoặc đơn thuốc thật.
          </p>
        </div>
      </PopupModal>
    </div>
  )
}

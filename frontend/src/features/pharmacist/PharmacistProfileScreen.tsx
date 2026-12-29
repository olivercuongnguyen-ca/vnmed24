import { useState } from "react"
import type { ReactNode } from "react"
import {
  ArrowLeftRight,
  BadgeCheck,
  Camera,
  ChevronRight,
  Database,
  FileText,
  Lock,
  LogOut,
  MapPin,
  ShieldCheck,
  Truck,
  User,
  UserX,
} from "lucide-react"
import { motion } from "framer-motion"
import { AppBottomSheet } from "../../components/AppBottomSheet"
import { AppIcon } from "../../components/AppIcon"
import { useDemoApp } from "../../context/DemoAppContext"
import { DEMO_ACCOUNTS, PHARMACY_PICKUP_POINT } from "../../mocks/demoData"

type ProfileSheet =
  | null
  | "shift"
  | "info"
  | "password"
  | "role"
  | "terms"
  | "privacy"
  | "delete-data"
  | "delete-account"
  | "logout"

interface MenuRowProps {
  iconBg?: string
  iconBoxClassName?: string
  icon: ReactNode
  title: string
  titleClassName?: string
  subtitle?: string
  chevronClassName?: string
  showChevron?: boolean
  rowClassName?: string
  onClick: () => void
  isLast?: boolean
}

function MenuRow({
  iconBg,
  iconBoxClassName = "",
  icon,
  title,
  titleClassName = "font-medium text-[#1E293B]",
  subtitle,
  chevronClassName = "text-[#94A3B8]",
  showChevron = true,
  rowClassName = "bg-white hover:bg-slate-50 active:bg-slate-100",
  onClick,
  isLast = false,
}: MenuRowProps) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className={`w-full h-auto min-h-fit px-4 py-3.5 flex items-center gap-3.5 text-left transition-colors cursor-pointer ${rowClassName} ${
        isLast ? "" : "border-b border-[#F1F5F9]"
      }`}
    >
      <span
        style={iconBg ? { backgroundColor: iconBg } : undefined}
        className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${iconBoxClassName}`}
      >
        {icon}
      </span>
      <div className="flex-1 min-w-0">
        <p className={`text-[15px] leading-snug break-words ${titleClassName}`}>
          {title}
        </p>
        {subtitle && (
          <p className="text-[12px] text-on-surface-muted leading-snug break-words mt-0.5">
            {subtitle}
          </p>
        )}
      </div>
      {showChevron && <ChevronRight className={`w-4 h-4 shrink-0 ${chevronClassName}`} />}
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

  const [activeSheet, setActiveSheet] = useState<ProfileSheet>(null)
  const [shift, setShift] = useState<string>("Ca trực sáng")
  const [altAvatar, setAltAvatar] = useState(false)
  const [oldPass, setOldPass] = useState("")
  const [newPass, setNewPass] = useState("")

  return (
    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar bg-[#F4F8FB] pb-[calc(7rem+env(safe-area-inset-bottom))]">
      {/* Curved Teal Brand Header + Centered Avatar */}
      <section className="shrink-0 relative overflow-hidden bg-gradient-to-b from-[#00A896] to-[#26A69A] rounded-b-[32px] px-4 pt-5 md:pt-6 pb-6 md:pb-7 flex flex-col items-center text-center shadow-[0_6px_20px_rgba(0,168,150,0.18)]">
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

      <div className="app-container md:px-6 md:pt-4 md:grid md:grid-cols-2 md:gap-4 md:items-start">
        {/* Group 1 — Quản lý công việc & hỗ trợ */}
        <section className="shrink-0 mt-3 md:mt-0">
          <h2 className="px-4 md:px-1 py-2 text-[12px] font-bold uppercase tracking-wide text-on-surface-muted">
            Quản lý công việc &amp; hỗ trợ
          </h2>
          <div className="bg-white border-y border-slate-100 md:border md:rounded-2xl md:overflow-hidden md:shadow-card">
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
              onClick={() => setActiveSheet("shift")}
              isLast
            />
          </div>
        </section>

        {/* Group 2 — Tài khoản & Cài đặt */}
        <section className="shrink-0 mt-3 md:mt-0">
          <h2 className="px-4 md:px-1 py-2 text-[12px] font-bold uppercase tracking-wide text-on-surface-muted">
            Tài khoản &amp; Cài đặt
          </h2>
          <div className="bg-white border-y border-slate-100 md:border md:rounded-2xl md:overflow-hidden md:shadow-card">
            <MenuRow
              iconBg="#E0F2FE"
              icon={<User className="w-[18px] h-[18px] text-[#0077B6]" />}
              title="Thông tin dược sĩ"
              subtitle="Vai trò: Dược sĩ duyệt • Chuẩn GPP"
              onClick={() => setActiveSheet("info")}
            />
            <MenuRow
              iconBg="#CCFBF1"
              icon={<Lock className="w-[18px] h-[18px] text-[#00897B]" />}
              title="Đổi mật khẩu"
              onClick={() => setActiveSheet("password")}
            />
            <MenuRow
              iconBg="#EDE9FE"
              icon={<ArrowLeftRight className="w-[18px] h-[18px] text-violet-600" />}
              title="Chuyển vai trò (Demo)"
              subtitle="Khách hàng • Shipper"
              onClick={() => setActiveSheet("role")}
              isLast
            />
          </div>
        </section>

        {/* Group 3 — Điều khoản & quy định */}
        <section className="shrink-0 mt-3 md:mt-0 md:col-span-2">
          <h2 className="px-4 md:px-1 py-2 text-[12px] font-bold uppercase tracking-wide text-on-surface-muted">
            Điều khoản &amp; quy định
          </h2>
          <div className="bg-white border-y border-slate-100 md:border md:rounded-2xl md:overflow-hidden md:shadow-card">
            <MenuRow
              iconBg="#DBEAFE"
              icon={<FileText className="w-[18px] h-[18px] text-[#00529B]" />}
              title="Quy định sử dụng"
              onClick={() => setActiveSheet("terms")}
            />
            <MenuRow
              iconBg="#FEE2E2"
              icon={<ShieldCheck className="w-[18px] h-[18px] text-[#EF4444]" />}
              title="Chính sách bảo mật dữ liệu y tế"
              onClick={() => setActiveSheet("privacy")}
              isLast
            />
          </div>
        </section>

        {/* Group 4 — Quản lý dữ liệu (đồng bộ Hồ sơ Người dùng) */}
        <section className="shrink-0 mt-3 md:mt-0 md:col-span-2">
          <h2 className="px-4 md:px-1 py-2 text-[12px] font-bold uppercase tracking-wide text-on-surface-muted">
            Quản lý dữ liệu
          </h2>
          <div className="bg-white border-y border-slate-100 md:border md:rounded-2xl md:overflow-hidden md:shadow-card">
            <MenuRow
              iconBoxClassName="bg-[#FEF2F2] text-[#DC2626]"
              icon={<Database className="w-[18px] h-[18px]" />}
              title="Xóa dữ liệu cá nhân"
              titleClassName="font-medium text-[#DC2626]"
              rowClassName="bg-white hover:bg-red-50/50 active:bg-red-50/80"
              showChevron={false}
              onClick={() => setActiveSheet("delete-data")}
            />
            <MenuRow
              iconBoxClassName="bg-[#FEF2F2] text-[#DC2626]"
              icon={<UserX className="w-[18px] h-[18px]" />}
              title="Xóa tài khoản"
              titleClassName="font-medium text-[#DC2626]"
              rowClassName="bg-white hover:bg-red-50/50 active:bg-red-50/80"
              showChevron={false}
              onClick={() => setActiveSheet("delete-account")}
            />
            <MenuRow
              iconBoxClassName="bg-blue-50 text-[#00529B]"
              icon={<LogOut className="w-[18px] h-[18px]" />}
              title="Đăng xuất"
              showChevron={false}
              onClick={() => setActiveSheet("logout")}
              isLast
            />
          </div>
        </section>
      </div>

      {/* Bottom Sheet: Kho nhà thuốc & ca trực */}
      <AppBottomSheet
        open={activeSheet === "shift"}
        onClose={() => setActiveSheet(null)}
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
                    setActiveSheet(null)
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
      </AppBottomSheet>

      {/* Bottom Sheet: Thông tin dược sĩ */}
      <AppBottomSheet
        open={activeSheet === "info"}
        onClose={() => setActiveSheet(null)}
        title="Thông tin dược sĩ"
        footer={
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveSheet(null)}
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
      </AppBottomSheet>

      {/* Bottom Sheet: Đổi mật khẩu */}
      <AppBottomSheet
        open={activeSheet === "password"}
        onClose={() => setActiveSheet(null)}
        title="Đổi mật khẩu"
        subtitle="Thiết lập mật khẩu mới (giả lập)"
        footer={
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setOldPass("")
              setNewPass("")
              setActiveSheet(null)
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
      </AppBottomSheet>

      {/* Bottom Sheet: Chuyển vai trò Demo */}
      <AppBottomSheet
        open={activeSheet === "role"}
        onClose={() => setActiveSheet(null)}
        title="Chuyển vai trò (Demo)"
        subtitle="Chuyển nhanh để kiểm thử các luồng nghiệp vụ"
      >
        <div className="flex flex-col gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setActiveSheet(null)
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
              setActiveSheet(null)
              switchRole("shipper")
            }}
            className="w-full h-12 px-4 rounded-xl bg-secondary-container text-on-secondary-container font-semibold text-[13.5px] flex items-center gap-3 cursor-pointer"
          >
            <Truck className="w-5 h-5" />
            <span>Shipper (Phạm Văn Hùng)</span>
          </motion.button>
        </div>
      </AppBottomSheet>

      {/* Bottom Sheet: Quy định sử dụng */}
      <AppBottomSheet
        open={activeSheet === "terms"}
        onClose={() => setActiveSheet(null)}
        title="Quy định sử dụng"
        footer={
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveSheet(null)}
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
      </AppBottomSheet>

      {/* Bottom Sheet: Chính sách bảo mật dữ liệu y tế */}
      <AppBottomSheet
        open={activeSheet === "privacy"}
        onClose={() => setActiveSheet(null)}
        title="Chính sách bảo mật dữ liệu y tế"
        footer={
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveSheet(null)}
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
            • Phiên bản Demo UI v1.3 hiện chạy hoàn toàn bằng dữ liệu giả lập cục bộ, không kết nối thanh toán hoặc đơn thuốc thật.
          </p>
        </div>
      </AppBottomSheet>

      {/* Bottom Sheet: Xác nhận xóa dữ liệu cá nhân */}
      <AppBottomSheet
        open={activeSheet === "delete-data"}
        onClose={() => setActiveSheet(null)}
        title="Xóa dữ liệu cá nhân?"
        subtitle="Thao tác cục bộ (Demo)"
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setActiveSheet(null)}
              className="h-11 rounded-xl bg-surface border border-outline-variant text-on-surface text-[13.5px] font-semibold hover:bg-slate-100 cursor-pointer transition-colors"
            >
              Hủy
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setShift("Ca trực sáng")
                setAltAvatar(false)
                setOldPass("")
                setNewPass("")
                setActiveSheet(null)
                showToast("Đã xóa dữ liệu cá nhân cục bộ (Demo)")
              }}
              className="h-11 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[13.5px] font-bold cursor-pointer transition-colors"
            >
              Xác nhận xóa
            </motion.button>
          </div>
        }
      >
        <div className="bg-[#FEF2F2] rounded-2xl border border-[#EF4444]/30 p-4 text-[13px] leading-relaxed text-[#991B1B] flex flex-col gap-2">
          <p>
            Thao tác này sẽ xóa dữ liệu cá nhân cục bộ như tùy chỉnh ca trực, ảnh đại diện và bộ đệm phiên demo.
          </p>
          <p>
            Tài khoản Dược sĩ của bạn vẫn được giữ nguyên (chưa gọi API xóa thật).
          </p>
        </div>
      </AppBottomSheet>

      {/* Bottom Sheet: Xác nhận xóa tài khoản */}
      <AppBottomSheet
        open={activeSheet === "delete-account"}
        onClose={() => setActiveSheet(null)}
        title="Xóa tài khoản vĩnh viễn?"
        subtitle="Không thể hoàn tác"
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setActiveSheet(null)}
              className="h-11 rounded-xl bg-surface border border-outline-variant text-on-surface text-[13.5px] font-semibold hover:bg-slate-100 cursor-pointer transition-colors"
            >
              Hủy
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setActiveSheet(null)
                showToast("Đã xóa tài khoản (Demo)")
                logout()
              }}
              className="h-11 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[13.5px] font-bold cursor-pointer transition-colors"
            >
              Xóa tài khoản
            </motion.button>
          </div>
        }
      >
        <div className="bg-[#FEF2F2] rounded-2xl border border-[#EF4444]/30 p-4 text-[13px] leading-relaxed text-[#991B1B] flex flex-col gap-2">
          <p>
            Tài khoản Dược sĩ cùng toàn bộ lịch sử phiên trực và cấu hình cá nhân sẽ bị xóa vĩnh viễn và không thể khôi phục.
          </p>
          <p>
            Trên bản Demo, thao tác này sẽ mô phỏng xóa và đăng xuất khỏi phiên hiện tại.
          </p>
        </div>
      </AppBottomSheet>

      {/* Bottom Sheet: Xác nhận đăng xuất */}
      <AppBottomSheet
        open={activeSheet === "logout"}
        onClose={() => setActiveSheet(null)}
        title="Đăng xuất khỏi tài khoản?"
        subtitle={account.name}
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setActiveSheet(null)}
              className="h-11 rounded-xl bg-surface border border-outline-variant text-on-surface text-[13.5px] font-semibold hover:bg-slate-100 cursor-pointer transition-colors"
            >
              Quay lại
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setActiveSheet(null)
                logout()
              }}
              className="h-11 rounded-xl btn-destructive-outline text-[13.5px] font-bold cursor-pointer"
            >
              Đăng xuất
            </motion.button>
          </div>
        }
      >
        <p className="text-[13.5px] leading-relaxed text-[#5B697E]">
          Bạn sẽ thoát khỏi phiên làm việc Dược sĩ và quay về màn hình đăng nhập.
        </p>
      </AppBottomSheet>
    </div>
  )
}

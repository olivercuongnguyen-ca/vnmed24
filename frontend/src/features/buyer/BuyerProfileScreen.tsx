import { useState } from "react"
import type { ReactNode } from "react"
import {
  ArrowLeftRight,
  Camera,
  ChevronRight,
  Database,
  FileText,
  Lock,
  LogOut,
  MapPin,
  ShieldCheck,
  Stethoscope,
  Truck,
  User,
  UserX,
} from "lucide-react"
import { motion } from "framer-motion"
import { AppBottomSheet } from "../../components/AppBottomSheet"
import { AppIcon } from "../../components/AppIcon"
import { useDemoApp } from "../../context/DemoAppContext"
import { DEMO_ACCOUNTS } from "../../mocks/demoData"

type ProfileSheet =
  | null
  | "address"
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
          <p className="text-[12px] text-on-surface-muted leading-snug break-words mt-0.5">{subtitle}</p>
        )}
      </div>
      {showChevron && <ChevronRight className={`w-4 h-4 shrink-0 ${chevronClassName}`} />}
    </motion.button>
  )
}

export function BuyerProfileScreen() {
  const { navigate, switchRole, logout, showToast, revisedOrderSent } = useDemoApp()
  const account = DEMO_ACCOUNTS.buyer

  const [activeSheet, setActiveSheet] = useState<ProfileSheet>(null)
  const [address, setAddress] = useState("123 Nguyễn Trãi, Hà Nội")
  const [draftAddress, setDraftAddress] = useState(address)
  const [altAvatar, setAltAvatar] = useState(false)
  const [oldPass, setOldPass] = useState("")
  const [newPass, setNewPass] = useState("")

  return (
    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar bg-[#F4F8FB] pb-[calc(9.5rem+env(safe-area-inset-bottom))]">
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
              <AppIcon name="profile" size={44} />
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

        {/* Name & Contact Info */}
        <h1 className="relative z-10 text-[18px] leading-snug font-bold text-white mt-3">
          {account.name}
        </h1>
        <p className="relative z-10 text-[13px] text-white/90 tabular-nums mt-0.5">
          {account.account} • minh@vnmed24.vn
        </p>
      </section>

      <div className="app-container md:px-6 md:pt-4 md:grid md:grid-cols-2 md:gap-4 md:items-start">
        {/* Group 1 — Quản lý đơn hàng & hỗ trợ */}
        <section className="shrink-0 mt-3 md:mt-0">
          <h2 className="px-4 md:px-1 py-2 text-[12px] font-bold uppercase tracking-wide text-on-surface-muted">
            Quản lý đơn hàng &amp; hỗ trợ
          </h2>
          <div className="bg-white border-y border-slate-100 md:border md:rounded-2xl md:overflow-hidden md:shadow-card">
            <MenuRow
              iconBg="#FEF3C7"
              icon={<AppIcon name="order-clipboard" size={20} />}
              title="Đơn hàng của tôi"
              onClick={() => navigate("buyer-orders")}
            />
            <MenuRow
              iconBg="#CCFBF1"
              icon={<AppIcon name="chat" size={20} />}
              title="Chat với dược sĩ"
              onClick={() =>
                navigate(revisedOrderSent ? "buyer-chat-9b" : "buyer-chat-9a", "order-092")
              }
            />
            <MenuRow
              iconBg="#DBEAFE"
              icon={<MapPin className="w-[18px] h-[18px] text-[#00529B]" />}
              title="Địa chỉ giao hàng"
              subtitle={address}
              onClick={() => {
                setDraftAddress(address)
                setActiveSheet("address")
              }}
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
              title="Thông tin cá nhân"
              subtitle="Vai trò: Khách hàng"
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
              subtitle="Dược sĩ • Shipper"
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

        {/* Group 4 — Quản lý dữ liệu */}
        <section className="shrink-0 mt-3 md:mt-0 md:col-span-2">
          <h2 className="px-4 md:px-1 py-2 text-[12px] font-bold uppercase tracking-wide text-on-surface-muted">
            Quản lý dữ liệu
          </h2>
          <div className="bg-white border-y border-slate-100 divide-y divide-[#F1F5F9] md:border md:rounded-2xl md:overflow-hidden md:shadow-card">
            <MenuRow
              iconBoxClassName="bg-[#FEF2F2] text-[#DC2626]"
              icon={<Database className="w-[18px] h-[18px]" />}
              title="Xóa dữ liệu cá nhân"
              titleClassName="font-medium text-[#DC2626]"
              rowClassName="bg-white hover:bg-red-50/50 active:bg-red-50/80"
              showChevron={false}
              onClick={() => setActiveSheet("delete-data")}
              isLast
            />
            <MenuRow
              iconBoxClassName="bg-[#FEF2F2] text-[#DC2626]"
              icon={<UserX className="w-[18px] h-[18px]" />}
              title="Xóa tài khoản"
              titleClassName="font-medium text-[#DC2626]"
              rowClassName="bg-white hover:bg-red-50/50 active:bg-red-50/80"
              showChevron={false}
              onClick={() => setActiveSheet("delete-account")}
              isLast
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

      {/* Bottom Sheet: Địa chỉ giao hàng */}
      <AppBottomSheet
        open={activeSheet === "address"}
        onClose={() => setActiveSheet(null)}
        title="Địa chỉ giao hàng"
        subtitle="Chỉnh sửa địa chỉ nhận thuốc mặc định (Demo)"
        footer={
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              const cleaned = draftAddress.trim()
              if (cleaned) setAddress(cleaned)
              setActiveSheet(null)
              showToast("Đã cập nhật địa chỉ giao hàng")
            }}
            className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[14px] font-bold cursor-pointer transition-colors"
          >
            Lưu địa chỉ
          </motion.button>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-semibold text-on-surface">
              Địa chỉ chi tiết
            </span>
            <textarea
              rows={3}
              value={draftAddress}
              onChange={(e) => setDraftAddress(e.target.value)}
              placeholder="Số nhà, đường, phường/xã, quận/huyện..."
              className="w-full rounded-xl border border-outline-variant bg-surface p-3 text-[13.5px] text-on-surface focus:border-[#00A896] focus:outline-none focus:ring-2 focus:ring-[#00A896]/20"
            />
          </label>
        </div>
      </AppBottomSheet>

      {/* Bottom Sheet: Thông tin cá nhân */}
      <AppBottomSheet
        open={activeSheet === "info"}
        onClose={() => setActiveSheet(null)}
        title="Thông tin cá nhân"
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
            <span className="text-on-surface-muted">Số điện thoại</span>
            <span className="font-mono font-semibold text-on-surface tabular-nums">
              {account.account}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant">
            <span className="text-on-surface-muted">Email</span>
            <span className="font-semibold text-on-surface">minh@vnmed24.vn</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-on-surface-muted">Vai trò</span>
            <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[12px] font-bold">
              Khách hàng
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
              switchRole("pharmacist")
            }}
            className="w-full h-12 px-4 rounded-xl bg-primary-container text-primary font-semibold text-[13.5px] flex items-center gap-3 cursor-pointer"
          >
            <Stethoscope className="w-5 h-5" />
            <span>Dược sĩ (DS. Trần Thị Lan)</span>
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
            • VNMED24 hỗ trợ đọc đơn thuốc bằng AI và chuyển tiếp đơn đến Dược sĩ nội bộ kiểm duyệt trước khi xuất kho.
          </p>
          <p>
            • Câu trả lời từ Trợ lý AI RAG chỉ mang tính tham khảo dựa trên Dược Thư Quốc Gia VN, không thay thế chỉ định của bác sĩ.
          </p>
          <p>
            • Khách hàng có thể hủy đơn miễn phí trước khi trạng thái đơn chuyển sang <strong>Đang giao</strong>.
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
            • Ảnh đơn thuốc, lịch sử mua hàng và nội dung tư vấn với Dược sĩ được bảo mật chuẩn GPP và chỉ dùng cho mục đích xử lý đơn hàng.
          </p>
          <p>
            • Bản Demo UI v1.3 hiện chạy hoàn toàn bằng dữ liệu giả lập cục bộ trên trình duyệt, không gửi dữ liệu ra máy chủ thật.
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
                setAddress("Chưa thiết lập")
                setDraftAddress("")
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
            Thao tác này sẽ xóa dữ liệu cá nhân cục bộ như địa chỉ giao hàng đã lưu, tùy chỉnh ảnh đại diện và bộ đệm phiên demo.
          </p>
          <p>
            Tài khoản đăng nhập của bạn vẫn được giữ nguyên (chưa gọi API xóa thật).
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
            Tài khoản của bạn cùng toàn bộ lịch sử đơn thuốc, đơn hàng và tư vấn sẽ bị xóa vĩnh viễn và không thể khôi phục.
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
          Bạn sẽ thoát khỏi phiên hiện tại và quay về màn hình đăng nhập.
        </p>
      </AppBottomSheet>
    </div>
  )
}

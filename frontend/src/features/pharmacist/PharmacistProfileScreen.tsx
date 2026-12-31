import { useState } from "react"
import {
  ArrowLeftRight,
  BadgeCheck,
  Camera,
  FileText,
  Lock,
  LogOut,
  MapPin,
  ShieldCheck,
  Truck,
  User,
} from "lucide-react"
import { AppBottomSheet } from "../../components/AppBottomSheet"
import { AppIcon } from "../../components/AppIcon"
import { ProfileMenuGroup, ProfileMenuRow } from "../../components/ProfileMenuRow"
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
  | "logout"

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
    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar bg-[#F4F8FB] pb-[calc(var(--nav-h)+var(--sab)+32px)]">
      {/* Flat Teal Brand Header (Option 1A) */}
      <section className="shrink-0 bg-[#00A896] rounded-b-[24px] px-4 pt-5 md:pt-6 pb-6 flex flex-col items-center text-center">
        <div className="relative">
          <div className="w-20 h-20 rounded-full border-4 border-white bg-[#E0F2FE] flex items-center justify-center overflow-hidden">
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
          <button
            type="button"
            onClick={() => {
              setAltAvatar((prev) => !prev)
              showToast("Đã cập nhật ảnh đại diện mẫu")
            }}
            aria-label="Đổi ảnh đại diện"
            className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-[#00A896] cursor-pointer active:scale-[0.98] transition-transform duration-150"
          >
            <Camera className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>

        <h1 className="text-[18px] leading-snug font-bold text-white mt-3">
          {account.name}
        </h1>
        <p className="text-[13px] text-white/90 mt-0.5">
          {account.title ?? "Dược sĩ phụ trách"} • {account.account}
        </p>
        <span className="inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-full bg-white text-[#00897B] text-[11px] leading-4 font-semibold">
          <BadgeCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
          Chuẩn GPP
        </span>
      </section>

      <div className="app-container px-4 md:px-6 pt-3.5 flex flex-col gap-3 md:grid md:grid-cols-2 md:gap-4 md:items-start">
        {/* Group 1 */}
        <ProfileMenuGroup title="Quản lý công việc & hỗ trợ">
          <ProfileMenuRow
            tone="teal"
            icon={<AppIcon name="queue" size={20} />}
            title="Hàng đợi duyệt đơn"
            onClick={() => navigate("pharmacist-queue")}
          />
          <ProfileMenuRow
            tone="teal"
            icon={<AppIcon name="chat" size={20} />}
            title="Tiếp nhận tư vấn khách hàng"
            onClick={() => navigate("pharmacist-consult-10")}
          />
          <ProfileMenuRow
            tone="primary"
            icon={<MapPin className="w-[18px] h-[18px]" strokeWidth={1.75} />}
            title="Kho nhà thuốc & ca trực"
            subtitle={`${PHARMACY_PICKUP_POINT.name} • ${shift}`}
            onClick={() => setActiveSheet("shift")}
          />
        </ProfileMenuGroup>

        {/* Group 2 */}
        <ProfileMenuGroup title="Tài khoản & Cài đặt">
          <ProfileMenuRow
            tone="primary"
            icon={<User className="w-[18px] h-[18px]" strokeWidth={1.75} />}
            title="Thông tin dược sĩ"
            subtitle="Vai trò: Dược sĩ duyệt • Chuẩn GPP"
            onClick={() => setActiveSheet("info")}
          />
          <ProfileMenuRow
            tone="teal"
            icon={<Lock className="w-[18px] h-[18px]" strokeWidth={1.75} />}
            title="Đổi mật khẩu"
            onClick={() => setActiveSheet("password")}
          />
          <ProfileMenuRow
            tone="neutral"
            icon={<ArrowLeftRight className="w-[18px] h-[18px]" strokeWidth={1.75} />}
            title="Chuyển vai trò (Demo)"
            subtitle="Khách hàng • Shipper"
            onClick={() => setActiveSheet("role")}
          />
        </ProfileMenuGroup>

        {/* Group 3 */}
        <ProfileMenuGroup title="Điều khoản & quy định" className="md:col-span-2">
          <ProfileMenuRow
            tone="primary"
            icon={<FileText className="w-[18px] h-[18px]" strokeWidth={1.75} />}
            title="Quy định sử dụng"
            onClick={() => setActiveSheet("terms")}
          />
          <ProfileMenuRow
            tone="neutral"
            icon={<ShieldCheck className="w-[18px] h-[18px]" strokeWidth={1.75} />}
            title="Chính sách bảo mật dữ liệu y tế"
            onClick={() => setActiveSheet("privacy")}
          />
        </ProfileMenuGroup>

        {/* Group 4 */}
        <ProfileMenuGroup title="Phiên làm việc" className="md:col-span-2">
          <ProfileMenuRow
            tone="primary"
            icon={<LogOut className="w-[18px] h-[18px]" strokeWidth={1.75} />}
            title="Đăng xuất"
            showChevron={false}
            onClick={() => setActiveSheet("logout")}
          />
        </ProfileMenuGroup>
      </div>

      {/* Bottom Sheet: Kho nhà thuốc & ca trực */}
      <AppBottomSheet
        open={activeSheet === "shift"}
        onClose={() => setActiveSheet(null)}
        title="Kho nhà thuốc & ca trực"
        subtitle="Thông tin kho nội bộ và chọn nhanh ca trực (Demo)"
      >
        <div className="flex flex-col gap-3">
          <div className="bg-[#F4F8FB] rounded-2xl border border-slate-200/80 p-3.5 text-[13px] flex flex-col gap-1.5">
            <p className="font-semibold text-[#1E293B]">{PHARMACY_PICKUP_POINT.name}</p>
            <p className="text-[#5B697E] leading-snug">{PHARMACY_PICKUP_POINT.address}</p>
            <p className="text-[#5B697E] tabular-nums">
              Hotline: {PHARMACY_PICKUP_POINT.phone}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            {SHIFT_OPTIONS.map((option) => {
              const selected = shift === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setShift(option.value)
                    setActiveSheet(null)
                    showToast("Đã cập nhật ca trực")
                  }}
                  className={`w-full h-11 px-3.5 rounded-xl border text-[13px] font-semibold text-left cursor-pointer active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ${
                    selected
                      ? "bg-[#F0FDFA] border-[#00A896] text-[#00897B]"
                      : "bg-white border-slate-200/80 text-[#1E293B] hover:bg-slate-50"
                  }`}
                >
                  {option.label}
                </button>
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
          <button
            type="button"
            onClick={() => setActiveSheet(null)}
            className="w-full h-11 rounded-xl bg-[#F4F8FB] border border-slate-200/80 text-[#1E293B] text-[13.5px] font-semibold hover:bg-slate-100 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            Đóng
          </button>
        }
      >
        <div className="bg-[#F4F8FB] rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3 text-[13.5px]">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80">
            <span className="text-[#5B697E]">Họ và tên</span>
            <span className="font-semibold text-[#1E293B]">{account.name}</span>
          </div>
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80">
            <span className="text-[#5B697E]">Chức danh</span>
            <span className="font-semibold text-[#1E293B]">
              {account.title ?? "Dược sĩ phụ trách"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80">
            <span className="text-[#5B697E]">Email</span>
            <span className="font-semibold text-[#1E293B] truncate">{account.account}</span>
          </div>
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80">
            <span className="text-[#5B697E]">Ca trực</span>
            <span className="font-semibold text-[#1E293B]">{shift}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#5B697E]">Chứng nhận</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F0FDFA] text-[#00897B] border border-[#00A896]/25 text-[11px] leading-4 font-semibold">
              <BadgeCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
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
          <button
            type="button"
            onClick={() => {
              setOldPass("")
              setNewPass("")
              setActiveSheet(null)
              showToast("Đã cập nhật mật khẩu (Demo)")
            }}
            className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            Xác nhận đổi mật khẩu
          </button>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-semibold text-[#1E293B]">Mật khẩu hiện tại</span>
            <input
              type="password"
              value={oldPass}
              onChange={(e) => setOldPass(e.target.value)}
              placeholder="Nhập mật khẩu hiện tại"
              className="w-full h-11 rounded-xl border border-slate-200/80 bg-[#F4F8FB] px-3.5 text-[13.5px] focus:bg-white focus:border-[#00A896] focus:outline-none focus:ring-2 focus:ring-[#00A896]/15"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-semibold text-[#1E293B]">Mật khẩu mới</span>
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Tối thiểu 8 ký tự"
              className="w-full h-11 rounded-xl border border-slate-200/80 bg-[#F4F8FB] px-3.5 text-[13.5px] focus:bg-white focus:border-[#00A896] focus:outline-none focus:ring-2 focus:ring-[#00A896]/15"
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
          <button
            type="button"
            onClick={() => {
              setActiveSheet(null)
              switchRole("buyer")
            }}
            className="w-full h-11 px-4 rounded-xl bg-[#EFF6FF] border border-[#00529B]/15 text-[#00529B] font-semibold text-[13.5px] flex items-center gap-3 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            <User className="w-5 h-5" strokeWidth={1.75} />
            <span>Khách hàng (Nguyễn Văn Minh)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveSheet(null)
              switchRole("shipper")
            }}
            className="w-full h-11 px-4 rounded-xl bg-[#F0FDFA] border border-[#00A896]/20 text-[#00897B] font-semibold text-[13.5px] flex items-center gap-3 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            <Truck className="w-5 h-5" strokeWidth={1.75} />
            <span>Shipper (Phạm Văn Hùng)</span>
          </button>
        </div>
      </AppBottomSheet>

      {/* Bottom Sheet: Quy định sử dụng */}
      <AppBottomSheet
        open={activeSheet === "terms"}
        onClose={() => setActiveSheet(null)}
        title="Quy định sử dụng"
        footer={
          <button
            type="button"
            onClick={() => setActiveSheet(null)}
            className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            Đã hiểu
          </button>
        }
      >
        <div className="bg-[#F4F8FB] rounded-2xl border border-slate-200/80 p-4 text-[13px] leading-relaxed text-[#1E293B] flex flex-col gap-2">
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
          <button
            type="button"
            onClick={() => setActiveSheet(null)}
            className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            Đã hiểu
          </button>
        }
      >
        <div className="bg-[#F4F8FB] rounded-2xl border border-slate-200/80 p-4 text-[13px] leading-relaxed text-[#1E293B] flex flex-col gap-2">
          <p>
            • Ảnh đơn thuốc, hồ sơ bệnh nhân và lịch sử tư vấn phải được bảo mật chuẩn GPP, không chia sẻ ra ngoài phạm vi xử lý đơn hàng.
          </p>
          <p>
            • Phiên bản Demo UI v1.3 hiện chạy hoàn toàn bằng dữ liệu giả lập cục bộ, không kết nối thanh toán hoặc đơn thuốc thật.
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
            <button
              type="button"
              onClick={() => setActiveSheet(null)}
              className="h-11 rounded-xl bg-[#F4F8FB] border border-slate-200/80 text-[#1E293B] text-[13.5px] font-semibold hover:bg-slate-100 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
            >
              Quay lại
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSheet(null)
                logout()
              }}
              className="h-11 rounded-xl btn-destructive-outline text-[13.5px] font-semibold cursor-pointer active:scale-[0.98]"
            >
              Đăng xuất
            </button>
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

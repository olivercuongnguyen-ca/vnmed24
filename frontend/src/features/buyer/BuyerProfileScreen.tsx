import { useState } from "react"
import {
  ArrowLeftRight,
  Camera,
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
import { AppBottomSheet } from "../../components/AppBottomSheet"
import { AppIcon } from "../../components/AppIcon"
import { ProfileMenuGroup, ProfileMenuRow } from "../../components/ProfileMenuRow"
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

export function BuyerProfileScreen() {
  const { navigate, switchRole, logout, showToast } = useDemoApp()
  const account = DEMO_ACCOUNTS.buyer

  const [activeSheet, setActiveSheet] = useState<ProfileSheet>(null)
  const [address, setAddress] = useState("123 Nguyễn Trãi, Hà Nội")
  const [draftAddress, setDraftAddress] = useState(address)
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
              <AppIcon name="profile" size={44} />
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
        <p className="text-[13px] text-white/90 tabular-nums mt-0.5">
          {account.account} • minh@vnmed24.vn
        </p>
      </section>

      <div className="app-container px-4 md:px-6 pt-3.5 flex flex-col gap-3 md:grid md:grid-cols-2 md:gap-4 md:items-start">
        {/* Group 1 */}
        <ProfileMenuGroup title="Quản lý đơn hàng & hỗ trợ">
          <ProfileMenuRow
            tone="teal"
            icon={<AppIcon name="order-clipboard" size={20} />}
            title="Đơn hàng của tôi"
            onClick={() => navigate("buyer-orders")}
          />
          <ProfileMenuRow
            tone="teal"
            icon={<AppIcon name="chat" size={20} />}
            title="Chat với dược sĩ"
            onClick={() => navigate("buyer-chat-list")}
          />
          <ProfileMenuRow
            tone="primary"
            icon={<MapPin className="w-[18px] h-[18px]" strokeWidth={1.75} />}
            title="Địa chỉ giao hàng"
            subtitle={address}
            onClick={() => {
              setDraftAddress(address)
              setActiveSheet("address")
            }}
          />
        </ProfileMenuGroup>

        {/* Group 2 */}
        <ProfileMenuGroup title="Tài khoản & Cài đặt">
          <ProfileMenuRow
            tone="primary"
            icon={<User className="w-[18px] h-[18px]" strokeWidth={1.75} />}
            title="Thông tin cá nhân"
            subtitle="Vai trò: Khách hàng"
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
            subtitle="Dược sĩ • Shipper"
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
        <ProfileMenuGroup title="Quản lý dữ liệu" className="md:col-span-2">
          <ProfileMenuRow
            danger
            icon={<Database className="w-[18px] h-[18px]" strokeWidth={1.75} />}
            title="Xóa dữ liệu cá nhân"
            showChevron={false}
            onClick={() => setActiveSheet("delete-data")}
          />
          <ProfileMenuRow
            danger
            icon={<UserX className="w-[18px] h-[18px]" strokeWidth={1.75} />}
            title="Xóa tài khoản"
            showChevron={false}
            onClick={() => setActiveSheet("delete-account")}
          />
          <ProfileMenuRow
            tone="primary"
            icon={<LogOut className="w-[18px] h-[18px]" strokeWidth={1.75} />}
            title="Đăng xuất"
            showChevron={false}
            onClick={() => setActiveSheet("logout")}
          />
        </ProfileMenuGroup>
      </div>

      {/* Bottom Sheet: Địa chỉ giao hàng */}
      <AppBottomSheet
        open={activeSheet === "address"}
        onClose={() => setActiveSheet(null)}
        title="Địa chỉ giao hàng"
        subtitle="Chỉnh sửa địa chỉ nhận thuốc mặc định (Demo)"
        footer={
          <button
            type="button"
            onClick={() => {
              const cleaned = draftAddress.trim()
              if (cleaned) setAddress(cleaned)
              setActiveSheet(null)
              showToast("Đã cập nhật địa chỉ giao hàng")
            }}
            className="w-full h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            Lưu địa chỉ
          </button>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-semibold text-[#1E293B]">
              Địa chỉ chi tiết
            </span>
            <textarea
              rows={3}
              value={draftAddress}
              onChange={(e) => setDraftAddress(e.target.value)}
              placeholder="Số nhà, đường, phường/xã, quận/huyện..."
              className="w-full rounded-xl border border-slate-200/80 bg-[#F4F8FB] p-3 text-[13.5px] text-[#1E293B] focus:bg-white focus:border-[#00A896] focus:outline-none focus:ring-2 focus:ring-[#00A896]/15"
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
            <span className="text-[#5B697E]">Số điện thoại</span>
            <span className="font-semibold text-[#1E293B] tabular-nums">
              {account.account}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80">
            <span className="text-[#5B697E]">Email</span>
            <span className="font-semibold text-[#1E293B]">minh@vnmed24.vn</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#5B697E]">Vai trò</span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#F0FDFA] text-[#00897B] border border-[#00A896]/25 text-[11px] leading-4 font-semibold">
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
              switchRole("pharmacist")
            }}
            className="w-full h-11 px-4 rounded-xl bg-[#EFF6FF] border border-[#00529B]/15 text-[#00529B] font-semibold text-[13.5px] flex items-center gap-3 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            <Stethoscope className="w-5 h-5" strokeWidth={1.75} />
            <span>Dược sĩ (DS. Trần Thị Lan)</span>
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
            <button
              type="button"
              onClick={() => setActiveSheet(null)}
              className="h-11 rounded-xl bg-[#F4F8FB] border border-slate-200/80 text-[#1E293B] text-[13.5px] font-semibold hover:bg-slate-100 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => {
                setAddress("Chưa thiết lập")
                setDraftAddress("")
                setAltAvatar(false)
                setOldPass("")
                setNewPass("")
                setActiveSheet(null)
                showToast("Đã xóa dữ liệu cá nhân cục bộ (Demo)")
              }}
              className="h-11 rounded-xl btn-destructive-outline text-[13.5px] font-semibold cursor-pointer active:scale-[0.98]"
            >
              Xác nhận xóa
            </button>
          </div>
        }
      >
        <div className="bg-[#FEF2F2] rounded-2xl border border-[#FECACA] p-4 text-[13px] leading-relaxed text-[#991B1B] flex flex-col gap-2">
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
            <button
              type="button"
              onClick={() => setActiveSheet(null)}
              className="h-11 rounded-xl bg-[#F4F8FB] border border-slate-200/80 text-[#1E293B] text-[13.5px] font-semibold hover:bg-slate-100 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSheet(null)
                showToast("Đã xóa tài khoản (Demo)")
                logout()
              }}
              className="h-11 rounded-xl btn-destructive-outline text-[13.5px] font-semibold cursor-pointer active:scale-[0.98]"
            >
              Xóa tài khoản
            </button>
          </div>
        }
      >
        <div className="bg-[#FEF2F2] rounded-2xl border border-[#FECACA] p-4 text-[13px] leading-relaxed text-[#991B1B] flex flex-col gap-2">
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
          Bạn sẽ thoát khỏi phiên hiện tại và quay về màn hình đăng nhập.
        </p>
      </AppBottomSheet>
    </div>
  )
}

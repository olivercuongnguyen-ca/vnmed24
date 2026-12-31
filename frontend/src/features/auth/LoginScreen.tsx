import { useState } from "react"
import {
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Truck,
  User,
  Stethoscope,
} from "lucide-react"
import { useDemoApp } from "../../context/DemoAppContext"
import { DEMO_ACCOUNTS } from "../../mocks/demoData"
import type { UserRole } from "../../types/pharmacy"

const ROLE_CARDS: { role: UserRole; label: string; icon: typeof User }[] = [
  { role: "buyer", label: "Khách hàng", icon: User },
  { role: "pharmacist", label: "Dược sĩ", icon: Stethoscope },
  { role: "shipper", label: "Shipper", icon: Truck },
]

const TRUST_HIGHLIGHTS = [
  {
    title: "Đọc đơn AI tức thì",
    shortDesc: "Nhận diện toa thuốc rõ nét",
    desc: "Chụp ảnh hoặc tải PDF, trích xuất tên thuốc & liều dùng tự động.",
    icon: Sparkles,
    iconClass: "text-[#00897B] bg-[#F0FDFA]",
  },
  {
    title: "Dược sĩ duyệt 24/7",
    shortDesc: "Tư vấn 1-1 kiểm tra liều",
    desc: "Dược sĩ chuyên môn kiểm duyệt đơn và tư vấn đổi thuốc an toàn.",
    icon: Stethoscope,
    iconClass: "text-[#00529B] bg-[#EFF6FF]",
  },
  {
    title: "Kho GPP • Ship 20.000đ",
    shortDesc: "Kho nội bộ, phí cố định",
    desc: "Thuốc chính hãng từ 01 kho nội bộ chuẩn GPP, phí giao cố định.",
    icon: ShieldCheck,
    iconClass: "text-[#059669] bg-[#ECFDF5]",
  },
]

export function LoginScreen() {
  const { loginAs } = useDemoApp()
  const [selectedRole, setSelectedRole] = useState<UserRole>("buyer")
  const [account, setAccount] = useState(DEMO_ACCOUNTS.buyer.account)
  const [password, setPassword] = useState("••••••••")
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)

  const handleSelectRole = (next: UserRole) => {
    setSelectedRole(next)
    setAccount(DEMO_ACCOUNTS[next].account)
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar bg-[#F4F8FB] pt-[calc(var(--preview-status-bar-h)+var(--sat))]">
      <div className="min-h-full w-full flex flex-col justify-between md:justify-center md:items-center md:px-6 md:py-8 lg:px-8 lg:py-6">
        <div className="w-full md:flex md:flex-col md:items-center">
          {/* Mobile & iPad Portrait Header */}
          <header className="px-6 pt-8 pb-6 md:pt-0 md:pb-6 flex flex-col items-center text-center lg:hidden">
            <img
              src="/assets/vnmed24-logo.png"
              alt="VNMED24"
              width={200}
              height={96}
              decoding="sync"
              className="w-[200px] h-[96px] md:w-[216px] md:h-[102px] object-contain mb-2 select-none [image-rendering:-webkit-optimize-contrast]"
            />

            <h1 className="text-[18px] md:text-[20px] leading-snug font-bold text-[#00529B] mb-1">
              Nhà thuốc số &amp; Trợ lý AI
            </h1>
            <p className="text-[13px] md:text-[14px] leading-snug text-[#5B697E]">
              Đọc đơn thông minh • Dược sĩ kiểm duyệt 24/7
            </p>
          </header>

          {/* Adaptive Main Container */}
          <main className="relative z-20 px-4 pt-1 pb-4 w-full md:px-0 md:pt-0 md:pb-0 md:max-w-[540px] lg:max-w-[920px]">
            <div className="bg-white rounded-2xl md:rounded-3xl border border-slate-200/80 shadow-xs lg:grid lg:grid-cols-12 lg:overflow-hidden">
              {/* Left Brand & Trust Panel (lg+) */}
              <aside className="hidden lg:flex lg:col-span-5 bg-[#F0FDFA]/70 border-r border-slate-200/80 p-8 xl:p-9 flex-col justify-between">
                <div className="flex flex-col items-start gap-3">
                  <img
                    src="/assets/vnmed24-logo.png"
                    alt="VNMED24"
                    width={184}
                    height={88}
                    decoding="sync"
                    className="w-[184px] h-[88px] object-contain -ml-1.5 select-none [image-rendering:-webkit-optimize-contrast]"
                  />
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-slate-200/80 text-[#059669] text-[11px] leading-4 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                    Nhà thuốc đạt chuẩn GPP
                  </span>
                  <h1 className="text-[22px] leading-snug font-bold text-[#00529B] mt-1">
                    Nhà thuốc số &amp; Trợ lý AI
                  </h1>
                  <p className="text-[13.5px] leading-relaxed text-[#5B697E]">
                    Đọc đơn thông minh • Dược sĩ kiểm duyệt 24/7
                  </p>
                </div>

                <ul className="flex flex-col gap-3.5 my-7">
                  {TRUST_HIGHLIGHTS.map(({ title, desc, icon: Icon, iconClass }) => (
                    <li key={title} className="flex items-start gap-3">
                      <span
                        className={`w-10 h-10 rounded-xl border border-slate-200/80 flex items-center justify-center shrink-0 ${iconClass}`}
                      >
                        <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-[#1E293B] leading-snug">
                          {title}
                        </p>
                        <p className="text-[12px] text-[#5B697E] leading-relaxed mt-0.5">
                          {desc}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="pt-4 border-t border-slate-200/80 flex items-center gap-2 text-[#5B697E]">
                  <ShieldCheck className="w-4 h-4 text-[#00A896] shrink-0" strokeWidth={1.75} />
                  <p className="text-[11.5px] font-medium leading-tight">
                    Chuẩn GPP • Bảo mật dữ liệu y tế VNMED24
                  </p>
                </div>
              </aside>

              {/* Login Form Section */}
              <section className="p-6 md:p-8 lg:col-span-7 lg:p-9 flex flex-col justify-center gap-5">
                <div>
                  <h2 className="text-[22px] md:text-[24px] leading-tight font-bold text-[#1E293B]">
                    Đăng nhập
                  </h2>
                  <p className="text-[12.5px] md:text-[13.5px] text-[#5B697E] mt-1">
                    Chào mừng bạn quay lại với VNMED24
                  </p>
                </div>

                <form
                  className="flex flex-col gap-4"
                  onSubmit={(e) => {
                    e.preventDefault()
                    loginAs(selectedRole)
                  }}
                >
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[12.5px] font-semibold text-[#1E293B]">
                      Số điện thoại hoặc Email
                    </span>
                    <div className="relative flex items-center">
                      <Smartphone
                        className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 pointer-events-none"
                        strokeWidth={1.75}
                      />
                      <input
                        type="text"
                        value={account}
                        onChange={(e) => setAccount(e.target.value)}
                        placeholder="0912 345 678 hoặc email"
                        className="w-full h-11 md:h-12 rounded-xl border border-slate-200/80 bg-[#F4F8FB] pl-10 pr-4 text-[14px] text-[#1E293B] tabular-nums placeholder:text-slate-400 focus:bg-white focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-[#00529B]/15"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-[12.5px] font-semibold text-[#1E293B]">
                      Mật khẩu
                    </span>
                    <div className="relative flex items-center">
                      <Lock
                        className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 pointer-events-none"
                        strokeWidth={1.75}
                      />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        placeholder="Nhập mật khẩu"
                        className="w-full h-11 md:h-12 rounded-xl border border-slate-200/80 bg-[#F4F8FB] pl-10 pr-11 text-[14px] text-[#1E293B] placeholder:text-slate-400 focus:bg-white focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-[#00529B]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        className="absolute right-3.5 text-slate-400 hover:text-[#00529B] cursor-pointer active:scale-[0.98] transition-[transform,color] duration-150"
                      >
                        {showPassword ? (
                          <EyeOff className="w-[18px] h-[18px]" strokeWidth={1.75} />
                        ) : (
                          <Eye className="w-[18px] h-[18px]" strokeWidth={1.75} />
                        )}
                      </button>
                    </div>
                  </label>

                  <div className="flex items-center justify-between text-[12px] md:text-[12.5px] pt-0.5">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[#5B697E]">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-[#00529B] accent-[#00529B]"
                      />
                      <span>Ghi nhớ đăng nhập</span>
                    </label>
                    <span className="font-semibold text-[#00529B] hover:text-[#00A896] cursor-pointer transition-colors duration-150">
                      Quên mật khẩu?
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="w-full h-11 md:h-12 rounded-xl bg-[#00529B] hover:bg-[#004482] text-white text-[14px] font-semibold mt-1 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
                  >
                    Đăng nhập
                  </button>
                </form>

                {/* Quick 3-Role Demo Switcher */}
                <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[#5B697E]">Đăng nhập nhanh tài khoản mẫu</span>
                    <span className="font-semibold text-[#00897B]">Demo</span>
                  </div>

                  <div
                    className="grid grid-cols-3 gap-2"
                    role="radiogroup"
                    aria-label="Chọn vai trò demo"
                  >
                    {ROLE_CARDS.map(({ role, label, icon: Icon }) => {
                      const active = selectedRole === role
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => handleSelectRole(role)}
                          aria-checked={active}
                          role="radio"
                          className={`h-10 md:h-11 inline-flex items-center justify-center gap-1.5 px-2 rounded-xl border text-[11.5px] md:text-[12.5px] whitespace-nowrap cursor-pointer active:scale-[0.98] transition-[transform,background-color,border-color,color] duration-150 ${
                            active
                              ? "border-[#00529B] bg-[#EFF6FF] text-[#00529B] font-semibold"
                              : "border-slate-200/80 bg-white text-[#5B697E] hover:border-slate-300 font-medium"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" strokeWidth={1.75} />
                          <span>{label}</span>
                        </button>
                      )
                    })}
                  </div>

                  <p className="text-center text-[12px] text-[#5B697E]">
                    {DEMO_ACCOUNTS[selectedRole].hint}
                  </p>
                </div>
              </section>
            </div>

            {/* 3-Column Trust Highlights for iPad Portrait (768px - 1023px) */}
            <div className="hidden md:grid lg:hidden grid-cols-3 gap-3 mt-4">
              {TRUST_HIGHLIGHTS.map(({ title, shortDesc, icon: Icon, iconClass }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-slate-200/80 bg-white p-3.5 flex flex-col gap-2"
                >
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconClass}`}
                  >
                    <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-[#1E293B] leading-snug">
                      {title}
                    </p>
                    <p className="text-[11.5px] text-[#5B697E] leading-snug mt-0.5">
                      {shortDesc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </main>
        </div>

        {/* Footer for Mobile & iPad Portrait */}
        <footer className="px-4 pt-4 pb-[max(16px,var(--sab))] md:pt-6 flex items-center justify-center gap-1.5 text-[#5B697E] lg:hidden">
          <ShieldCheck className="w-4 h-4 text-[#00A896] shrink-0" strokeWidth={1.75} />
          <p className="text-[11.5px] md:text-[12px] leading-tight">
            Chuẩn GPP • Bảo mật dữ liệu y tế VNMED24
          </p>
        </footer>
      </div>
    </div>
  )
}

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
import { motion } from "framer-motion"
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
    iconClass: "text-secondary bg-[#F0FDFA]",
  },
  {
    title: "Dược sĩ duyệt 24/7",
    shortDesc: "Tư vấn 1-1 kiểm tra liều",
    desc: "Dược sĩ chuyên môn kiểm duyệt đơn và tư vấn đổi thuốc an toàn.",
    icon: Stethoscope,
    iconClass: "text-primary bg-[#EFF6FF]",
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
    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar bg-surface pt-[calc(var(--preview-status-bar-h)+var(--sat))] md:bg-[radial-gradient(circle_at_14%_12%,rgba(0,168,150,0.10),transparent_42%),radial-gradient(circle_at_86%_86%,rgba(0,82,155,0.09),transparent_44%),linear-gradient(180deg,#F4F9FD_0%,#EEF6FB_52%,#EDF8F6_100%)]">
      <div className="min-h-full w-full flex flex-col justify-between md:justify-center md:items-center md:px-6 md:py-8 lg:px-8 lg:py-6">
        <div className="w-full md:flex md:flex-col md:items-center">
          {/* Mobile & iPad Portrait Header (hidden on lg where left split panel displays brand) */}
          <header className="relative overflow-hidden bg-[linear-gradient(180deg,#FFFFFF_0%,#EFF6FB_100%)] md:bg-none px-6 pt-9 pb-7 md:pt-0 md:pb-6 flex flex-col items-center text-center lg:hidden">
            <svg
              className="absolute inset-0 w-full h-full opacity-[0.08] pointer-events-none md:hidden"
              viewBox="0 0 390 210"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M-20 150C60 110 135 180 220 140C295 105 345 135 410 110"
                stroke="#00529B"
                strokeWidth="1.5"
              />
              <path
                d="M-20 180C75 140 150 205 245 165C315 135 355 160 410 140"
                stroke="#00A896"
                strokeWidth="1.2"
              />
              <path d="M38 34V50M30 42H46" stroke="#00529B" strokeWidth="2" strokeLinecap="round" />
              <path d="M348 44V60M340 52H356" stroke="#00A896" strokeWidth="2" strokeLinecap="round" />
              <circle cx="325" cy="112" r="16" stroke="#00529B" strokeWidth="1.2" />
              <circle cx="62" cy="116" r="11" stroke="#00A896" strokeWidth="1.2" />
            </svg>

            <img
              src="/assets/vnmed24-logo.png"
              alt="VNMED24"
              width={208}
              height={100}
              decoding="sync"
              className="relative z-10 w-[208px] h-[100px] md:w-[220px] md:h-[104px] object-contain mb-3 select-none [image-rendering:-webkit-optimize-contrast]"
            />

            <h1 className="relative z-10 text-[18px] md:text-[21px] leading-snug font-bold text-primary mb-1">
              Nhà thuốc số &amp; Trợ lý AI
            </h1>
            <p className="relative z-10 text-[13px] md:text-[14px] leading-snug text-slate-600">
              Đọc đơn thông minh • Dược sĩ kiểm duyệt 24/7
            </p>
          </header>

          {/* Adaptive Main Container: mobile single card -> iPad portrait hero card -> iPad Pro/landscape split card */}
          <main className="relative z-20 px-4 pt-2 pb-4 w-full md:px-0 md:pt-0 md:pb-0 md:max-w-[540px] lg:max-w-[920px]">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-surface-card rounded-3xl md:rounded-[28px] border border-outline-variant/80 shadow-[0_12px_32px_rgba(0,82,155,0.08)] md:shadow-[0_18px_48px_rgba(0,82,155,0.10)] lg:grid lg:grid-cols-12 lg:overflow-hidden"
            >
              {/* Left Brand & Trust Panel (iPad Pro & Landscape >= 1024px) */}
              <aside className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-[linear-gradient(155deg,#EAF4FC_0%,#F3FAF9_55%,#E4F6F3_100%)] border-r border-teal-100/80 p-8 xl:p-9 flex-col justify-between">
                <svg
                  className="absolute inset-0 w-full h-full opacity-[0.09] pointer-events-none"
                  viewBox="0 0 380 560"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M-30 120C60 70 150 170 250 110C320 68 360 95 420 75"
                    stroke="#00529B"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M-30 430C70 380 160 470 260 415C330 375 365 405 420 385"
                    stroke="#00A896"
                    strokeWidth="1.4"
                  />
                  <circle cx="315" cy="95" r="24" stroke="#00A896" strokeWidth="1.2" />
                  <circle cx="58" cy="465" r="18" stroke="#00529B" strokeWidth="1.2" />
                  <path d="M312 458V478M302 468H322" stroke="#00A896" strokeWidth="2.2" strokeLinecap="round" />
                </svg>

                <div className="relative z-10 flex flex-col items-start gap-3">
                  <img
                    src="/assets/vnmed24-logo.png"
                    alt="VNMED24"
                    width={188}
                    height={90}
                    decoding="sync"
                    className="w-[188px] h-[90px] object-contain -ml-1.5 select-none [image-rendering:-webkit-optimize-contrast]"
                  />
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 border border-teal-100 text-[#059669] text-[11.5px] font-semibold shadow-card">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    Nhà thuốc đạt chuẩn GPP
                  </span>
                  <h1 className="text-[22px] leading-snug font-bold text-primary mt-1">
                    Nhà thuốc số &amp; Trợ lý AI
                  </h1>
                  <p className="text-[13.5px] leading-relaxed text-slate-600">
                    Đọc đơn thông minh • Dược sĩ kiểm duyệt 24/7
                  </p>
                </div>

                <ul className="relative z-10 flex flex-col gap-3.5 my-7">
                  {TRUST_HIGHLIGHTS.map(({ title, desc, icon: Icon, iconClass }) => (
                    <li key={title} className="flex items-start gap-3">
                      <span
                        className={`w-10 h-10 rounded-2xl bg-white shadow-card flex items-center justify-center shrink-0 border border-white ${iconClass}`}
                      >
                        <Icon className="w-[19px] h-[19px]" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold text-slate-800 leading-snug">
                          {title}
                        </p>
                        <p className="text-[12px] text-slate-600 leading-relaxed mt-0.5">
                          {desc}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="relative z-10 pt-4 border-t border-teal-200/60 flex items-center gap-2 text-on-surface-muted">
                  <ShieldCheck className="w-4 h-4 text-secondary shrink-0" />
                  <p className="text-[11.5px] font-medium leading-tight">
                    Chuẩn GPP • Bảo mật dữ liệu y tế VNMED24
                  </p>
                </div>
              </aside>

              {/* Login Form Section (single form instance across all viewports) */}
              <section className="p-6 md:p-8 lg:col-span-7 lg:p-9 flex flex-col justify-center gap-5">
                <div>
                  <h2 className="text-[22px] md:text-[25px] leading-tight font-bold text-slate-900">
                    Đăng nhập
                  </h2>
                  <p className="text-[12.5px] md:text-[13.5px] text-on-surface-muted mt-1">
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
                    <span className="text-[12px] md:text-[13px] font-semibold text-on-surface">
                      Số điện thoại hoặc Email
                    </span>
                    <div className="relative flex items-center">
                      <Smartphone className="w-[18px] h-[18px] text-on-surface-muted absolute left-3.5 pointer-events-none" />
                      <input
                        type="text"
                        value={account}
                        onChange={(e) => setAccount(e.target.value)}
                        placeholder="0912 345 678 hoặc email"
                        className="w-full h-12 md:h-[50px] rounded-xl border border-outline-variant bg-slate-50 pl-10 pr-4 text-[14px] md:text-[14.5px] text-on-surface tabular-nums placeholder:text-on-surface-muted focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] md:text-[13px] font-semibold text-on-surface">
                      Mật khẩu
                    </span>
                    <div className="relative flex items-center">
                      <Lock className="w-[18px] h-[18px] text-on-surface-muted absolute left-3.5 pointer-events-none" />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        placeholder="Nhập mật khẩu"
                        className="w-full h-12 md:h-[50px] rounded-xl border border-outline-variant bg-slate-50 pl-10 pr-11 text-[14px] md:text-[14.5px] text-on-surface placeholder:text-on-surface-muted focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        className="absolute right-3.5 text-on-surface-muted hover:text-primary cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-[18px] h-[18px]" />
                        ) : (
                          <Eye className="w-[18px] h-[18px]" />
                        )}
                      </button>
                    </div>
                  </label>

                  <div className="flex items-center justify-between text-[12px] md:text-[13px] pt-0.5">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none text-on-surface-muted">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        className="w-4 h-4 rounded border-outline text-primary accent-primary"
                      />
                      <span>Ghi nhớ đăng nhập</span>
                    </label>
                    <span className="font-semibold text-primary hover:text-secondary cursor-pointer">
                      Quên mật khẩu?
                    </span>
                  </div>

                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.97 }}
                    className="w-full h-12 md:h-[50px] rounded-xl bg-[linear-gradient(135deg,#00529B_0%,#0066B3_100%)] text-white text-[14px] md:text-[15px] font-bold shadow-[0_6px_18px_rgba(0,82,155,0.24)] hover:opacity-95 transition-opacity mt-1 cursor-pointer"
                  >
                    Đăng nhập
                  </motion.button>
                </form>

                {/* Quick 3-Role Demo Switcher */}
                <div className="border-t border-dashed border-outline-variant pt-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between text-[12px] md:text-[12.5px]">
                    <span className="text-on-surface-muted">Đăng nhập nhanh tài khoản mẫu</span>
                    <span className="font-semibold text-on-secondary-container">• Demo</span>
                  </div>

                  <div
                    className="grid grid-cols-3 gap-2 md:gap-2.5"
                    role="radiogroup"
                    aria-label="Chọn vai trò demo"
                  >
                    {ROLE_CARDS.map(({ role, label, icon: Icon }) => {
                      const active = selectedRole === role
                      return (
                        <motion.button
                          key={role}
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={() => handleSelectRole(role)}
                          aria-checked={active}
                          role="radio"
                          className={`h-10 md:h-12 inline-flex items-center justify-center gap-1 md:gap-1.5 px-1.5 md:px-3 rounded-full md:rounded-2xl border text-[11px] md:text-[12.5px] whitespace-nowrap transition-colors cursor-pointer ${
                            active
                              ? "border-primary bg-info-container text-primary font-semibold shadow-xs"
                              : "border-outline-variant bg-white text-on-surface-muted hover:border-primary/40 font-medium"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
                          <span>{label}</span>
                        </motion.button>
                      )
                    })}
                  </div>

                  <p className="text-center text-[12px] md:text-[12.5px] text-on-surface-muted">
                    {DEMO_ACCOUNTS[selectedRole].hint}
                  </p>
                </div>
              </section>
            </motion.div>

            {/* 3-Column Trust Highlights for iPad Portrait (768px - 1023px) */}
            <div className="hidden md:grid lg:hidden grid-cols-3 gap-3 mt-5">
              {TRUST_HIGHLIGHTS.map(({ title, shortDesc, icon: Icon, iconClass }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-outline-variant/80 bg-white/85 backdrop-blur-sm p-3.5 shadow-card flex flex-col gap-2"
                >
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconClass}`}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold text-slate-800 leading-snug">
                      {title}
                    </p>
                    <p className="text-[11px] text-on-surface-muted leading-snug mt-0.5">
                      {shortDesc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </main>
        </div>

        {/* Footer for Mobile & iPad Portrait (hidden on lg where left split panel displays GPP badge) */}
        <footer className="px-4 pt-4 pb-[max(16px,var(--sab))] md:pt-6 md:pb-[max(16px,var(--sab))] flex items-center justify-center gap-1.5 text-on-surface-muted lg:hidden">
          <ShieldCheck className="w-4 h-4 text-secondary shrink-0" />
          <p className="text-[11.5px] md:text-[12px] leading-tight">
            Chuẩn GPP • Bảo mật dữ liệu y tế VNMED24
          </p>
        </footer>
      </div>
    </div>
  )
}

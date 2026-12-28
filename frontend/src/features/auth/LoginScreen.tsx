import { useState } from "react"
import {
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Smartphone,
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
    <div className="flex-1 flex flex-col justify-between bg-surface overflow-y-auto no-scrollbar">
      <div>
        {/* Light Medical Header Background with Original Logo */}
        <header className="relative overflow-hidden bg-[linear-gradient(180deg,#FFFFFF_0%,#EFF6FB_100%)] px-6 pt-9 pb-7 flex flex-col items-center text-center">
          <svg
            className="absolute inset-0 w-full h-full opacity-[0.08] pointer-events-none"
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
            className="relative z-10 w-[205px] h-auto object-contain mb-3"
          />

          <h1 className="relative z-10 text-[18px] leading-snug font-bold text-primary mb-1">
            Nhà thuốc số &amp; Trợ lý AI
          </h1>
          <p className="relative z-10 text-[13px] leading-snug text-slate-600">
            Đọc đơn thông minh • Dược sĩ kiểm duyệt 24/7
          </p>
        </header>

        {/* Elevated Main Login Card */}
        <main className="relative z-20 px-4 pt-2 pb-4">
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="bg-surface-card rounded-3xl border border-outline-variant/80 p-6 shadow-[0_12px_32px_rgba(0,82,155,0.08)] flex flex-col gap-5"
          >
            <div>
              <h2 className="text-[22px] leading-tight font-bold text-slate-900">Đăng nhập</h2>
              <p className="text-[12.5px] text-on-surface-muted mt-1">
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
                <span className="text-[12px] font-semibold text-on-surface">
                  Số điện thoại hoặc Email
                </span>
                <div className="relative flex items-center">
                  <Smartphone className="w-[18px] h-[18px] text-on-surface-muted absolute left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    value={account}
                    onChange={(e) => setAccount(e.target.value)}
                    placeholder="0912 345 678 hoặc email"
                    className="w-full h-12 rounded-xl border border-outline-variant bg-slate-50 pl-10 pr-4 text-[14px] text-on-surface tabular-nums placeholder:text-on-surface-muted focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-semibold text-on-surface">Mật khẩu</span>
                <div className="relative flex items-center">
                  <Lock className="w-[18px] h-[18px] text-on-surface-muted absolute left-3.5 pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    placeholder="Nhập mật khẩu"
                    className="w-full h-12 rounded-xl border border-outline-variant bg-slate-50 pl-10 pr-11 text-[14px] text-on-surface placeholder:text-on-surface-muted focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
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

              <div className="flex items-center justify-between text-[12px] pt-0.5">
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
                className="w-full h-12 rounded-xl bg-[linear-gradient(135deg,#00529B_0%,#0066B3_100%)] text-white text-[14px] font-bold shadow-[0_6px_18px_rgba(0,82,155,0.24)] hover:opacity-95 transition-opacity mt-1 cursor-pointer"
              >
                Đăng nhập
              </motion.button>
            </form>

            {/* Quick 3-Role Demo Switcher */}
            <div className="border-t border-dashed border-outline-variant pt-4 flex flex-col gap-3">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-on-surface-muted">Đăng nhập nhanh tài khoản mẫu</span>
                <span className="font-semibold text-on-secondary-container">• Demo</span>
              </div>

              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Chọn vai trò demo">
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
                      className={`h-10 inline-flex items-center justify-center gap-1 px-1.5 rounded-full border text-[11px] whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? "border-primary bg-info-container text-primary font-semibold"
                          : "border-outline-variant bg-white text-on-surface-muted hover:border-primary/40 font-medium"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{label}</span>
                    </motion.button>
                  )
                })}
              </div>

              <p className="text-center text-[12px] text-on-surface-muted">
                {DEMO_ACCOUNTS[selectedRole].hint}
              </p>
            </div>
          </motion.section>
        </main>
      </div>

      <footer className="px-4 py-4 flex items-center justify-center gap-1.5 text-on-surface-muted">
        <ShieldCheck className="w-4 h-4 text-secondary" />
        <p className="text-[11.5px] leading-tight">
          Chuẩn GPP • Bảo mật dữ liệu y tế VNMED24
        </p>
      </footer>
    </div>
  )
}

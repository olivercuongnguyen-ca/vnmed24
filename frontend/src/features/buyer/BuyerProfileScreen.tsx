import { LogOut, MapPin, Phone, ShieldCheck, Stethoscope, Truck } from "lucide-react"
import { motion } from "framer-motion"
import { useDemoApp } from "../../context/DemoAppContext"
import { DEMO_ACCOUNTS } from "../../mocks/demoData"
import { TopHeader } from "../../components/TopHeader"

export function BuyerProfileScreen() {
  const { switchRole, logout } = useDemoApp()
  const account = DEMO_ACCOUNTS.buyer

  return (
    <div className="flex-1 flex flex-col bg-surface overflow-hidden">
      <TopHeader title="Tài khoản của tôi" />

      <main className="flex-1 overflow-y-auto no-scrollbar px-4 pt-4 pb-28 flex flex-col gap-4">
        <section className="bg-surface-card rounded-2xl border border-outline-variant p-4 shadow-card flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-primary text-white flex items-center justify-center text-[20px] font-bold shrink-0">
            {account.initials}
          </div>
          <div className="min-w-0">
            <h2 className="text-[16px] font-bold text-on-surface">{account.name}</h2>
            <p className="text-[12.5px] text-on-surface-muted tabular-nums flex items-center gap-1 mt-0.5">
              <Phone className="w-3.5 h-3.5" /> {account.account}
            </p>
            <p className="text-[12px] text-on-surface-muted flex items-center gap-1 mt-0.5 truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0" /> 45 Lê Lợi, P. Bến Nghé, Q.1
            </p>
          </div>
        </section>

        <section className="bg-surface-card rounded-2xl border border-outline-variant p-4 shadow-card flex flex-col gap-2.5">
          <h3 className="text-[13px] font-bold text-on-surface">Chuyển nhanh vai trò Demo</h3>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => switchRole("pharmacist")}
            className="w-full h-11 px-3.5 rounded-xl bg-primary-container text-primary font-semibold text-[13px] flex items-center gap-2.5 cursor-pointer"
          >
            <Stethoscope className="w-4 h-4" />
            <span>Chuyển sang Dược sĩ (DS. Trần Thị Lan)</span>
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => switchRole("shipper")}
            className="w-full h-11 px-3.5 rounded-xl bg-secondary-container text-on-secondary-container font-semibold text-[13px] flex items-center gap-2.5 cursor-pointer"
          >
            <Truck className="w-4 h-4" />
            <span>Chuyển sang Shipper (Phạm Văn Hùng)</span>
          </motion.button>
        </section>

        <div className="bg-white rounded-2xl border border-outline-variant p-3.5 flex items-center gap-2.5 text-[12px] text-on-surface-muted">
          <ShieldCheck className="w-4 h-4 text-secondary shrink-0" />
          <span>Phiên bản Demo UI v1.3 · Không kết nối thanh toán hoặc đơn thuốc thật.</span>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={logout}
          className="w-full h-11 rounded-xl btn-destructive-outline text-[13px] font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Đăng xuất</span>
        </motion.button>
      </main>
    </div>
  )
}

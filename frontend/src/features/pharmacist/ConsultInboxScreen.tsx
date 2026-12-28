import { useState } from "react"
import { Bell, MessageCircle } from "lucide-react"
import { motion } from "framer-motion"
import { StatusBadge } from "../../components/StatusBadge"
import { useDemoApp } from "../../context/DemoAppContext"
import { INVENTORY_ITEMS, formatVnd } from "../../mocks/demoData"

export function ConsultInboxScreen() {
  const { navigate, showToast } = useDemoApp()
  const [tab, setTab] = useState<"consult" | "stock">("consult")

  const stockAlerts = INVENTORY_ITEMS.filter((i) => i.status !== "IN_STOCK")

  return (
    <div className="flex-1 flex flex-col bg-surface overflow-hidden">
      <header className="shrink-0 bg-surface-card border-b border-outline-variant px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl border border-outline-variant bg-white p-1 flex items-center justify-center shrink-0">
            <img
              src="/assets/vnmed24-mark.png"
              alt="VNMED24"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-[15.5px] font-bold text-on-surface">Tiếp nhận tư vấn</h1>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => showToast("Có 2 đơn hết hàng cần phản hồi ngay")}
          aria-label="Thông báo"
          className="relative w-9 h-9 rounded-full bg-surface border border-outline-variant flex items-center justify-center text-primary cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          <span className="w-2.5 h-2.5 rounded-full bg-error border-2 border-white absolute top-1 right-1" />
        </motion.button>
      </header>

      <main className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3.5 pb-24 flex flex-col gap-4">
        {/* Filter Segmented Tabs */}
        <div className="bg-white border border-outline-variant rounded-2xl p-1 grid grid-cols-2 gap-1 shadow-card">
          <button
            type="button"
            onClick={() => setTab("consult")}
            className={`h-10 rounded-xl text-[12.5px] font-semibold transition-colors cursor-pointer ${
              tab === "consult"
                ? "bg-primary text-white shadow-sm"
                : "text-on-surface-muted hover:text-primary"
            }`}
          >
            Cần tư vấn (2)
          </button>
          <button
            type="button"
            onClick={() => setTab("stock")}
            className={`h-10 rounded-xl text-[12.5px] font-semibold transition-colors cursor-pointer ${
              tab === "stock"
                ? "bg-primary text-white shadow-sm"
                : "text-on-surface-muted hover:text-primary"
            }`}
          >
            Cảnh báo kho ({stockAlerts.length})
          </button>
        </div>

        {tab === "consult" ? (
          <div className="flex flex-col gap-3">
            <article className="bg-surface-card rounded-2xl border border-outline-variant p-4 shadow-card flex flex-col gap-3">
              <header className="flex items-center justify-between">
                <span className="font-mono text-[12px] font-semibold text-primary tabular-nums">
                  #VN-2026-092
                </span>
                <StatusBadge variant="OUT_OF_STOCK" label="Hết 1 thuốc" />
              </header>
              <div>
                <h2 className="text-[15px] font-semibold text-on-surface">Nguyễn Văn Minh</h2>
                <p className="text-[12px] text-on-surface-muted mt-0.5">
                  Alpha Choay 4.2mg hết hàng • 2 phút trước
                </p>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate("pharmacist-chat-11", "order-092")}
                className="w-full h-11 rounded-xl bg-primary hover:bg-primary-mid text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Tiếp nhận &amp; Chat ngay</span>
              </motion.button>
            </article>

            <article className="bg-surface-card rounded-2xl border border-outline-variant p-4 shadow-card flex flex-col gap-3">
              <header className="flex items-center justify-between">
                <span className="font-mono text-[12px] font-semibold text-primary tabular-nums">
                  #VN-2026-090
                </span>
                <StatusBadge variant="LOW_STOCK" label="Thiếu số lượng" />
              </header>
              <div>
                <h2 className="text-[15px] font-semibold text-on-surface">Trần Thị Mai</h2>
                <p className="text-[12px] text-on-surface-muted mt-0.5">
                  Omeprazol 20mg còn 5/20 viên • 8 phút trước
                </p>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate("pharmacist-chat-11", "order-090")}
                className="w-full h-11 rounded-xl bg-white border-[1.5px] border-primary text-primary text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-primary-container/40"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Mở hội thoại</span>
              </motion.button>
            </article>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {stockAlerts.map((item) => (
              <article
                key={item.id}
                className={`bg-white rounded-2xl border border-outline-variant border-l-4 ${
                  item.status === "OUT_OF_STOCK" ? "border-l-error" : "border-l-warning"
                } p-4 shadow-card flex items-center justify-between gap-2`}
              >
                <div>
                  <h3 className="text-[14px] font-semibold text-on-surface">{item.name}</h3>
                  <p className="text-[12px] text-on-surface-muted">
                    Tồn kho: {item.stockCount} {item.unit} • {formatVnd(item.price)}
                  </p>
                </div>
                <StatusBadge variant={item.status} />
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

import { useState } from "react"
import { ArrowLeftRight, Send } from "lucide-react"
import { motion } from "framer-motion"
import { StatusBadge } from "../../components/StatusBadge"
import { TopHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import { ALPHA_CHOAY_SUBSTITUTES, FIXED_SHIPPING_FEE, formatVnd } from "../../mocks/demoData"
import type { SubstituteOption } from "../../types/pharmacy"
import { SubstitutePickerSheet } from "./SubstitutePickerSheet"

export function ReviseOrderScreen() {
  const { orders, goBack, publishRevisedOrder, switchRole, navigate } = useDemoApp()
  const order = orders.find((o) => o.id === "order-092") ?? orders[0]

  const [tab, setTab] = useState<"list" | "orig">("list")
  const [selectedSub, setSelectedSub] = useState<SubstituteOption>(ALPHA_CHOAY_SUBSTITUTES[0])
  const [note, setNote] = useState(
    "Đổi sang Serratiopeptidase 10mg cùng công dụng giảm sưng viêm"
  )
  const [pickerOpen, setPickerOpen] = useState(false)

  const inStockSum = order.items
    .filter((i) => i.stockStatus !== "OUT_OF_STOCK")
    .reduce((sum, i) => sum + i.price, 0)

  const hasOriginalOutOfStock = order.items.some((i) => i.stockStatus === "OUT_OF_STOCK")
  const revisedSubtotal = hasOriginalOutOfStock ? inStockSum + selectedSub.price : inStockSum
  const revisedTotal = revisedSubtotal + FIXED_SHIPPING_FEE

  const handlePublish = () => {
    publishRevisedOrder(order.id, selectedSub, note)
    switchRole("buyer")
    window.setTimeout(() => {
      navigate("buyer-chat-9b", order.id)
    }, 80)
  }

  return (
    <div className="flex-1 flex flex-col bg-surface overflow-hidden">
      <TopHeader
        title="Điều chỉnh đơn thuốc"
        subtitle={order.code}
        subtitleMono
        onBack={goBack}
      />

      <main className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3.5 pb-40 flex flex-col gap-3">
        {/* Segmented Toggle */}
        <div className="bg-white border border-outline-variant rounded-2xl p-1 grid grid-cols-2 gap-1 shadow-card">
          <button
            type="button"
            onClick={() => setTab("list")}
            className={`h-10 rounded-xl text-[12.5px] font-semibold cursor-pointer ${
              tab === "list" ? "bg-primary text-white shadow-sm" : "text-on-surface-muted"
            }`}
          >
            Danh sách thuốc
          </button>
          <button
            type="button"
            onClick={() => setTab("orig")}
            className={`h-10 rounded-xl text-[12.5px] font-semibold cursor-pointer ${
              tab === "orig" ? "bg-primary text-white shadow-sm" : "text-on-surface-muted"
            }`}
          >
            Xem ảnh/PDF gốc
          </button>
        </div>

        {tab === "list" ? (
          <>
            {order.items
              .filter((i) => i.stockStatus !== "OUT_OF_STOCK")
              .map((item) => (
                <article
                  key={item.id}
                  className="bg-white rounded-2xl border border-outline-variant border-l-4 border-l-success p-4 shadow-card flex flex-col gap-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-[14.5px] font-semibold text-on-surface">{item.name}</h2>
                      <p className="text-[12px] text-on-surface-muted tabular-nums">
                        {item.quantityLabel}
                      </p>
                    </div>
                    <span className="font-mono text-[14px] font-bold text-primary tabular-nums">
                      {formatVnd(item.price)}
                    </span>
                  </div>
                  <div className="pt-1">
                    <StatusBadge
                      variant="IN_STOCK"
                      label={`Còn hàng (kho: ${item.stockCount ?? 30})`}
                    />
                  </div>
                </article>
              ))}

            {/* Out of stock + Replacement Picker */}
            <article className="bg-white rounded-2xl border border-outline-variant border-l-4 border-l-error p-4 shadow-card flex flex-col gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-[14.5px] font-semibold text-on-surface">
                    Alpha Choay 4.2mg
                  </h2>
                  <StatusBadge variant="OUT_OF_STOCK" />
                </div>
                <p className="text-[12px] text-on-surface-muted tabular-nums mt-0.5">
                  SL: 20 viên
                </p>
              </div>

              <div className="bg-secondary-container/45 border border-secondary/30 rounded-xl p-3 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-on-secondary-container">
                    Thuốc thay thế đề xuất
                  </span>
                  <span className="font-mono text-[13px] font-bold text-primary tabular-nums">
                    {formatVnd(selectedSub.price)}
                  </span>
                </div>
                <p className="text-[12.5px] text-on-surface tabular-nums">
                  <strong>{selectedSub.name}</strong> • còn {selectedSub.stockCount} hộp
                </p>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setPickerOpen(true)}
                className="w-full h-10 rounded-xl bg-white border-[1.5px] border-primary text-primary text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-primary-container/40"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>Đổi thuốc tương tự</span>
              </motion.button>
            </article>

            <section className="flex flex-col gap-1.5">
              <label
                htmlFor="revise-note"
                className="text-[12.5px] font-semibold text-on-surface"
              >
                Ghi chú đổi thuốc gửi khách
              </label>
              <textarea
                id="revise-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-outline-variant bg-white px-3 py-2 text-[12.5px] text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </section>
          </>
        ) : (
          <div className="bg-white rounded-2xl border border-outline-variant p-2.5 shadow-card">
            <img
              src="/assets/prescription-sample.png"
              alt="Ảnh chụp đơn thuốc gốc"
              className="w-full rounded-xl object-cover aspect-[3/4]"
            />
          </div>
        )}
      </main>

      {/* Sticky Footer CTA */}
      <footer className="absolute bottom-0 left-0 right-0 bg-surface-card border-t border-outline-variant rounded-t-2xl px-4 pt-3 pb-4 shadow-[0_-6px_20px_rgba(0,82,155,0.08)] z-30 flex flex-col gap-2.5">
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11.5px] text-on-surface-muted tabular-nums">
            <span>Tạm tính: {formatVnd(revisedSubtotal)}</span>
            <span>Phí ship cố định: {formatVnd(FIXED_SHIPPING_FEE)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-on-surface">
              Tổng thanh toán mới
            </span>
            <span className="font-mono text-[20px] font-bold text-primary tabular-nums">
              {formatVnd(revisedTotal)}
            </span>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={handlePublish}
          className="w-full h-12 rounded-xl bg-primary hover:bg-primary-mid text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>Gửi xác nhận đơn mới vào chat</span>
        </motion.button>
      </footer>

      <SubstitutePickerSheet
        open={pickerOpen}
        selectedId={selectedSub.id}
        onClose={() => setPickerOpen(false)}
        onConfirm={(option, customNote) => {
          setSelectedSub(option)
          if (customNote.trim()) {
            setNote(customNote.trim())
          } else {
            setNote(`Đổi sang ${option.name} cùng công dụng giảm sưng viêm`)
          }
        }}
      />
    </div>
  )
}

import { useState } from "react"
import { ArrowLeftRight, Minus, Plus, Trash2 } from "lucide-react"
import { ConfirmBottomSheet } from "../../components/ConfirmModal"
import { RejectReasonBottomSheet } from "../../components/RejectReasonBottomSheet"
import { StatusBadge } from "../../components/StatusBadge"
import { SubHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import { calcOrderTotal, formatVnd } from "../../mocks/demoData"
import type { DrugItem } from "../../types/pharmacy"
import { SubstitutePickerSheet } from "./SubstitutePickerSheet"

export function OrderApprovalScreen() {
  const {
    orders,
    activeOrderId,
    goBack,
    approveOrderPharmacist,
    rejectOrderPharmacist,
    updateDrugQuantity,
    removeDrugFromOrder,
    replaceDrugInOrder,
  } = useDemoApp()

  const order =
    orders.find((o) => o.id === activeOrderId) ??
    orders.find((o) => o.id === "order-089") ??
    orders[0]

  const [activeTab, setActiveTab] = useState<"ai" | "orig">("ai")
  const [note, setNote] = useState(order.revisionNote ?? "")
  const [rejectOpen, setRejectOpen] = useState(false)
  const [pickerDrugId, setPickerDrugId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DrugItem | null>(null)

  const total = calcOrderTotal(order)
  const pickerDrug = order.items.find((i) => i.id === pickerDrugId) ?? null

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F8FB] overflow-hidden">
      <div className="shrink-0 bg-white border-b border-slate-200/80 sticky top-0 z-30">
        <SubHeader
          title={`Duyệt ${order.code}`}
          subtitle={`KH: ${order.customerName} • ${order.customerPhone}`}
          onBack={goBack}
          leftSlot={
            <img
              src="/assets/vnmed24-mark.png"
              alt="VNMED24"
              className="w-7 h-7 object-contain shrink-0"
            />
          }
          rightSlot={
            <span className="text-[13.5px] font-bold text-[#00529B] tabular-nums">
              {formatVnd(total)}
            </span>
          }
        />

        {/* Segmented Capsule Toggle */}
        <div className="app-container px-4 md:px-6 py-2.5">
          <div
            role="tablist"
            aria-label="Chế độ xem đơn thuốc"
            className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 border border-slate-200/70 gap-1 md:max-w-md md:mx-auto"
          >
            {(
              [
                { id: "ai", label: "Đơn thuốc AI" },
                { id: "orig", label: "Xem ảnh/PDF gốc" },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2 px-3 rounded-lg text-[12.5px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color,color,border-color] duration-150 ${
                    selected
                      ? "bg-white text-[#00529B] border border-slate-200/80"
                      : "text-[#5B697E] border border-transparent hover:text-[#1E293B]"
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Main Scroll Content */}
      <main className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-4">
        <div className="app-container px-4 md:px-6 pt-3.5 flex flex-col gap-3">
          {activeTab === "ai" ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 shrink-0">
                {order.items.map((item) => {
                  const isOut = item.stockStatus === "OUT_OF_STOCK"
                  const isLow = item.stockStatus === "LOW_STOCK"
                  const isSub = item.stockStatus === "SUBSTITUTED"
                  const leftBorder = isOut
                    ? "border-l-[#EF4444]"
                    : isSub
                    ? "border-l-[#00A896]"
                    : isLow
                    ? "border-l-[#D97706]"
                    : "border-l-[#10B981]"
                  const cardSurface = isOut
                    ? "bg-[#FEF2F2]/60 border-[#FECACA]"
                    : "bg-white border-slate-200/80"
                  const qty = item.quantity ?? 1

                  return (
                    <article
                      key={item.id}
                      className={`rounded-2xl border border-l-[3px] ${leftBorder} ${cardSurface} p-4 flex flex-col gap-2.5`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="text-[14.5px] font-semibold text-[#1E293B] truncate">
                            {item.name}
                          </h2>
                          <p className="text-[12px] text-[#5B697E] mt-0.5">
                            {item.dosage ?? item.packagingLabel}
                          </p>
                          {item.replacedFrom && (
                            <p className="text-[11.5px] text-[#00897B] font-medium mt-0.5">
                              Đã đổi từ: {item.replacedFrom}
                            </p>
                          )}
                        </div>
                        <span
                          className={`text-[14.5px] font-bold tabular-nums shrink-0 ${
                            isOut ? "text-slate-400 line-through" : "text-[#00529B]"
                          }`}
                        >
                          {formatVnd(item.price)}
                        </span>
                      </div>

                      {/* Controls: Quantity Stepper + Internal Stock + Status */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center bg-[#F4F8FB] border border-slate-200/80 rounded-lg overflow-hidden">
                            <button
                              type="button"
                              onClick={() => updateDrugQuantity(order.id, item.id, -1)}
                              aria-label={`Giảm số lượng ${item.name}`}
                              className="w-7 h-7 flex items-center justify-center text-[#5B697E] hover:bg-white cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
                            >
                              <Minus className="w-3.5 h-3.5" strokeWidth={1.75} />
                            </button>
                            <span className="px-2 text-[12px] font-semibold text-[#1E293B] tabular-nums min-w-[26px] text-center">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateDrugQuantity(order.id, item.id, 1)}
                              aria-label={`Tăng số lượng ${item.name}`}
                              className="w-7 h-7 flex items-center justify-center text-[#00A896] hover:bg-white cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
                            >
                              <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                            </button>
                          </div>

                          <span className="text-[11.5px] font-medium text-[#5B697E] tabular-nums">
                            Kho: {item.stockCount ?? 0}
                          </span>
                        </div>

                        <StatusBadge variant={item.stockStatus} />
                      </div>

                      {/* Out-of-stock / Low-stock action row */}
                      {(isOut || isLow) && (
                        <div className="pt-2 border-t border-slate-200/70 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPickerDrugId(item.id)}
                            className="flex-1 h-9 rounded-xl bg-[#F0FDFA] border border-[#00A896]/60 text-[#00897B] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#00A896]/10 active:scale-[0.98] transition-[transform,background-color] duration-150"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>Đổi thuốc tương tự</span>
                          </button>
                          <button
                            type="button"
                            disabled={order.items.length <= 1}
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Xóa ${item.name}`}
                            className="h-9 px-3 rounded-xl bg-white border border-[#FECACA] text-[#DC2626] text-[12px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>Xóa</span>
                          </button>
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>

              {/* Consultation Note Box */}
              <section className="flex flex-col gap-1.5 pt-1">
                <label
                  htmlFor="approval-note"
                  className="text-[12.5px] font-semibold text-[#1E293B]"
                >
                  Ghi chú tư vấn đổi thuốc
                </label>
                <textarea
                  id="approval-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Nhập ghi chú liều dùng hoặc lý do đổi thuốc gửi khách..."
                  className="w-full rounded-xl bg-white border border-slate-200/80 px-3 py-2.5 text-[12.5px] text-[#1E293B] placeholder:text-slate-400 focus:border-[#00A896] focus:outline-none focus:ring-2 focus:ring-[#00A896]/15"
                />
              </section>
            </>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-2.5 md:max-w-[440px] md:mx-auto w-full">
              <img
                src="/assets/prescription-sample.png"
                alt="Ảnh chụp đơn thuốc gốc của khách hàng"
                className="w-full rounded-xl object-cover aspect-[3/4]"
              />
              <div className="flex items-center justify-between px-2 pt-2.5 text-[12px]">
                <span className="text-[#5B697E] tabular-nums">
                  {order.sourceFileName ?? "IMG_20261228_1023.jpg"}
                </span>
                <span className="font-semibold text-[#00897B]">Rõ nét • 100%</span>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Sticky Footer above Pharmacist BottomNav */}
      <footer className="shrink-0 bg-white border-t border-slate-200/80 pt-3 pb-[calc(var(--nav-h)+14px+var(--sab))] z-30">
        <div className="app-container px-4 md:px-6 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 md:gap-6">
          <div className="flex items-center justify-between md:flex-col md:items-start md:gap-0.5 text-[12px] tabular-nums shrink-0">
            <span className="text-[#5B697E]">
              Phí ship cố định: {formatVnd(order.shippingFee)}
            </span>
            <span className="text-[12.5px] text-[#1E293B]">
              Tổng thanh toán mới:{" "}
              <strong className="font-bold text-[#00529B] text-[15px] tabular-nums">
                {formatVnd(total)}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5 md:w-[360px] md:shrink-0">
            {/* Left (~32%): Mandatory Destructive Outline (text only, no icon) */}
            <button
              type="button"
              onClick={() => setRejectOpen(true)}
              className="w-[32%] shrink-0 h-11 rounded-xl btn-destructive-outline text-[13px] font-semibold cursor-pointer active:scale-[0.98]"
            >
              Từ chối
            </button>

            {/* Right (~68%): Primary Teal CTA */}
            <button
              type="button"
              onClick={() => approveOrderPharmacist(order.id)}
              className="flex-1 h-11 rounded-xl bg-[#00A896] hover:bg-[#00897B] text-white text-[13px] font-semibold cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
            >
              Duyệt bán &amp; Đi đơn
            </button>
          </div>
        </div>
      </footer>

      <SubstitutePickerSheet
        open={Boolean(pickerDrug)}
        selectedId=""
        replacedDrugName={pickerDrug?.name}
        onClose={() => setPickerDrugId(null)}
        onConfirm={(option, customNote) => {
          if (pickerDrug) {
            const finalNote =
              customNote.trim() || `Đổi sang ${option.name} cùng công dụng hỗ trợ giảm sưng viêm`
            replaceDrugInOrder(order.id, pickerDrug.id, option, finalNote)
            setNote(finalNote)
          }
        }}
      />

      <RejectReasonBottomSheet
        open={rejectOpen}
        title="Từ chối đơn hàng này?"
        subtitle={`${order.code} • ${order.customerName}`}
        description={`Đơn ${order.code} sẽ chuyển sang trạng thái Từ chối và gửi thông báo kèm lý do đến khách hàng ${order.customerName}.`}
        quickReasons={[
          "Hết thuốc trong kho",
          "Đơn/ảnh không rõ nét",
          "Sai hàm lượng/liều dùng",
          "Khách yêu cầu hủy",
          "Sản phẩm không đủ điều kiện hoàn trả",
        ]}
        confirmLabel="Xác nhận từ chối"
        cancelLabel="Quay lại"
        onClose={() => setRejectOpen(false)}
        onConfirm={(reason) => {
          setRejectOpen(false)
          rejectOrderPharmacist(order.id, reason)
        }}
      />

      <ConfirmBottomSheet
        open={Boolean(deleteTarget)}
        title="Xóa thuốc khỏi đơn?"
        description={
          deleteTarget
            ? `Bạn có chắc muốn xóa "${deleteTarget.name}" (${deleteTarget.quantityLabel}) khỏi đơn ${order.code}? Tổng thanh toán sẽ được tính lại.`
            : ""
        }
        cancelLabel="Giữ lại"
        confirmLabel="Xóa thuốc"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            removeDrugFromOrder(order.id, deleteTarget.id)
          }
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}

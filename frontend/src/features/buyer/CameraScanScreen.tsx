import { useRef, useState } from "react"
import { Lightbulb, X, Zap } from "lucide-react"
import { AnimatePresence } from "framer-motion"
import { useDemoApp } from "../../context/DemoAppContext"
import { AiScanSkeleton } from "../../components/AiScanSkeleton"
import { AppIcon } from "../../components/AppIcon"

export function CameraScanScreen() {
  const { goBack, navigate, showToast, pushNotification } = useDemoApp()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [flashOn, setFlashOn] = useState(false)
  const [scenario, setScenario] = useState<"4a" | "4b">("4a")
  const [scanning, setScanning] = useState(false)

  const triggerScan = (mode: "4a" | "4b") => {
    setScanning(true)
    window.setTimeout(() => {
      setScanning(false)
      if (mode === "4a") {
        pushNotification({
          role: "buyer",
          kind: "ai_confirm",
          title: "AI đã đọc xong đơn #VN-2026-089",
          message:
            "Hệ thống AI đã trích xuất đơn thuốc. Mời bạn kiểm tra báo giá và xác nhận mua.",
          orderId: "order-089",
          targetScreen: "buyer-quote-4a",
        })
        navigate("buyer-quote-4a", "order-089")
      } else {
        pushNotification({
          role: "buyer",
          kind: "ai_confirm",
          title: "AI phát hiện đơn #VN-2026-092 có thuốc hết hàng",
          message:
            "Đơn có thuốc tạm hết trong kho. Bạn có thể chat với Dược sĩ hoặc bỏ thuốc để xác nhận.",
          orderId: "order-092",
          targetScreen: "buyer-quote-4b",
        })
        navigate("buyer-quote-4b", "order-092")
      }
    }, 1250)
  }

  return (
    <div className="fixed inset-0 z-40 h-[100dvh] max-h-full min-h-full w-full min-w-full bg-[#070D14] text-on-camera flex flex-col overflow-hidden">
      {/* Tier 1: Top bar overlay */}
      <div className="shrink-0 w-full max-w-[760px] mx-auto px-4 md:px-6 pt-[calc(var(--preview-status-bar-h)+var(--sat)+0.75rem)] pb-2 z-20 flex flex-col gap-2">
        <header className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={goBack}
            aria-label="Đóng camera"
            className="w-10 h-10 shrink-0 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>

          <h1 className="text-[15px] md:text-[17px] font-semibold text-white truncate">
            Chụp đơn thuốc rõ nét
          </h1>

          <button
            type="button"
            onClick={() => {
              setFlashOn((prev) => !prev)
              showToast(flashOn ? "Đã tắt đèn flash" : "Đã bật đèn flash")
            }}
            aria-label="Bật tắt đèn flash"
            className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150 ${
              flashOn
                ? "bg-[#00A896] text-white"
                : "bg-white/15 hover:bg-white/25 text-white"
            }`}
          >
            <Zap className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </header>

        {/* Scenario Selector for Demo */}
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setScenario("4a")}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ${
              scenario === "4a"
                ? "bg-[#00A896] text-white border-[#00A896]"
                : "bg-white/10 text-white/80 border-white/20"
            }`}
          >
            Kịch bản: Đủ hàng (4A)
          </button>
          <button
            type="button"
            onClick={() => setScenario("4b")}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer active:scale-[0.98] transition-[transform,background-color,border-color] duration-150 ${
              scenario === "4b"
                ? "bg-[#DC2626] text-white border-[#DC2626]"
                : "bg-white/10 text-white/80 border-white/20"
            }`}
          >
            Kịch bản: Hết thuốc (4B)
          </button>
        </div>
      </div>

      {/* Tier 2: Flexible Viewfinder */}
      <main className="flex-1 min-h-0 w-full flex items-center justify-center px-3 sm:px-5 md:px-8 py-1.5 sm:py-2 overflow-hidden">
        <div className="relative w-full h-full max-w-[760px] max-h-full md:max-h-[76dvh] rounded-2xl overflow-hidden bg-[#070D14] border border-white/15">
          <img
            src="/assets/prescription-sample.png"
            alt="Khung ngắm đơn thuốc mẫu"
            className="w-full h-full object-cover opacity-90 block"
          />

          {/* Clean Teal Corner Brackets */}
          <div className="absolute inset-4 sm:inset-5 md:inset-6 pointer-events-none">
            <div className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-[#00A896] rounded-tl-md" />
            <div className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-[#00A896] rounded-tr-md" />
            <div className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-[#00A896] rounded-bl-md" />
            <div className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-[#00A896] rounded-br-md" />
          </div>

          <div className="absolute bottom-3 sm:bottom-4 inset-x-3 sm:inset-x-4 flex justify-center pointer-events-none">
            <div className="max-w-full px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-slate-900/85 border border-white/15 text-center">
              <p className="text-[11px] sm:text-[12px] md:text-[13px] leading-snug text-white whitespace-nowrap truncate">
                Đặt đơn thuốc phẳng trong khung, tránh lóa sáng
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Tier 3: Bottom Camera Dock */}
      <footer className="shrink-0 w-full max-w-[760px] mx-auto px-4 sm:px-6 md:px-10 pt-2.5 pb-[max(20px,var(--sab))] flex items-center justify-between z-20">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf"
          className="hidden"
          onChange={() => triggerScan(scenario)}
        />
        <button
          type="button"
          onClick={() => triggerScan(scenario)}
          className="w-[88px] flex flex-col items-center gap-1.5 text-white/90 hover:text-white cursor-pointer active:scale-[0.98] transition-transform duration-150"
        >
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-white text-[#00529B] flex items-center justify-center">
            <AppIcon name="upload-pdf" size={24} />
          </div>
          <span className="text-[11px] font-medium whitespace-nowrap">Chọn ảnh / PDF</span>
        </button>

        <button
          type="button"
          onClick={() => triggerScan(scenario)}
          aria-label="Chụp ảnh đơn thuốc"
          className="w-[70px] h-[70px] sm:w-[76px] sm:h-[76px] rounded-full border-[3px] border-[#00A896] p-1 shrink-0 flex items-center justify-center cursor-pointer active:scale-[0.96] transition-transform duration-150"
        >
          <span className="w-full h-full rounded-full bg-white block" />
        </button>

        <button
          type="button"
          onClick={() =>
            showToast("Giữ máy thẳng, đủ ánh sáng và chụp rõ tên thuốc + liều dùng")
          }
          className="w-[88px] flex flex-col items-center gap-1.5 text-white/90 hover:text-white cursor-pointer active:scale-[0.98] transition-transform duration-150"
        >
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/15 border border-white/20 flex items-center justify-center">
            <Lightbulb className="w-5 h-5 text-[#00A896]" strokeWidth={1.75} />
          </div>
          <span className="text-[11px] font-medium whitespace-nowrap">Mẹo chụp</span>
        </button>
      </footer>

      {/* AI Scan Skeleton Shimmer Overlay (~1.2s) */}
      <AnimatePresence>{scanning && <AiScanSkeleton mode={scenario} />}</AnimatePresence>
    </div>
  )
}

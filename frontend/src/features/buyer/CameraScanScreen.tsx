import { useRef, useState } from "react"
import { Lightbulb, X, Zap } from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"
import { useDemoApp } from "../../context/DemoAppContext"
import { AiScanSkeleton } from "../../components/AiScanSkeleton"
import { AppIcon } from "../../components/AppIcon"

export function CameraScanScreen() {
  const { goBack, navigate, showToast, apiConnected, uploadPrescriptionOrder } = useDemoApp()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [flashOn, setFlashOn] = useState(false)
  const [scenario, setScenario] = useState<"4a" | "4b">("4a")
  const [scanning, setScanning] = useState(false)

  const handleRealUpload = async (file: File) => {
    setScanning(true)
    try {
      await uploadPrescriptionOrder(file)
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Không thể tải đơn thuốc lên API")
    } finally {
      setScanning(false)
    }
  }

  const triggerScan = (mode: "4a" | "4b") => {
    setScanning(true)
    window.setTimeout(() => {
      setScanning(false)
      if (mode === "4a") {
        navigate("buyer-quote-4a", "order-089")
      } else {
        navigate("buyer-quote-4b", "order-092")
      }
    }, 1250)
  }

  return (
    <div className="relative flex-1 bg-camera-bg text-on-camera flex flex-col justify-between p-4 overflow-hidden">
      {/* Top Camera Bar */}
      <header className="flex items-center justify-between pt-1 pb-2 z-20">
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={goBack}
          aria-label="Đóng camera"
          className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" />
        </motion.button>

        <h1 className="text-[15px] font-semibold text-white">Chụp đơn thuốc rõ nét</h1>

        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            setFlashOn((prev) => !prev)
            showToast(flashOn ? "Đã tắt đèn flash" : "Đã bật đèn flash")
          }}
          aria-label="Bật tắt đèn flash"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            flashOn
              ? "bg-secondary text-on-surface"
              : "bg-white/15 hover:bg-white/25 text-white"
          }`}
        >
          <Zap className="w-5 h-5" />
        </motion.button>
      </header>

      {/* Scenario Selector for Demo */}
      <div className="flex items-center justify-center gap-2 py-1 z-20">
        <button
          type="button"
          onClick={() => setScenario("4a")}
          className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
            scenario === "4a"
              ? "bg-secondary text-slate-950 border-secondary"
              : "bg-white/10 text-white/80 border-white/20"
          }`}
        >
          Kịch bản: Đủ hàng (4A)
        </button>
        <button
          type="button"
          onClick={() => setScenario("4b")}
          className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
            scenario === "4b"
              ? "bg-error text-white border-error"
              : "bg-white/10 text-white/80 border-white/20"
          }`}
        >
          Kịch bản: Hết thuốc (4B)
        </button>
      </div>

      {/* Viewfinder (aspect-[3/4]) with Glowing Teal Corner Brackets */}
      <main className="flex flex-col items-center justify-center my-auto py-2">
        <div className="relative w-full aspect-[3/4] max-h-[420px] rounded-2xl overflow-hidden bg-slate-900 border border-white/15">
          <img
            src="/assets/prescription-sample.png"
            alt="Khung ngắm đơn thuốc mẫu"
            className="w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-camera-bg/30 via-transparent to-camera-bg/45 pointer-events-none" />

          {/* Glowing Teal Corner Brackets */}
          <div className="absolute inset-5 pointer-events-none">
            <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-secondary rounded-tl-md shadow-[0_0_12px_rgba(0,168,150,0.6)]" />
            <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-secondary rounded-tr-md shadow-[0_0_12px_rgba(0,168,150,0.6)]" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-secondary rounded-bl-md shadow-[0_0_12px_rgba(0,168,150,0.6)]" />
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-secondary rounded-br-md shadow-[0_0_12px_rgba(0,168,150,0.6)]" />
          </div>

          <div className="absolute bottom-4 left-4 right-4 flex justify-center">
            <div className="px-3.5 py-2 rounded-full bg-camera-bg/85 backdrop-blur-md border border-white/15 text-center">
              <p className="text-[12px] text-white">
                Đặt đơn thuốc phẳng trong khung, tránh lóa sáng
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Camera Dock */}
      <footer className="pt-3 pb-2 flex items-center justify-between px-2 z-20">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file && apiConnected) {
              void handleRealUpload(file)
            } else {
              triggerScan(scenario)
            }
            e.target.value = ""
          }}
        />
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            if (apiConnected) {
              fileInputRef.current?.click()
            } else {
              triggerScan(scenario)
            }
          }}
          className="flex flex-col items-center gap-1.5 text-white/90 hover:text-white cursor-pointer"
        >
          <div className="w-12 h-12 rounded-xl bg-white text-primary flex items-center justify-center shadow">
            <AppIcon name="upload-pdf" size={26} />
          </div>
          <span className="text-[11px] font-semibold">Chọn ảnh / PDF</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => triggerScan(scenario)}
          aria-label="Chụp ảnh đơn thuốc"
          className="w-20 h-20 rounded-full border-4 border-secondary p-1 flex items-center justify-center cursor-pointer shadow-[0_0_24px_rgba(0,168,150,0.35)]"
        >
          <span className="w-full h-full rounded-full bg-white block shadow-md" />
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() =>
            showToast("Giữ máy thẳng, đủ ánh sáng và chụp rõ tên thuốc + liều dùng")
          }
          className="flex flex-col items-center gap-1.5 text-white/90 hover:text-white min-w-[72px] cursor-pointer"
        >
          <div className="w-12 h-12 rounded-full bg-white/15 border border-white/20 flex items-center justify-center">
            <Lightbulb className="w-5 h-5 text-secondary" />
          </div>
          <span className="text-[11px] font-semibold">Mẹo chụp</span>
        </motion.button>
      </footer>

      {/* AI Scan Skeleton Shimmer Overlay (~1.2s) */}
      <AnimatePresence>{scanning && <AiScanSkeleton mode={scenario} />}</AnimatePresence>
    </div>
  )
}

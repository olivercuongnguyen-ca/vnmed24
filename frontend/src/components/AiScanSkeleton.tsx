import { motion } from "framer-motion"
import { Sparkles } from "lucide-react"

export function AiScanSkeleton({ mode }: { mode: "4a" | "4b" }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 bg-surface flex flex-col"
    >
      <div className="px-4 pt-[calc(var(--preview-status-bar-h)+var(--sat)+1rem)] pb-4 bg-white border-b border-outline-variant flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full bg-ai-gradient flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4 text-white animate-pulse" />
        </div>
        <div>
          <h2 className="text-[15px] font-bold text-primary">AI đang quét đơn thuốc...</h2>
          <p className="text-[12px] text-on-surface-muted">
            {mode === "4a"
              ? "Đang nhận diện thuốc & đối chiếu kho nội bộ"
              : "Đang kiểm tra tồn kho thực tế VNMED24"}
          </p>
        </div>
      </div>

      <div className="flex-1 p-4 flex flex-col gap-4 overflow-hidden">
        {/* Scanning Prescription Preview */}
        <div className="relative h-48 rounded-2xl overflow-hidden border border-secondary/40 bg-camera-bg shadow-card">
          <img
            src="/assets/prescription-sample.png"
            alt="Đang quét đơn thuốc"
            className="w-full h-full object-cover opacity-70"
          />
          <motion.div
            initial={{ y: -20 }}
            animate={{ y: 200 }}
            transition={{ duration: 1.05, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
            className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-secondary to-transparent shadow-[0_0_20px_rgba(0,168,150,0.95)]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-secondary/10 via-transparent to-camera-bg/60" />
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-camera-bg/85 border border-secondary/50 text-white text-[11px] font-semibold">
            <span className="w-2 h-2 rounded-full bg-secondary animate-ping" />
            OCR Tiếng Việt &amp; RAG Dược thư
          </span>
        </div>

        {/* Skeleton Shimmer Cards */}
        <div className="flex flex-col gap-3">
          <div className="h-4 w-32 rounded-full shimmer-skeleton" />
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-outline-variant p-4 shadow-card flex flex-col gap-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 flex flex-col gap-2">
                  <div className="h-4 w-2/3 rounded-md shimmer-skeleton" />
                  <div className="h-3 w-1/2 rounded-md shimmer-skeleton" />
                </div>
                <div className="h-5 w-20 rounded-md shimmer-skeleton shrink-0" />
              </div>
              <div className="flex items-center justify-between pt-1">
                <div className="h-5 w-20 rounded-full shimmer-skeleton" />
                <div className="h-5 w-28 rounded-full shimmer-skeleton" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Summary Shimmer */}
      <div className="px-4 pt-4 pb-[max(20px,var(--sab))] bg-white border-t border-outline-variant flex flex-col gap-2.5">
        <div className="h-4 w-full rounded-md shimmer-skeleton" />
        <div className="h-12 w-full rounded-xl shimmer-skeleton" />
      </div>
    </motion.div>
  )
}

import { motion } from "framer-motion"
import { Sparkles } from "lucide-react"

export function AiScanSkeleton({ mode }: { mode: "4a" | "4b" }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="absolute inset-0 z-50 bg-[#F4F8FB] flex flex-col"
    >
      <div className="px-4 pt-[calc(var(--preview-status-bar-h)+var(--sat)+1rem)] pb-4 bg-white border-b border-slate-200/80 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full bg-[#00A896] flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4 text-white" strokeWidth={1.75} />
        </div>
        <div>
          <h2 className="text-[15px] font-bold text-[#00529B]">AI đang quét đơn thuốc...</h2>
          <p className="text-[12px] text-[#5B697E]">
            {mode === "4a"
              ? "Đang nhận diện thuốc & đối chiếu kho nội bộ"
              : "Đang kiểm tra tồn kho thực tế VNMED24"}
          </p>
        </div>
      </div>

      <div className="flex-1 p-4 flex flex-col gap-4 overflow-hidden">
        {/* Scanning Prescription Preview */}
        <div className="relative h-48 rounded-2xl overflow-hidden border border-slate-200/80 bg-[#070D14]">
          <img
            src="/assets/prescription-sample.png"
            alt="Đang quét đơn thuốc"
            className="w-full h-full object-cover opacity-70"
          />
          <motion.div
            initial={{ y: -8 }}
            animate={{ y: 192 }}
            transition={{ duration: 1.05, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
            className="absolute left-0 right-0 h-0.5 bg-[#00A896]"
          />
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/85 border border-white/15 text-white text-[11px] font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00A896]" />
            OCR Tiếng Việt &amp; RAG Dược thư
          </span>
        </div>

        {/* Skeleton Shimmer Cards */}
        <div className="flex flex-col gap-3">
          <div className="h-4 w-32 rounded-full shimmer-skeleton" />
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-2.5"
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
      <div className="px-4 pt-4 pb-[max(20px,var(--sab))] bg-white border-t border-slate-200/80 flex flex-col gap-2.5">
        <div className="h-4 w-full rounded-md shimmer-skeleton" />
        <div className="h-11 w-full rounded-xl shimmer-skeleton" />
      </div>
    </motion.div>
  )
}

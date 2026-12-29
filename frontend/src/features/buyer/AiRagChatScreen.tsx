import { useEffect, useRef, useState } from "react"
import { BookOpen, Info, Pill, Send } from "lucide-react"
import { motion } from "framer-motion"
import { BottomSheet } from "../../components/BottomSheet"
import { SubHeader } from "../../components/TopHeader"
import { useDemoApp } from "../../context/DemoAppContext"
import { RAG_QUICK_PROMPTS } from "../../mocks/demoData"
import type { RagCitation } from "../../types/pharmacy"

export function AiRagChatScreen() {
  const { goBack, ragMessages, ragLoading, askAiRag } = useDemoApp()
  const [input, setInput] = useState("")
  const [citation, setCitation] = useState<RagCitation | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    })
  }, [ragMessages, ragLoading])

  const handleSend = () => {
    if (!input.trim()) return
    askAiRag(input)
    setInput("")
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-surface overflow-hidden">
      <SubHeader
        title="Hỏi đáp Thuốc AI"
        subtitle="Tra cứu Dược Thư Quốc Gia"
        onBack={goBack}
        leftSlot={
          <div className="w-8 h-8 rounded-full border border-outline-variant bg-white p-1 flex items-center justify-center shrink-0">
            <img
              src="/assets/vnmed24-mark.png"
              alt="VNMED24 AI"
              className="w-full h-full object-contain"
            />
          </div>
        }
      />

      {/* Chat Thread */}
      <main
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-4"
      >
        <div className="app-container-narrow px-4 pt-3.5 flex flex-col gap-3.5">
        {ragMessages.map((msg) => {
          if (msg.sender === "user") {
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-end"
              >
                <div className="max-w-[82%] bg-primary text-white rounded-2xl rounded-br-sm px-4 py-3 shadow-sm">
                  <p className="text-[13.5px] leading-relaxed">{msg.text}</p>
                </div>
              </motion.div>
            )
          }

          return (
            <motion.article
              key={msg.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-surface-card rounded-2xl border border-outline-variant p-4 shadow-card flex flex-col gap-3"
            >
              <header className="flex items-center gap-2 pb-2.5 border-b border-outline-variant">
                <Pill className="w-4 h-4 text-secondary-deep shrink-0" />
                <h2 className="text-[14.5px] font-bold text-on-surface">{msg.title}</h2>
              </header>

              {msg.sections && (
                <div className="flex flex-col gap-2.5 text-[13px] leading-relaxed">
                  <div className="flex flex-col gap-1">
                    <span className="self-start px-2 py-0.5 rounded bg-primary-container text-on-primary-container text-[11px] font-semibold">
                      Chỉ định
                    </span>
                    <p className="text-on-surface">{msg.sections.indication}</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="self-start px-2 py-0.5 rounded bg-secondary-container text-on-secondary-container text-[11px] font-semibold">
                      Cách dùng
                    </span>
                    <p className="text-on-surface">{msg.sections.usage}</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="self-start px-2 py-0.5 rounded bg-info-container text-on-info-container text-[11px] font-semibold">
                      Bảo quản
                    </span>
                    <p className="text-on-surface">{msg.sections.storage}</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="self-start px-2 py-0.5 rounded bg-warning-container text-on-warning-container text-[11px] font-semibold">
                      Lưu ý
                    </span>
                    <p className="text-on-surface">{msg.sections.caution}</p>
                  </div>
                </div>
              )}

              {msg.citation && (
                <footer className="pt-2.5 border-t border-outline-variant">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setCitation(msg.citation ?? null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-outline-variant text-primary text-[11px] font-semibold hover:bg-primary-container transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>
                      {msg.citation.source} • Trang {msg.citation.page} • Xem nguồn
                    </span>
                  </motion.button>
                </footer>
              )}
            </motion.article>
          )
        })}

        {ragLoading && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-outline-variant p-4 shadow-card flex flex-col gap-2.5"
          >
            <div className="h-4 w-2/3 rounded shimmer-skeleton" />
            <div className="h-3 w-full rounded shimmer-skeleton" />
            <div className="h-3 w-5/6 rounded shimmer-skeleton" />
          </motion.div>
        )}
        </div>
      </main>

      {/* Quick Prompts + Pinned Disclaimer + Input Dock */}
      <section className="shrink-0 bg-surface-card border-t border-outline-variant shadow-[0_-4px_16px_rgba(0,82,155,0.06)] z-30">
        <div className="app-container-narrow px-3 pt-2 pb-1.5 flex gap-1.5 overflow-x-auto no-scrollbar">
          {RAG_QUICK_PROMPTS.map((prompt) => (
            <motion.button
              key={prompt}
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => askAiRag(prompt)}
              className="shrink-0 px-2.5 py-1 rounded-full bg-surface border border-outline-variant text-[11px] font-medium text-primary hover:bg-primary-container transition-colors cursor-pointer"
            >
              {prompt}
            </motion.button>
          ))}
        </div>

        <div className="bg-warning-container/85 py-1.5 border-y border-warning/20">
          <div className="app-container-narrow px-4 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-on-warning-container shrink-0" />
            <p className="text-[11px] text-on-warning-container font-medium">
              Chỉ mang tính tham khảo. Không kê đơn hoặc đổi liều.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSend()
          }}
          className="app-container-narrow px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập tên thuốc hoặc câu hỏi..."
            className="flex-1 h-10 rounded-full border border-outline-variant bg-surface px-4 text-[13.5px] text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <motion.button
            type="submit"
            whileTap={{ scale: 0.92 }}
            aria-label="Gửi câu hỏi"
            className="w-10 h-10 rounded-full bg-primary hover:bg-primary-mid text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </motion.button>
        </form>
      </section>

      {/* Citation Bottom Sheet */}
      <BottomSheet
        open={Boolean(citation)}
        onClose={() => setCitation(null)}
        title="Trích dẫn nguồn y khoa"
        subtitle={
          citation ? `${citation.source} • Trang ${citation.page}` : undefined
        }
        heightClass="max-h-[52%]"
      >
        {citation && (
          <div className="bg-surface rounded-2xl border border-outline-variant p-4 text-[13.5px] leading-relaxed text-on-surface">
            {citation.excerpt}
          </div>
        )}
      </BottomSheet>
    </div>
  )
}

import { useEffect, useRef, useState } from "react"
import { BookOpen, Info, Pill, Send } from "lucide-react"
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
    <div className="flex-1 min-h-0 flex flex-col bg-[#F4F8FB] overflow-hidden">
      <SubHeader
        title="Hỏi đáp Thuốc AI"
        subtitle="Tra cứu Dược Thư Quốc Gia"
        onBack={goBack}
        leftSlot={
          <div className="w-8 h-8 rounded-full border border-slate-200/80 bg-white p-1 flex items-center justify-center shrink-0">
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
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[82%] bg-[#00529B] text-white rounded-2xl rounded-br-sm px-4 py-2.5">
                    <p className="text-[13.5px] leading-relaxed">{msg.text}</p>
                  </div>
                </div>
              )
            }

            return (
              <article
                key={msg.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3"
              >
                <header className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                  <Pill className="w-4 h-4 text-[#00A896] shrink-0" strokeWidth={1.75} />
                  <h2 className="text-[14.5px] font-semibold text-[#1E293B]">{msg.title}</h2>
                </header>

                {msg.sections && (
                  <div className="flex flex-col gap-2.5 text-[13px] leading-relaxed">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Chỉ định
                      </span>
                      <p className="text-[#1E293B]">{msg.sections.indication}</p>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Cách dùng
                      </span>
                      <p className="text-[#1E293B]">{msg.sections.usage}</p>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Bảo quản
                      </span>
                      <p className="text-[#1E293B]">{msg.sections.storage}</p>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#B45309]">
                        Lưu ý
                      </span>
                      <p className="text-[#1E293B]">{msg.sections.caution}</p>
                    </div>
                  </div>
                )}

                {msg.citation && (
                  <footer className="pt-2.5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setCitation(msg.citation ?? null)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F4F8FB] border border-slate-200/80 text-[#00529B] text-[11px] leading-4 font-semibold hover:bg-[#EFF6FF] active:scale-[0.98] transition-[transform,background-color] duration-150 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span className="tabular-nums">
                        {msg.citation.source} • Trang {msg.citation.page} • Xem nguồn
                      </span>
                    </button>
                  </footer>
                )}
              </article>
            )
          })}

          {ragLoading && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-2.5">
              <div className="h-4 w-2/3 rounded shimmer-skeleton" />
              <div className="h-3 w-full rounded shimmer-skeleton" />
              <div className="h-3 w-5/6 rounded shimmer-skeleton" />
            </div>
          )}
        </div>
      </main>

      {/* Quick Prompts + Pinned Disclaimer + Input Dock */}
      <section className="shrink-0 bg-white border-t border-slate-200/80 z-30">
        <div className="app-container-narrow px-3 pt-2 pb-1.5 flex gap-1.5 overflow-x-auto no-scrollbar">
          {RAG_QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => askAiRag(prompt)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-[#F4F8FB] border border-slate-200/80 text-[11.5px] font-medium text-[#00529B] hover:bg-[#EFF6FF] active:scale-[0.98] transition-[transform,background-color] duration-150 cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="bg-[#FFFBEB] py-1.5 border-y border-[#FCD34D]/60">
          <div className="app-container-narrow px-4 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#B45309] shrink-0" strokeWidth={1.75} />
            <p className="text-[11px] text-[#92400E] font-medium">
              Chỉ mang tính tham khảo. Không kê đơn hoặc đổi liều.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSend()
          }}
          className="app-container-narrow px-3 pt-2.5 pb-[max(16px,var(--sab))] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập tên thuốc hoặc câu hỏi..."
            className="flex-1 h-10 rounded-full border border-slate-200/80 bg-[#F4F8FB] px-4 text-[13.5px] text-[#1E293B] placeholder:text-slate-400 focus:border-[#00529B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00529B]/15"
          />
          <button
            type="submit"
            aria-label="Gửi câu hỏi"
            className="w-10 h-10 rounded-full bg-[#00529B] hover:bg-[#004482] text-white flex items-center justify-center shrink-0 cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            <Send className="w-4 h-4" strokeWidth={1.75} />
          </button>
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
          <div className="bg-[#F4F8FB] rounded-2xl border border-slate-200/80 p-4 text-[13.5px] leading-relaxed text-[#1E293B]">
            {citation.excerpt}
          </div>
        )}
      </BottomSheet>
    </div>
  )
}

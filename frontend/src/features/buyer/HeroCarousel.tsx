import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import type { PanInfo } from "framer-motion"
import bannerDocDonAI from "../../assets/banner-1-doc-don-ai.png"
import bannerDuocSi from "../../assets/banner-2-duoc-si-tu-van.png"
import bannerGiaoThuoc from "../../assets/banner-3-giao-thuoc-gpp.png"
import { useDemoApp } from "../../context/DemoAppContext"

interface HeroSlide {
  id: string
  image: string
  alt: string
  onAction: () => void
}

const SWIPE_THRESHOLD = 40

export function HeroCarousel() {
  const { navigate, revisedOrderSent } = useDemoApp()
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState<1 | -1>(1)
  const [paused, setPaused] = useState(false)
  const didDragRef = useRef(false)

  const slides: HeroSlide[] = [
    {
      id: "ai-scan",
      image: bannerDocDonAI,
      alt: "Đọc đơn thuốc thông minh bằng AI",
      onAction: () => navigate("buyer-camera"),
    },
    {
      id: "pharmacist-chat",
      image: bannerDuocSi,
      alt: "Đội ngũ Dược sĩ tư vấn & kiểm duyệt",
      onAction: () =>
        navigate(revisedOrderSent ? "buyer-chat-9b" : "buyer-chat-9a", "order-092"),
    },
    {
      id: "fast-delivery",
      image: bannerGiaoThuoc,
      alt: "Giao thuốc chuẩn GPP tận nơi",
      onAction: () => navigate("buyer-orders"),
    },
  ]

  useEffect(() => {
    if (paused) return
    const timer = window.setInterval(() => {
      setDirection(1)
      setIndex((prev) => (prev + 1) % slides.length)
    }, 4000)
    return () => window.clearInterval(timer)
  }, [paused, slides.length])

  const goTo = (next: number) => {
    const wrapped = (next + slides.length) % slides.length
    setDirection(wrapped >= index ? 1 : -1)
    setIndex(wrapped)
  }

  const handleDragStart = () => {
    didDragRef.current = false
  }

  const handleDrag = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 8) {
      didDragRef.current = true
    }
  }

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -SWIPE_THRESHOLD) {
      didDragRef.current = true
      setDirection(1)
      setIndex((prev) => (prev + 1) % slides.length)
    } else if (info.offset.x > SWIPE_THRESHOLD) {
      didDragRef.current = true
      setDirection(-1)
      setIndex((prev) => (prev - 1 + slides.length) % slides.length)
    }
    setPaused(false)
    window.setTimeout(() => {
      didDragRef.current = false
    }, 0)
  }

  const handleTap = (onAction: () => void) => {
    if (didDragRef.current) return
    onAction()
  }

  const slide = slides[index]

  return (
    <section
      aria-label="Banner nổi bật VNMED24"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      className="select-none"
    >
      <div className="relative aspect-[1493/640] w-full overflow-hidden rounded-[18px] bg-white shadow-[0_10px_28px_rgba(0,168,150,0.2)]">
        <AnimatePresence initial={false} mode="wait" custom={direction}>
          <motion.button
            key={slide.id}
            type="button"
            aria-label={slide.alt}
            custom={direction}
            initial={{ opacity: 0, x: direction * 48 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -48 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            onDragStart={handleDragStart}
            onDrag={handleDrag}
            onDragEnd={handleDragEnd}
            onClick={() => handleTap(slide.onAction)}
            className="absolute inset-0 block w-full h-full cursor-pointer overflow-hidden p-0 border-0 bg-transparent"
          >
            <img
              src={slide.image}
              alt={slide.alt}
              draggable={false}
              className="w-full h-full object-cover"
            />
          </motion.button>
        </AnimatePresence>
      </div>

      {/* Indicator Dots */}
      <div
        className="mt-2.5 flex items-center justify-center gap-1.5"
        role="tablist"
        aria-label="Chọn slide banner"
      >
        {slides.map((s, idx) => {
          const active = idx === index
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`Slide ${idx + 1}: ${s.alt}`}
              onClick={() => goTo(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                active ? "w-5 bg-[#00A896]" : "w-1.5 bg-[#00A896]/35"
              }`}
            />
          )
        })}
      </div>
    </section>
  )
}

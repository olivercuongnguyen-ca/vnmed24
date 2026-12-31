import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { PointerEvent, TransitionEvent } from "react"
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

const AUTOPLAY_MS = 5000
const TRANSITION_MS = 550
const SWIPE_THRESHOLD = 40

export function HeroCarousel() {
  const { navigate, revisedOrderSent } = useDemoApp()
  const [trackIndex, setTrackIndex] = useState(1)
  const [animated, setAnimated] = useState(true)
  const [paused, setPaused] = useState(false)
  const [isHidden, setIsHidden] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState(0)

  const pointerActiveRef = useRef(false)
  const pointerIdRef = useRef<number | null>(null)
  const dragStartXRef = useRef(0)
  const dragOffsetRef = useRef(0)
  const didDragRef = useRef(false)

  const slides: HeroSlide[] = useMemo(
    () => [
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
    ],
    [navigate, revisedOrderSent]
  )

  const extendedSlides = useMemo(
    () => [slides[slides.length - 1], ...slides, slides[0]],
    [slides]
  )

  const activeIndex = (trackIndex - 1 + slides.length) % slides.length

  // Preload & pre-decode all banners once to prevent frame drops or flash
  useEffect(() => {
    const sources = [bannerDocDonAI, bannerDuocSi, bannerGiaoThuoc]
    for (const src of sources) {
      const img = new Image()
      img.src = src
      if (typeof img.decode === "function") {
        img.decode().catch(() => {})
      }
    }
  }, [])

  // Pause autoplay while tab is hidden
  useEffect(() => {
    const handleVisibility = () => setIsHidden(document.hidden)
    document.addEventListener("visibilitychange", handleVisibility)
    return () => document.removeEventListener("visibilitychange", handleVisibility)
  }, [])

  const snapIfClone = useCallback(() => {
    if (trackIndex === slides.length + 1) {
      setAnimated(false)
      setTrackIndex(1)
    } else if (trackIndex === 0) {
      setAnimated(false)
      setTrackIndex(slides.length)
    }
  }, [trackIndex, slides.length])

  // Fallback snap in case transitionend doesn't fire (e.g. reduced motion)
  useEffect(() => {
    if (trackIndex !== 0 && trackIndex !== slides.length + 1) return
    const timer = window.setTimeout(snapIfClone, TRANSITION_MS + 60)
    return () => window.clearTimeout(timer)
  }, [trackIndex, slides.length, snapIfClone])

  // Auto-advance every 5 seconds; resets whenever slide changes
  useEffect(() => {
    if (
      paused ||
      isDragging ||
      isHidden ||
      trackIndex === 0 ||
      trackIndex === slides.length + 1
    ) {
      return
    }
    const timer = window.setTimeout(() => {
      setAnimated(true)
      setTrackIndex((prev) => Math.min(prev + 1, slides.length + 1))
    }, AUTOPLAY_MS)
    return () => window.clearTimeout(timer)
  }, [trackIndex, paused, isDragging, isHidden, slides.length])

  const goTo = (idx: number) => {
    setAnimated(true)
    setTrackIndex(idx + 1)
  }

  const handleTransitionEnd = (e: TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.propertyName !== "transform") return
    snapIfClone()
  }

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (trackIndex === 0 || trackIndex === slides.length + 1) {
      snapIfClone()
    }
    pointerActiveRef.current = true
    pointerIdRef.current = e.pointerId
    dragStartXRef.current = e.clientX
    dragOffsetRef.current = 0
    didDragRef.current = false
    if (e.pointerType === "touch") {
      setPaused(true)
    }
  }

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointerActiveRef.current || pointerIdRef.current !== e.pointerId) return
    const dx = e.clientX - dragStartXRef.current
    if (!didDragRef.current && Math.abs(dx) > 8) {
      didDragRef.current = true
      setIsDragging(true)
      setAnimated(false)
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    if (didDragRef.current) {
      dragOffsetRef.current = dx
      setDragOffset(dx)
    }
  }

  const finishDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointerActiveRef.current || pointerIdRef.current !== e.pointerId) return
    pointerActiveRef.current = false
    pointerIdRef.current = null

    if (didDragRef.current) {
      const dx = dragOffsetRef.current
      setIsDragging(false)
      setAnimated(true)
      setDragOffset(0)
      dragOffsetRef.current = 0

      if (dx < -SWIPE_THRESHOLD) {
        setTrackIndex((prev) => Math.min(prev + 1, slides.length + 1))
      } else if (dx > SWIPE_THRESHOLD) {
        setTrackIndex((prev) => Math.max(prev - 1, 0))
      }

      window.setTimeout(() => {
        didDragRef.current = false
      }, 0)
    }

    if (e.pointerType === "touch") {
      setPaused(false)
    }
  }

  const handleTap = (onAction: () => void) => {
    if (didDragRef.current) return
    onAction()
  }

  return (
    <section
      aria-label="Banner nổi bật VNMED24"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="select-none"
    >
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className="relative isolate aspect-[1493/640] w-full overflow-hidden rounded-2xl bg-transparent shadow-xs touch-pan-y"
      >
        <div
          onTransitionEnd={handleTransitionEnd}
          className="flex h-full w-full gap-4"
          style={{
            transform: `translate3d(calc(${-trackIndex * 100}% + ${-trackIndex * 16 + dragOffset}px), 0, 0)`,
            transition: animated
              ? `transform ${TRANSITION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
              : "none",
            willChange: "transform",
          }}
        >
          {extendedSlides.map((item, slotIdx) => {
            const isClone = slotIdx === 0 || slotIdx === extendedSlides.length - 1
            return (
              <button
                key={`${item.id}-${slotIdx}`}
                type="button"
                aria-label={isClone ? undefined : item.alt}
                aria-hidden={isClone || undefined}
                tabIndex={isClone ? -1 : 0}
                onClick={() => handleTap(item.onAction)}
                className="relative block h-full w-full shrink-0 basis-full cursor-pointer overflow-hidden rounded-2xl border-0 bg-transparent p-0"
              >
                <img
                  src={item.image}
                  alt={isClone ? "" : item.alt}
                  loading="eager"
                  decoding="async"
                  draggable={false}
                  className="block h-full w-full object-cover select-none"
                />
              </button>
            )
          })}
        </div>
      </div>

      {/* Indicator Dots (capsule stays legible over teal arch or white canvas) */}
      <div className="mt-2 flex justify-center">
        <div
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 shadow-xs"
          role="tablist"
          aria-label="Chọn slide banner"
        >
          {slides.map((s, idx) => {
            const active = idx === activeIndex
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
      </div>
    </section>
  )
}

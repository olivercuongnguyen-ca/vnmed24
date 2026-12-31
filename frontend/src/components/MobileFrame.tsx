import { useEffect, useRef, useState } from "react"
import type { ReactNode } from "react"
import { Smartphone, SlidersHorizontal, X } from "lucide-react"
import { DeviceHomeIndicatorMock, DeviceStatusBarMock } from "./DeviceStatusBarMock"
import type { StatusBarStyle } from "./DeviceStatusBarMock"

const PREFS_STORAGE_KEY = "vnmed24-preview-prefs-v1"

interface PreviewPrefs {
  mockFrameEnabled: boolean
  statusBarStyle: StatusBarStyle
  homeIndicatorEnabled: boolean
}

interface QueryOverrides {
  preview?: StatusBarStyle
  frame?: boolean
  homeBar?: boolean
  hideToolbar: boolean
  hasExplicitPreview: boolean
}

function parseQueryOverrides(): QueryOverrides {
  if (typeof window === "undefined") {
    return { hideToolbar: false, hasExplicitPreview: false }
  }
  const params = new URLSearchParams(window.location.search)
  const rawPreview = params.get("preview")
  const rawFrame = params.get("frame")
  const rawHomeBar = params.get("homeBar")
  const rawToolbar = params.get("toolbar")

  const preview: StatusBarStyle | undefined =
    rawPreview === "notch" || rawPreview === "dynamic-island" || rawPreview === "off"
      ? rawPreview
      : undefined
  const frame: boolean | undefined =
    rawFrame === "1" || rawFrame === "true"
      ? true
      : rawFrame === "0" || rawFrame === "false"
        ? false
        : undefined
  const homeBar: boolean | undefined =
    rawHomeBar === "1" || rawHomeBar === "true"
      ? true
      : rawHomeBar === "0" || rawHomeBar === "false"
        ? false
        : undefined

  return {
    preview,
    frame,
    homeBar,
    hideToolbar: rawToolbar === "0" || rawToolbar === "false",
    hasExplicitPreview: preview !== undefined || frame !== undefined || homeBar !== undefined,
  }
}

function loadSavedPrefs(): PreviewPrefs | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PreviewPrefs>
    const statusBarStyle: StatusBarStyle =
      parsed.statusBarStyle === "notch" ||
      parsed.statusBarStyle === "dynamic-island" ||
      parsed.statusBarStyle === "off"
        ? parsed.statusBarStyle
        : "off"
    const homeIndicatorEnabled =
      typeof parsed.homeIndicatorEnabled === "boolean"
        ? parsed.homeIndicatorEnabled
        : statusBarStyle !== "off"
    return {
      mockFrameEnabled: Boolean(parsed.mockFrameEnabled),
      statusBarStyle,
      homeIndicatorEnabled,
    }
  } catch {
    return null
  }
}

function persistPrefs(prefs: PreviewPrefs): void {
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // ignore storage errors
  }
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false
  const nav = navigator as Navigator & { standalone?: boolean }
  return (
    window.matchMedia("(display-mode: standalone)").matches || Boolean(nav.standalone)
  )
}

function detectRealMobile(): boolean {
  if (typeof window === "undefined") return false
  const uaMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
  const coarse = window.matchMedia("(pointer: coarse)").matches
  return uaMobile && coarse
}

function detectLocalHost(): boolean {
  if (typeof window === "undefined") return false
  const host = window.location.hostname
  return (
    import.meta.env.DEV ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "[::1]"
  )
}

function clearPreviewQueryParams(): void {
  if (typeof window === "undefined") return
  try {
    const url = new URL(window.location.href)
    if (
      url.searchParams.has("preview") ||
      url.searchParams.has("homeBar") ||
      url.searchParams.has("frame")
    ) {
      url.searchParams.delete("preview")
      url.searchParams.delete("homeBar")
      url.searchParams.delete("frame")
      const nextUrl = `${url.pathname}${url.search}${url.hash}`
      window.history.replaceState(null, "", nextUrl)
    }
  } catch {
    // ignore history errors
  }
}

const STYLE_OPTIONS: { value: StatusBarStyle; label: string; shortLabel: string }[] = [
  { value: "off", label: "Tắt", shortLabel: "Tắt" },
  { value: "notch", label: "Notch (44px)", shortLabel: "Notch" },
  { value: "dynamic-island", label: "Island (54px)", shortLabel: "Island" },
]

export function MobileFrame({
  children,
  dark = false,
  statusBarSurface = "transparent",
}: {
  children: ReactNode
  dark?: boolean
  statusBarSurface?: "transparent" | "surface"
}) {
  const [query] = useState<QueryOverrides>(() => parseQueryOverrides())
  const [isStandalone, setIsStandalone] = useState<boolean>(() => detectStandalone())
  const [isRealMobile] = useState<boolean>(() => detectRealMobile())
  const [isLocalHost] = useState<boolean>(() => detectLocalHost())
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== "undefined" ? window.innerWidth : 390
  )
  const [viewportHeight, setViewportHeight] = useState<number>(() =>
    typeof window !== "undefined" ? window.innerHeight : 844
  )

  const [savedPrefs, setSavedPrefs] = useState<PreviewPrefs | null>(() => loadSavedPrefs())
  const [userOverride, setUserOverride] = useState<PreviewPrefs | null>(null)
  const [menuOpen, setMenuOpen] = useState<boolean>(false)
  const popoverRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const onResize = () => {
      setViewportWidth(window.innerWidth)
      setViewportHeight(window.innerHeight)
    }
    const mq = window.matchMedia("(display-mode: standalone)")
    const onStandaloneChange = () => setIsStandalone(detectStandalone())

    window.addEventListener("resize", onResize)
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", onStandaloneChange)
    } else if (typeof mq.addListener === "function") {
      mq.addListener(onStandaloneChange)
    }
    return () => {
      window.removeEventListener("resize", onResize)
      if (typeof mq.removeEventListener === "function") {
        mq.removeEventListener("change", onStandaloneChange)
      } else if (typeof mq.removeListener === "function") {
        mq.removeListener(onStandaloneChange)
      }
    }
  }, [])

  const allowPreview =
    !isStandalone && (isLocalHost || !isRealMobile || query.hasExplicitPreview)

  const autoEnableMobilePreview = isLocalHost && viewportWidth <= 480

  const resolvedStatusBar: StatusBarStyle =
    userOverride !== null
      ? userOverride.statusBarStyle
      : query.preview !== undefined
        ? query.preview
        : savedPrefs !== null
          ? savedPrefs.statusBarStyle
          : autoEnableMobilePreview
            ? "dynamic-island"
            : "off"

  const resolvedHomeIndicator: boolean =
    userOverride !== null
      ? userOverride.homeIndicatorEnabled
      : query.homeBar !== undefined
        ? query.homeBar
        : query.preview !== undefined
          ? query.preview !== "off"
          : savedPrefs !== null
            ? savedPrefs.homeIndicatorEnabled
            : autoEnableMobilePreview

  const resolvedMockFrame: boolean =
    userOverride !== null
      ? userOverride.mockFrameEnabled
      : query.frame !== undefined
        ? query.frame
        : savedPrefs !== null
          ? savedPrefs.mockFrameEnabled
          : false

  const effectiveStatusBar: StatusBarStyle = allowPreview ? resolvedStatusBar : "off"
  const effectiveHomeIndicator: boolean = allowPreview && resolvedHomeIndicator
  const applyDesktopMockFrame =
    allowPreview && resolvedMockFrame && viewportWidth >= 520

  useEffect(() => {
    const heightValue =
      effectiveStatusBar === "notch"
        ? "44px"
        : effectiveStatusBar === "dynamic-island"
          ? "54px"
          : "0px"
    document.documentElement.style.setProperty("--preview-status-bar-h", heightValue)
    document.documentElement.style.setProperty(
      "--preview-home-indicator-h",
      effectiveHomeIndicator ? "20px" : "0px"
    )
  }, [effectiveStatusBar, effectiveHomeIndicator])

  useEffect(() => {
    if (!menuOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener("pointerdown", handlePointerDown)
    return () => document.removeEventListener("pointerdown", handlePointerDown)
  }, [menuOpen])

  const commitPrefs = (next: PreviewPrefs) => {
    setUserOverride(next)
    setSavedPrefs(next)
    persistPrefs(next)
    clearPreviewQueryParams()
  }

  const handleSelectStyle = (nextStyle: StatusBarStyle, autoClose = false) => {
    commitPrefs({
      mockFrameEnabled: resolvedMockFrame,
      statusBarStyle: nextStyle,
      homeIndicatorEnabled: nextStyle !== "off",
    })
    if (autoClose) setMenuOpen(false)
  }

  const handleToggleHomeBar = () => {
    commitPrefs({
      mockFrameEnabled: resolvedMockFrame,
      statusBarStyle: resolvedStatusBar,
      homeIndicatorEnabled: !resolvedHomeIndicator,
    })
  }

  const handleToggleFrame = (autoClose = false) => {
    const nextFrame = !resolvedMockFrame
    const nextStyle =
      nextFrame && resolvedStatusBar === "off" ? "dynamic-island" : resolvedStatusBar
    const nextHome =
      nextFrame && resolvedStatusBar === "off" ? true : resolvedHomeIndicator
    commitPrefs({
      mockFrameEnabled: nextFrame,
      statusBarStyle: nextStyle,
      homeIndicatorEnabled: nextHome,
    })
    if (autoClose) setMenuOpen(false)
  }

  const isDesktopWide = viewportWidth >= 1024
  const isTablet = viewportWidth >= 640 && viewportWidth < 1024
  const showToolbar = allowPreview && !query.hideToolbar

  const frameContent = (
    <div
      id="vnmed24-pwa-frame"
      data-mock-frame={applyDesktopMockFrame ? "true" : "false"}
      className={
        applyDesktopMockFrame
          ? `relative w-full max-w-[440px] h-[min(900px,calc(100dvh-76px))] rounded-[44px] ring-[8px] ring-slate-900 shadow-2xl overflow-clip flex flex-col [transform:translate3d(0,0,0)] ${
              dark ? "bg-[#070D14]" : "bg-surface"
            }`
          : `fixed top-0 bottom-0 left-0 -right-[2px] overflow-clip flex flex-col ${
              dark ? "bg-[#070D14]" : "bg-surface"
            }`
      }
    >
      <DeviceStatusBarMock
        visible={allowPreview && effectiveStatusBar !== "off"}
        styleType={effectiveStatusBar}
        variant={dark ? "dark" : "light"}
        surface={statusBarSurface}
      />
      {children}
      <DeviceHomeIndicatorMock
        visible={effectiveHomeIndicator}
        variant={dark ? "dark" : "light"}
      />
    </div>
  )

  return (
    <div
      className={
        applyDesktopMockFrame
          ? "min-h-[100dvh] w-full bg-slate-200/80 flex flex-col items-center justify-center px-4 py-3 gap-2.5"
          : "w-full min-h-[100dvh]"
      }
    >
      {/* Desktop wide + Mock Frame ON: inline horizontal bar above device frame */}
      {showToolbar && isDesktopWide && applyDesktopMockFrame && (
        <div
          data-testid="preview-toolbar"
          data-layout="desktop-bar"
          className="vnmed-preview-only z-[75] inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-slate-200 shadow-md text-[12px] text-slate-700"
        >
          <span className="font-mono text-[11px] font-medium text-slate-500 tabular-nums px-1">
            {viewportWidth}×{viewportHeight}
          </span>
          <span className="w-px h-4 bg-slate-200" />
          <button
            type="button"
            onClick={() => handleToggleFrame(false)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#00529B] text-white font-semibold cursor-pointer hover:opacity-90 transition-opacity"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Frame 440px</span>
          </button>
          <div className="inline-flex items-center p-0.5 rounded-full bg-slate-100 border border-slate-200/80">
            {STYLE_OPTIONS.map((opt) => {
              const active = resolvedStatusBar === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelectStyle(opt.value, false)}
                  className={`px-2.5 py-1 rounded-full font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#00A896] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.shortLabel}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={handleToggleHomeBar}
            className={`px-2.5 py-1 rounded-full border text-[11.5px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
              resolvedHomeIndicator
                ? "bg-[#F0FDFA] border-[#00A896]/50 text-[#00897B]"
                : "bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800"
            }`}
          >
            Home Bar
          </button>
        </div>
      )}

      {frameContent}

      {/* Adaptive floating Preview trigger for Desktop (frame off), Tablet, and Mobile */}
      {showToolbar && !(isDesktopWide && applyDesktopMockFrame) && (
        <>
          {menuOpen && (
            <div
              data-testid="preview-toolbar-backdrop"
              aria-hidden="true"
              onClick={() => setMenuOpen(false)}
              className="vnmed-preview-only fixed inset-0 z-[74] bg-transparent touch-manipulation"
            />
          )}
          <div
            ref={popoverRef}
            data-testid="preview-toolbar"
            data-layout={isDesktopWide ? "desktop-pill" : isTablet ? "tablet-pill" : "mobile-tab"}
            className={
              isDesktopWide
                ? "vnmed-preview-only fixed bottom-3 left-3 z-[75]"
                : isTablet
                  ? "vnmed-preview-only fixed left-2.5 bottom-[calc(var(--nav-h)+var(--sab)+14px)] z-[75]"
                  : "vnmed-preview-only fixed left-0 top-1/2 -translate-y-1/2 z-[75]"
            }
          >
          {menuOpen && (
            <div
              className={`absolute bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl shadow-xl p-3 flex flex-col gap-2 min-w-[208px] ${
                isDesktopWide || isTablet ? "bottom-11 left-0" : "left-8 top-1/2 -translate-y-1/2"
              }`}
            >
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                <div className="flex flex-col">
                  <span className="text-[11.5px] font-bold text-slate-800 leading-tight">
                    Preview Safe Area
                  </span>
                  <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                    {viewportWidth}×{viewportHeight}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Đóng thanh Preview"
                  className="w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer touch-manipulation"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {viewportWidth >= 520 && (
                <button
                  type="button"
                  onClick={() => handleToggleFrame(true)}
                  className={`w-full inline-flex items-center justify-between px-3 py-1.5 rounded-xl border text-[12px] font-semibold cursor-pointer touch-manipulation transition-colors ${
                    resolvedMockFrame
                      ? "bg-[#EFF6FF] border-[#00529B]/40 text-[#00529B]"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Frame 440px</span>
                  </span>
                  <span className="text-[10.5px] font-bold">
                    {resolvedMockFrame ? "BẬT" : "TẮT"}
                  </span>
                </button>
              )}

              <div className="flex flex-col gap-1">
                {STYLE_OPTIONS.map((opt) => {
                  const active = resolvedStatusBar === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectStyle(opt.value, true)}
                      className={`w-full text-left px-3 py-1.5 rounded-xl text-[12px] font-semibold transition-colors cursor-pointer touch-manipulation ${
                        active
                          ? "bg-[#00A896] text-white"
                          : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={handleToggleHomeBar}
                className={`w-full inline-flex items-center justify-between px-3 py-1.5 rounded-xl border text-[12px] font-semibold cursor-pointer touch-manipulation transition-colors ${
                  resolvedHomeIndicator
                    ? "bg-[#F0FDFA] border-[#00A896]/50 text-[#00897B]"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span>Home Bar (20px)</span>
                <span className="text-[10.5px] font-bold">
                  {resolvedHomeIndicator ? "BẬT" : "TẮT"}
                </span>
              </button>
            </div>
          )}

          {isDesktopWide || isTablet ? (
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Mở công cụ Preview Safe Area"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 hover:bg-white backdrop-blur-md border border-slate-200 shadow-md text-[11.5px] font-semibold text-slate-700 cursor-pointer touch-manipulation transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#00A896]" />
              <span>Preview</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Mở công cụ Preview Safe Area"
              className="w-7 h-10 rounded-r-xl bg-[#00529B]/90 hover:bg-[#00529B] text-white border border-l-0 border-white/40 shadow-md flex items-center justify-center cursor-pointer touch-manipulation transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          )}
          </div>
        </>
      )}
    </div>
  )
}

import { AnimatePresence, motion } from "framer-motion"
import { useDemoApp } from "../context/DemoAppContext"
import type { ScreenId } from "../types/pharmacy"
import { AppIcon } from "./AppIcon"

const CAMERA_FAB_SCREENS: ScreenId[] = ["buyer-home", "buyer-orders", "buyer-profile"]

export function CameraFab() {
  const { role, screen, navigate } = useDemoApp()
  const visible = role === "buyer" && CAMERA_FAB_SCREENS.includes(screen)

  return (
    <div className="pointer-events-none fixed bottom-0 left-0 right-0 w-full z-50">
      <div className="app-container relative">
        <AnimatePresence initial={false}>
          {visible && (
            <motion.button
              key="camera-fab"
              type="button"
              initial={{ scale: 0.82, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.82, opacity: 0, y: 12 }}
              whileTap={{ scale: 0.92 }}
              whileHover={{ scale: 1.04 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => navigate("buyer-camera")}
              aria-label="Chụp đơn thuốc"
              className="pointer-events-auto absolute bottom-[calc(var(--sab)+84px)] right-4 md:right-6 w-14 h-14 rounded-[16px] bg-primary hover:bg-primary-mid shadow-[0_8px_22px_rgba(0,82,155,0.34)] flex items-center justify-center cursor-pointer active:scale-95"
            >
              <AppIcon name="camera" size={28} variant="white" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

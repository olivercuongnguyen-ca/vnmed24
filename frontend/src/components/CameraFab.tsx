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
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              onClick={() => navigate("buyer-camera")}
              aria-label="Chụp đơn thuốc"
              className="pointer-events-auto absolute bottom-[calc(var(--nav-h)+var(--sab)+16px)] right-4 md:right-6 w-14 h-14 rounded-2xl bg-[#00529B] hover:bg-[#004482] shadow-md flex items-center justify-center cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
            >
              <AppIcon name="camera" size={26} variant="white" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

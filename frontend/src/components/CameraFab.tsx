import { motion } from "framer-motion"
import { useDemoApp } from "../context/DemoAppContext"
import type { ScreenId } from "../types/pharmacy"
import { AppIcon } from "./AppIcon"

const CAMERA_FAB_SCREENS: ScreenId[] = ["buyer-home", "buyer-orders", "buyer-profile"]

export function CameraFab() {
  const { role, screen, navigate } = useDemoApp()

  if (role !== "buyer" || !CAMERA_FAB_SCREENS.includes(screen)) return null

  return (
    <div className="pointer-events-none fixed bottom-0 left-0 right-0 w-full z-50">
      <div className="app-container relative">
        <motion.button
          type="button"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileTap={{ scale: 0.92 }}
          whileHover={{ scale: 1.04 }}
          transition={{ type: "spring", stiffness: 420, damping: 26 }}
          onClick={() => navigate("buyer-camera")}
          aria-label="Chụp đơn thuốc"
          className="pointer-events-auto absolute bottom-[calc(84px+env(safe-area-inset-bottom))] right-4 md:right-6 w-14 h-14 rounded-[16px] bg-primary hover:bg-primary-mid shadow-[0_8px_22px_rgba(0,82,155,0.34)] flex items-center justify-center cursor-pointer active:scale-95"
        >
          <AppIcon name="camera" size={28} variant="white" />
        </motion.button>
      </div>
    </div>
  )
}

import { Camera } from "lucide-react"
import { motion } from "framer-motion"
import { useDemoApp } from "../context/DemoAppContext"
import type { ScreenId } from "../types/pharmacy"

const CAMERA_FAB_SCREENS: ScreenId[] = ["buyer-home", "buyer-orders", "buyer-profile"]

export function CameraFab() {
  const { role, screen, navigate } = useDemoApp()

  if (role !== "buyer" || !CAMERA_FAB_SCREENS.includes(screen)) return null

  return (
    <motion.button
      type="button"
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileTap={{ scale: 0.92 }}
      whileHover={{ scale: 1.04 }}
      transition={{ type: "spring", stiffness: 420, damping: 26 }}
      onClick={() => navigate("buyer-camera")}
      aria-label="Chụp đơn thuốc"
      className="absolute bottom-[84px] right-4 w-14 h-14 rounded-[16px] bg-primary hover:bg-primary-mid shadow-[0_8px_22px_rgba(0,82,155,0.34)] flex items-center justify-center z-40 cursor-pointer active:scale-95"
    >
      <Camera className="w-6 h-6 text-white" strokeWidth={2.2} />
    </motion.button>
  )
}

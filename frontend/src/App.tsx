import { useLayoutEffect } from "react"
import { AnimatePresence, MotionConfig, motion } from "framer-motion"
import { BottomNav } from "./components/BottomNav"
import { BottomSheet } from "./components/BottomSheet"
import { CameraFab } from "./components/CameraFab"
import { OrderSuccessModal } from "./components/ConfirmModal"
import { MobileFrame } from "./components/MobileFrame"
import { TopHeader } from "./components/TopHeader"
import { DemoAppProvider, useDemoApp } from "./context/DemoAppContext"
import { LoginScreen } from "./features/auth/LoginScreen"
import { AiRagChatScreen } from "./features/buyer/AiRagChatScreen"
import { BuyerChatInboxScreen } from "./features/buyer/BuyerChatInboxScreen"
import { BuyerChatScreen } from "./features/buyer/BuyerChatScreen"
import { BuyerHomeScreen } from "./features/buyer/BuyerHomeScreen"
import { BuyerOrdersScreen } from "./features/buyer/BuyerOrdersScreen"
import { BuyerProfileScreen } from "./features/buyer/BuyerProfileScreen"
import { CameraScanScreen } from "./features/buyer/CameraScanScreen"
import { OrderTrackingScreen } from "./features/buyer/OrderTrackingScreen"
import { QuoteReviewScreen } from "./features/buyer/QuoteReviewScreen"
import { ConsultInboxScreen } from "./features/pharmacist/ConsultInboxScreen"
import { OrderApprovalScreen } from "./features/pharmacist/OrderApprovalScreen"
import { PharmacistChatScreen } from "./features/pharmacist/PharmacistChatScreen"
import { PharmacistProfileScreen } from "./features/pharmacist/PharmacistProfileScreen"
import {
  PharmacistInventoryScreen,
  PharmacistQueueScreen,
  PharmacistReturnsScreen,
} from "./features/pharmacist/PharmacistQueueScreen"
import { ReviseOrderScreen } from "./features/pharmacist/ReviseOrderScreen"
import { ShipperDeliveryScreen } from "./features/shipper/ShipperDeliveryScreen"

function ScreenRouter() {
  const {
    screen,
    navDirection,
    successModal,
    closeSuccessModal,
    navigate,
    originalRxOpen,
    setOriginalRxOpen,
    activeOrder,
    toastMessage,
  } = useDemoApp()

  const renderScreen = () => {
    switch (screen) {
      case "login":
        return <LoginScreen />
      case "buyer-home":
        return <BuyerHomeScreen />
      case "buyer-orders":
        return <BuyerOrdersScreen />
      case "buyer-profile":
        return <BuyerProfileScreen />
      case "buyer-camera":
        return <CameraScanScreen />
      case "buyer-quote-4a":
        return <QuoteReviewScreen mode="4a" />
      case "buyer-quote-4b":
        return <QuoteReviewScreen mode="4b" />
      case "buyer-tracking-4d":
        return <OrderTrackingScreen />
      case "buyer-ai-rag":
        return <AiRagChatScreen />
      case "buyer-chat-list":
        return <BuyerChatInboxScreen />
      case "buyer-chat-9a":
        return <BuyerChatScreen mode="9a" />
      case "buyer-chat-9b":
        return <BuyerChatScreen mode="9b" />
      case "pharmacist-queue":
        return <PharmacistQueueScreen />
      case "pharmacist-approval-7":
        return <OrderApprovalScreen />
      case "pharmacist-consult-10":
        return <ConsultInboxScreen />
      case "pharmacist-chat-11":
        return <PharmacistChatScreen />
      case "pharmacist-revise-12":
        return <ReviseOrderScreen />
      case "pharmacist-inventory":
        return <PharmacistInventoryScreen />
      case "pharmacist-returns":
        return <PharmacistReturnsScreen />
      case "pharmacist-profile":
        return <PharmacistProfileScreen />
      case "shipper-delivery":
        return <ShipperDeliveryScreen />
    }
  }

  const isCameraScreen = screen === "buyer-camera"
  const showTopHeader = screen !== "login" && !isCameraScreen

  useLayoutEffect(() => {
    const html = document.documentElement
    const body = document.body
    const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')

    if (isCameraScreen) {
      html.classList.add("camera-active")
      html.style.backgroundColor = "#070D14"
      body.style.backgroundColor = "#070D14"
      themeMeta?.setAttribute("content", "#070D14")
    } else {
      html.classList.remove("camera-active")
      html.style.backgroundColor = ""
      body.style.backgroundColor = ""
      themeMeta?.setAttribute("content", "#F4F8FB")
    }

    return () => {
      html.classList.remove("camera-active")
      html.style.backgroundColor = ""
      body.style.backgroundColor = ""
      themeMeta?.setAttribute("content", "#F4F8FB")
    }
  }, [isCameraScreen])

  return (
    <MobileFrame dark={isCameraScreen}>
      {/* Global fixed TopHeader on all post-login screens except full-screen camera */}
      {showTopHeader && <TopHeader />}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={screen}
          initial={{ opacity: 0, x: isCameraScreen ? 0 : navDirection * 22 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: isCameraScreen ? 0 : navDirection * -16 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className={`flex-1 flex flex-col h-full min-h-0 overflow-hidden ${
            showTopHeader ? "pt-[60px]" : ""
          } ${isCameraScreen ? "bg-[#070D14]" : ""}`}
        >
          {renderScreen()}
        </motion.div>
      </AnimatePresence>

      {/* Buyer Camera FAB & Role Bottom Navigation */}
      <CameraFab />
      <BottomNav />

      {/* 4C Order Success Modal */}
      <OrderSuccessModal
        payload={successModal}
        onViewDetail={() => {
          const orderId = successModal?.orderId ?? "order-089"
          closeSuccessModal()
          navigate("buyer-tracking-4d", orderId)
        }}
        onGoHome={() => {
          closeSuccessModal()
          navigate("buyer-home")
        }}
      />

      {/* Original Prescription Image/PDF Viewer Sheet */}
      <BottomSheet
        open={originalRxOpen}
        onClose={() => setOriginalRxOpen(false)}
        title="Ảnh / PDF đơn thuốc gốc"
        subtitle={activeOrder.sourceFileName ?? "IMG_20261228_1023.jpg"}
        heightClass="max-h-[82%]"
      >
        <div className="bg-surface rounded-2xl border border-outline-variant p-2">
          <img
            src="/assets/prescription-sample.png"
            alt="Ảnh chụp đơn thuốc gốc"
            className="w-full rounded-xl object-cover aspect-[3/4]"
          />
        </div>
      </BottomSheet>

      {/* Lightweight Toast Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
            role="status"
            className={`fixed ${
              showTopHeader
                ? "top-[70px]"
                : "top-[calc(env(safe-area-inset-top)+60px)]"
            } left-4 right-4 z-[60] pointer-events-none flex justify-center`}
          >
            <div className="px-4 py-2 rounded-full bg-slate-900/90 backdrop-blur-md text-white text-[12px] font-semibold shadow-lg text-center">
              {toastMessage}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </MobileFrame>
  )
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <DemoAppProvider>
        <ScreenRouter />
      </DemoAppProvider>
    </MotionConfig>
  )
}

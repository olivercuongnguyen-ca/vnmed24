import { AnimatePresence, motion } from "framer-motion"
import { useDemoApp } from "../context/DemoAppContext"
import type { ScreenId } from "../types/pharmacy"
import { AppIcon } from "./AppIcon"
import type { AppIconName } from "./AppIcon"

const HIDE_BOTTOM_NAV: ScreenId[] = [
  "login",
  "buyer-camera",
  "buyer-ai-rag",
  "buyer-chat-9a",
  "buyer-chat-9b",
  "pharmacist-chat-11",
  "pharmacist-revise-12",
  "shipper-delivery",
]

export function BottomNav() {
  const {
    role,
    screen,
    navigate,
    setInventoryFilter,
    setBuyerOrderFilter,
    hasUnreadBuyerChat,
    hasUnreadPharmacistChat,
  } = useDemoApp()

  const hidden = HIDE_BOTTOM_NAV.includes(screen)

  const renderPharmacistNav = () => {
    const items: {
      id: ScreenId
      label: string
      icon: AppIconName
      badge?: boolean
      matchScreens: ScreenId[]
    }[] = [
      {
        id: "pharmacist-queue",
        label: "Hàng đợi",
        icon: "queue",
        matchScreens: ["pharmacist-queue", "pharmacist-approval-7"],
      },
      {
        id: "pharmacist-consult-10",
        label: "Tư vấn",
        icon: "chat",
        badge: hasUnreadPharmacistChat,
        matchScreens: ["pharmacist-consult-10"],
      },
      {
        id: "pharmacist-inventory",
        label: "Kho thuốc",
        icon: "order-clipboard",
        matchScreens: ["pharmacist-inventory"],
      },
      {
        id: "pharmacist-returns",
        label: "Hoàn trả",
        icon: "return",
        matchScreens: ["pharmacist-returns"],
      },
      {
        id: "pharmacist-profile",
        label: "Hồ Sơ",
        icon: "profile",
        matchScreens: ["pharmacist-profile"],
      },
    ]

    return (
      <motion.nav
        key="pharmacist-bottom-nav"
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        aria-label="Điều hướng Dược sĩ"
        className="fixed bottom-0 left-0 right-0 w-full min-h-[calc(var(--nav-h)+var(--sab))] bg-white border-t border-outline-variant shadow-[0_-4px_18px_rgba(0,168,150,0.08)] px-1.5 md:px-6 pt-2 pb-[var(--sab)] z-50 will-change-transform"
      >
        <div className="grid grid-cols-5 items-center pb-2 md:max-w-[560px] md:mx-auto">
          {items.map((item) => {
            const active = item.matchScreens.includes(screen)
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  if (item.id === "pharmacist-inventory") {
                    setInventoryFilter("all")
                  }
                  navigate(item.id)
                }}
                className={`relative flex flex-col items-center gap-1 py-1 rounded-xl cursor-pointer transition-colors ${
                  active
                    ? "text-secondary bg-secondary-container/75"
                    : "text-on-surface-muted hover:text-secondary"
                }`}
              >
                <span className="relative inline-flex items-center justify-center w-6 h-6">
                  <AppIcon
                    name={item.icon}
                    size={22}
                    variant={active ? "default" : "muted"}
                  />
                  {item.badge && (
                    <span
                      data-testid="pharmacist-consult-unread-dot"
                      className="w-2 h-2 rounded-full bg-error border border-white absolute -top-0.5 -right-1"
                    />
                  )}
                </span>
                <span
                  className={`text-[10.5px] leading-none whitespace-nowrap ${
                    active ? "font-bold" : "font-medium"
                  }`}
                >
                  {item.label}
                </span>
                {active && (
                  <motion.span
                    layoutId="pharm-nav-indicator"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    className="absolute -top-2 w-8 h-0.5 rounded-full bg-secondary"
                  />
                )}
              </motion.button>
            )
          })}
        </div>
      </motion.nav>
    )
  }

  // Buyer bottom navigation (pure white + center elevated gradient "Hỏi AI")
  const buyerIsHome = screen === "buyer-home"
  const buyerIsOrders =
    screen === "buyer-orders" ||
    screen === "buyer-quote-4a" ||
    screen === "buyer-quote-4b" ||
    screen === "buyer-tracking-4d"
  const buyerIsChat = screen === "buyer-chat-list"
  const buyerIsProfile = screen === "buyer-profile"

  const renderBuyerNav = () => (
    <motion.nav
      key="buyer-bottom-nav"
      initial={{ y: "100%", opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: "100%", opacity: 0 }}
      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Điều hướng chính"
      className="fixed bottom-0 left-0 right-0 w-full min-h-[calc(var(--nav-h)+var(--sab))] bg-white border-t border-outline-variant shadow-[0_-4px_18px_rgba(0,168,150,0.08)] px-2 md:px-6 pt-2 pb-[var(--sab)] z-50 will-change-transform"
    >
      <div className="grid grid-cols-5 items-end pb-2 md:max-w-[560px] md:mx-auto">
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => navigate("buyer-home")}
          className={`flex flex-col items-center gap-1 py-1 rounded-xl cursor-pointer transition-colors ${
            buyerIsHome
              ? "text-secondary bg-secondary-container/75"
              : "text-on-surface-muted hover:text-secondary"
          }`}
        >
          <AppIcon name="home" size={24} variant={buyerIsHome ? "default" : "muted"} />
          <span className={`text-[11px] leading-none ${buyerIsHome ? "font-bold" : "font-medium"}`}>
            Trang chủ
          </span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => {
            setBuyerOrderFilter("all")
            navigate("buyer-orders")
          }}
          className={`flex flex-col items-center gap-1 py-1 rounded-xl cursor-pointer transition-colors ${
            buyerIsOrders
              ? "text-secondary bg-secondary-container/75"
              : "text-on-surface-muted hover:text-secondary"
          }`}
        >
          <AppIcon
            name="order-clipboard"
            size={24}
            variant={buyerIsOrders ? "default" : "muted"}
          />
          <span className={`text-[11px] leading-none ${buyerIsOrders ? "font-bold" : "font-medium"}`}>
            Đơn hàng
          </span>
        </motion.button>

        {/* Elevated Center Gradient "Hỏi AI" Button with subtle glow */}
        <div className="flex flex-col items-center -mt-7">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            whileHover={{ scale: 1.04 }}
            onClick={() => navigate("buyer-ai-rag")}
            aria-label="Hỏi AI Dược thư"
            className="w-14 h-14 rounded-full bg-ai-gradient border-[3px] border-white ai-fab-glow flex items-center justify-center cursor-pointer"
          >
            <AppIcon name="ai-robot" size={30} variant="white" />
          </motion.button>
          <span className="text-[11px] leading-none font-bold text-secondary mt-1.5">Hỏi AI</span>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => navigate("buyer-chat-list")}
          className={`relative flex flex-col items-center gap-1 py-1 rounded-xl cursor-pointer transition-colors ${
            buyerIsChat
              ? "text-secondary bg-secondary-container/75"
              : "text-on-surface-muted hover:text-secondary"
          }`}
        >
          <span className="relative inline-flex">
            <AppIcon name="chat" size={24} variant={buyerIsChat ? "default" : "muted"} />
            {hasUnreadBuyerChat && (
              <span
                data-testid="buyer-chat-unread-dot"
                className="w-2 h-2 rounded-full bg-error border border-white absolute -top-0.5 -right-0.5"
              />
            )}
          </span>
          <span className={`text-[11px] leading-none ${buyerIsChat ? "font-bold" : "font-medium"}`}>
            Chat
          </span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => navigate("buyer-profile")}
          className={`flex flex-col items-center gap-1 py-1 rounded-xl cursor-pointer transition-colors ${
            buyerIsProfile
              ? "text-secondary bg-secondary-container/75"
              : "text-on-surface-muted hover:text-secondary"
          }`}
        >
          <AppIcon
            name="profile"
            size={24}
            variant={buyerIsProfile ? "default" : "muted"}
          />
          <span
            className={`text-[11px] leading-none whitespace-nowrap ${
              buyerIsProfile ? "font-bold" : "font-medium"
            }`}
          >
            Hồ Sơ
          </span>
        </motion.button>
      </div>
    </motion.nav>
  )

  return (
    <AnimatePresence initial={false}>
      {!hidden && (role === "pharmacist" ? renderPharmacistNav() : renderBuyerNav())}
    </AnimatePresence>
  )
}

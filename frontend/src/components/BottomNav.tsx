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
        transition={{ duration: 0.18, ease: "easeOut" }}
        aria-label="Điều hướng Dược sĩ"
        className="fixed bottom-0 left-0 -right-[2px] min-h-[calc(var(--nav-h)+var(--sab))] bg-white border-t border-slate-200/80 pb-[var(--sab)] z-50"
      >
        <div className="app-container px-1.5 md:px-6 pt-2 pb-2 grid grid-cols-5 items-center">
          {items.map((item) => {
            const active = item.matchScreens.includes(screen)
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === "pharmacist-inventory") {
                    setInventoryFilter("all")
                  }
                  navigate(item.id)
                }}
                className={`relative flex flex-col items-center gap-1 py-1 rounded-xl cursor-pointer active:scale-[0.98] transition-[transform,background-color,color] duration-150 ${
                  active
                    ? "text-[#00A896] bg-[#F0FDFA]"
                    : "text-on-surface-muted hover:text-[#00A896]"
                }`}
              >
                {active && (
                  <span className="absolute -top-2 w-7 h-0.5 rounded-full bg-[#00A896]" />
                )}
                <span className="relative inline-flex items-center justify-center w-6 h-6">
                  <AppIcon
                    name={item.icon}
                    size={22}
                    variant={active ? "default" : "muted"}
                  />
                  {item.badge && (
                    <span
                      data-testid="pharmacist-consult-unread-dot"
                      className="w-2 h-2 rounded-full bg-[#DC2626] border border-white absolute -top-0.5 -right-1"
                    />
                  )}
                </span>
                <span
                  className={`text-[10.5px] leading-none whitespace-nowrap ${
                    active ? "font-semibold" : "font-medium"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            )
          })}
        </div>
      </motion.nav>
    )
  }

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
      transition={{ duration: 0.18, ease: "easeOut" }}
      aria-label="Điều hướng chính"
      className="fixed bottom-0 left-0 -right-[2px] min-h-[calc(var(--nav-h)+var(--sab))] bg-white border-t border-slate-200/80 pb-[var(--sab)] z-50"
    >
      <div className="app-container px-2 md:px-6 pt-2 pb-2 grid grid-cols-5 items-end">
        <button
          type="button"
          onClick={() => navigate("buyer-home")}
          className={`flex flex-col items-center gap-1 py-1 rounded-xl cursor-pointer active:scale-[0.98] transition-[transform,background-color,color] duration-150 ${
            buyerIsHome
              ? "text-[#00A896] bg-[#F0FDFA]"
              : "text-on-surface-muted hover:text-[#00A896]"
          }`}
        >
          <AppIcon name="home" size={23} variant={buyerIsHome ? "default" : "muted"} />
          <span className={`text-[10.5px] leading-none whitespace-nowrap ${buyerIsHome ? "font-semibold" : "font-medium"}`}>
            Trang chủ
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setBuyerOrderFilter("all")
            navigate("buyer-orders")
          }}
          className={`flex flex-col items-center gap-1 py-1 rounded-xl cursor-pointer active:scale-[0.98] transition-[transform,background-color,color] duration-150 ${
            buyerIsOrders
              ? "text-[#00A896] bg-[#F0FDFA]"
              : "text-on-surface-muted hover:text-[#00A896]"
          }`}
        >
          <AppIcon
            name="order-clipboard"
            size={23}
            variant={buyerIsOrders ? "default" : "muted"}
          />
          <span className={`text-[10.5px] leading-none whitespace-nowrap ${buyerIsOrders ? "font-semibold" : "font-medium"}`}>
            Đơn hàng
          </span>
        </button>

        {/* Flat Center "Hỏi AI" Button */}
        <div className="flex flex-col items-center -mt-5">
          <button
            type="button"
            onClick={() => navigate("buyer-ai-rag")}
            aria-label="Hỏi AI Dược thư"
            className="w-[52px] h-[52px] rounded-full bg-[#00A896] hover:bg-[#00897B] border-2 border-white shadow-sm flex items-center justify-center cursor-pointer active:scale-[0.98] transition-[transform,background-color] duration-150"
          >
            <AppIcon name="ai-robot" size={28} variant="white" />
          </button>
          <span className="text-[10.5px] leading-none font-semibold text-[#00A896] mt-1 whitespace-nowrap">
            Hỏi AI
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate("buyer-chat-list")}
          className={`relative flex flex-col items-center gap-1 py-1 rounded-xl cursor-pointer active:scale-[0.98] transition-[transform,background-color,color] duration-150 ${
            buyerIsChat
              ? "text-[#00A896] bg-[#F0FDFA]"
              : "text-on-surface-muted hover:text-[#00A896]"
          }`}
        >
          <span className="relative inline-flex">
            <AppIcon name="chat" size={23} variant={buyerIsChat ? "default" : "muted"} />
            {hasUnreadBuyerChat && (
              <span
                data-testid="buyer-chat-unread-dot"
                className="w-2 h-2 rounded-full bg-[#DC2626] border border-white absolute -top-0.5 -right-0.5"
              />
            )}
          </span>
          <span className={`text-[10.5px] leading-none whitespace-nowrap ${buyerIsChat ? "font-semibold" : "font-medium"}`}>
            Chat
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate("buyer-profile")}
          className={`flex flex-col items-center gap-1 py-1 rounded-xl cursor-pointer active:scale-[0.98] transition-[transform,background-color,color] duration-150 ${
            buyerIsProfile
              ? "text-[#00A896] bg-[#F0FDFA]"
              : "text-on-surface-muted hover:text-[#00A896]"
          }`}
        >
          <AppIcon
            name="profile"
            size={23}
            variant={buyerIsProfile ? "default" : "muted"}
          />
          <span
            className={`text-[10.5px] leading-none whitespace-nowrap ${
              buyerIsProfile ? "font-semibold" : "font-medium"
            }`}
          >
            Hồ Sơ
          </span>
        </button>
      </div>
    </motion.nav>
  )

  return (
    <AnimatePresence initial={false}>
      {!hidden && (role === "pharmacist" ? renderPharmacistNav() : renderBuyerNav())}
    </AnimatePresence>
  )
}

import {
  ClipboardList,
  Home,
  MessageCircle,
  Package,
  RotateCcw,
  Sparkles,
  User,
} from "lucide-react"
import { motion } from "framer-motion"
import { useDemoApp } from "../context/DemoAppContext"
import type { ScreenId } from "../types/pharmacy"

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
  const { role, screen, navigate, revisedOrderSent } = useDemoApp()

  if (HIDE_BOTTOM_NAV.includes(screen)) return null

  if (role === "pharmacist") {
    const items: {
      id: ScreenId
      label: string
      icon: typeof ClipboardList
      badge?: boolean
      matchScreens: ScreenId[]
    }[] = [
      {
        id: "pharmacist-queue",
        label: "Hàng đợi",
        icon: ClipboardList,
        matchScreens: ["pharmacist-queue", "pharmacist-approval-7"],
      },
      {
        id: "pharmacist-consult-10",
        label: "Tư vấn",
        icon: MessageCircle,
        badge: true,
        matchScreens: ["pharmacist-consult-10"],
      },
      {
        id: "pharmacist-inventory",
        label: "Kho thuốc",
        icon: Package,
        matchScreens: ["pharmacist-inventory"],
      },
      {
        id: "pharmacist-returns",
        label: "Hoàn trả",
        icon: RotateCcw,
        matchScreens: ["pharmacist-returns"],
      },
    ]

    return (
      <nav
        aria-label="Điều hướng Dược sĩ"
        className="absolute bottom-0 left-0 right-0 bg-surface-card border-t border-outline-variant shadow-[0_-4px_16px_rgba(0,82,155,0.06)] px-3 pt-2 pb-3 z-40"
      >
        <div className="grid grid-cols-4 items-center">
          {items.map((item) => {
            const Icon = item.icon
            const active = item.matchScreens.includes(screen)
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => navigate(item.id)}
                className={`relative flex flex-col items-center gap-1 py-0.5 cursor-pointer transition-colors ${
                  active ? "text-primary" : "text-on-surface-muted hover:text-primary"
                }`}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                  {item.badge && (
                    <span className="w-2 h-2 rounded-full bg-error border border-white absolute -top-0.5 -right-1" />
                  )}
                </span>
                <span className={`text-[11px] leading-none ${active ? "font-bold" : "font-medium"}`}>
                  {item.label}
                </span>
                {active && (
                  <motion.span
                    layoutId="pharm-nav-indicator"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    className="absolute -top-2 w-8 h-0.5 rounded-full bg-primary"
                  />
                )}
              </motion.button>
            )
          })}
        </div>
      </nav>
    )
  }

  // Buyer bottom navigation (pure white + center elevated gradient "Hỏi AI")
  const buyerIsHome = screen === "buyer-home"
  const buyerIsOrders =
    screen === "buyer-orders" ||
    screen === "buyer-quote-4a" ||
    screen === "buyer-quote-4b" ||
    screen === "buyer-tracking-4d"
  const buyerIsProfile = screen === "buyer-profile"

  return (
    <nav
      aria-label="Điều hướng chính"
      className="absolute bottom-0 left-0 right-0 bg-surface-card border-t border-outline-variant shadow-[0_-4px_16px_rgba(0,82,155,0.06)] px-2 pt-2 pb-3 z-40"
    >
      <div className="grid grid-cols-5 items-end">
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => navigate("buyer-home")}
          className={`flex flex-col items-center gap-1 cursor-pointer ${
            buyerIsHome ? "text-primary" : "text-on-surface-muted hover:text-primary"
          }`}
        >
          <Home className="w-5 h-5" strokeWidth={buyerIsHome ? 2.4 : 1.9} />
          <span className={`text-[11px] leading-none ${buyerIsHome ? "font-bold" : "font-medium"}`}>
            Trang chủ
          </span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => navigate("buyer-orders")}
          className={`flex flex-col items-center gap-1 cursor-pointer ${
            buyerIsOrders ? "text-primary" : "text-on-surface-muted hover:text-primary"
          }`}
        >
          <ClipboardList className="w-5 h-5" strokeWidth={buyerIsOrders ? 2.4 : 1.9} />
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
            <Sparkles className="w-6 h-6 text-white" strokeWidth={2.2} />
          </motion.button>
          <span className="text-[11px] leading-none font-bold text-primary mt-1.5">Hỏi AI</span>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() =>
            navigate(revisedOrderSent ? "buyer-chat-9b" : "buyer-chat-9a", "order-092")
          }
          className="relative flex flex-col items-center gap-1 text-on-surface-muted hover:text-primary cursor-pointer"
        >
          <span className="relative inline-flex">
            <MessageCircle className="w-5 h-5" strokeWidth={1.9} />
            <span className="w-2 h-2 rounded-full bg-error border border-white absolute -top-0.5 -right-0.5" />
          </span>
          <span className="text-[11px] leading-none font-medium">Chat</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => navigate("buyer-profile")}
          className={`flex flex-col items-center gap-1 cursor-pointer ${
            buyerIsProfile ? "text-primary" : "text-on-surface-muted hover:text-primary"
          }`}
        >
          <User className="w-5 h-5" strokeWidth={buyerIsProfile ? 2.4 : 1.9} />
          <span className={`text-[11px] leading-none ${buyerIsProfile ? "font-bold" : "font-medium"}`}>
            Tôi
          </span>
        </motion.button>
      </div>
    </nav>
  )
}

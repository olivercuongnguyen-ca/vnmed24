import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import type { ReactNode } from "react"
import {
  ALPHA_CHOAY_SUBSTITUTES,
  INITIAL_CHAT_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_RAG_MESSAGES,
  INITIAL_RETURNS,
  INVENTORY_ITEMS,
  RAG_KNOWLEDGE_BASE,
  calcOrderTotal,
  computeInventoryStatus,
  createInitialOrders,
} from "../mocks/demoData"
import type {
  AppNotification,
  BrandOption,
  BuyerOrderFilter,
  ChatMessage,
  InventoryFilter,
  InventoryItem,
  Order,
  RagMessage,
  ReturnRequest,
  ScreenId,
  ShipperStep,
  SubstituteOption,
  SuccessModalPayload,
  UserRole,
} from "../types/pharmacy"

export type NavTransitionKind = "stack" | "tab"

const BUYER_TAB_ORDER: Partial<Record<ScreenId, number>> = {
  "buyer-home": 0,
  "buyer-orders": 1,
  "buyer-quote-4a": 1,
  "buyer-quote-4b": 1,
  "buyer-tracking-4d": 1,
  "buyer-ai-rag": 2,
  "buyer-chat-list": 3,
  "buyer-profile": 4,
}

const BUYER_ROOT_TABS = new Set<ScreenId>([
  "buyer-home",
  "buyer-orders",
  "buyer-ai-rag",
  "buyer-chat-list",
  "buyer-profile",
])

const PHARMACIST_TAB_ORDER: Partial<Record<ScreenId, number>> = {
  "pharmacist-queue": 0,
  "pharmacist-approval-7": 0,
  "pharmacist-consult-10": 1,
  "pharmacist-inventory": 2,
  "pharmacist-returns": 3,
  "pharmacist-profile": 4,
}

const PHARMACIST_ROOT_TABS = new Set<ScreenId>([
  "pharmacist-queue",
  "pharmacist-consult-10",
  "pharmacist-inventory",
  "pharmacist-returns",
  "pharmacist-profile",
])

function getTabIndex(screenId: ScreenId): number | null {
  if (screenId in BUYER_TAB_ORDER) return BUYER_TAB_ORDER[screenId] ?? null
  if (screenId in PHARMACIST_TAB_ORDER) return PHARMACIST_TAB_ORDER[screenId] ?? null
  return null
}

function isRootNavbarTab(screenId: ScreenId): boolean {
  return BUYER_ROOT_TABS.has(screenId) || PHARMACIST_ROOT_TABS.has(screenId)
}

interface DemoAppContextValue {
  role: UserRole
  screen: ScreenId
  navDirection: 1 | -1
  navTransitionKind: NavTransitionKind
  navTransitionId: number
  orders: Order[]
  activeOrderId: string
  activeOrder: Order
  chatMessages: ChatMessage[]
  revisedOrderSent: boolean
  shipperOrderId: string
  shipperStep: ShipperStep
  ragMessages: RagMessage[]
  ragLoading: boolean
  inventory: InventoryItem[]
  inventoryFilter: InventoryFilter
  buyerOrderFilter: BuyerOrderFilter
  returns: ReturnRequest[]
  successModal: SuccessModalPayload | null
  originalRxOpen: boolean
  toastMessage: string | null
  hasUnreadBuyerChat: boolean
  hasUnreadPharmacistChat: boolean
  notifications: AppNotification[]
  pushNotification: (payload: Omit<AppNotification, "id" | "time" | "read">) => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: (forRole?: UserRole) => void
  loginAs: (role: UserRole) => void
  switchRole: (role: UserRole) => void
  logout: () => void
  navigate: (nextScreen: ScreenId, orderId?: string) => void
  goBack: () => void
  setInventoryFilter: (filter: InventoryFilter) => void
  openInventoryAlerts: (targetFilter?: InventoryFilter) => void
  setBuyerOrderFilter: (filter: BuyerOrderFilter) => void
  openCancelledOrders: () => void
  setOriginalRxOpen: (open: boolean) => void
  closeSuccessModal: () => void
  showToast: (msg: string) => void
  removeDrugFromOrder: (orderId: string, drugId: string) => void
  updateDrugQuantity: (orderId: string, drugId: string, delta: number) => void
  replaceDrugInOrder: (
    orderId: string,
    drugId: string,
    substitute: SubstituteOption,
    note?: string
  ) => void
  swapDrugBrand: (orderId: string, drugId: string, brand: BrandOption) => void
  restockInventoryItem: (itemId: string, addQty: number) => void
  confirmOrder: (orderId: string) => void
  cancelOrder: (orderId: string) => void
  reorderCancelledOrder: (orderId: string) => void
  acceptConsultOrder: (orderId: string) => void
  sendChatMessage: (sender: "buyer" | "pharmacist", text: string) => void
  publishRevisedOrder: (orderId: string, substitute: SubstituteOption, note: string) => void
  simulatePharmacistSendRevised: () => void
  approveOrderPharmacist: (orderId: string) => void
  rejectOrderPharmacist: (orderId: string, reason?: string) => void
  requestRequotePharmacist: (orderId: string) => void
  advanceShipperStep: (nextStep: ShipperStep) => void
  handleReturnDecision: (returnId: string, status: "APPROVED" | "REJECTED", reason?: string) => void
  askAiRag: (question: string) => void
  resetDemo: () => void
}

const DemoAppContext = createContext<DemoAppContextValue | null>(null)

function nowTimeLabel(): string {
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, "0")
  const mm = String(now.getMinutes()).padStart(2, "0")
  return `${hh}:${mm}`
}

function defaultHomeForRole(role: UserRole): ScreenId {
  if (role === "pharmacist") return "pharmacist-queue"
  if (role === "shipper") return "shipper-delivery"
  return "buyer-home"
}

export function DemoAppProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<UserRole>("buyer")
  const [screen, setScreen] = useState<ScreenId>("login")
  const [history, setHistory] = useState<ScreenId[]>([])
  const [navDirection, setNavDirection] = useState<1 | -1>(1)
  const [navTransitionKind, setNavTransitionKind] = useState<NavTransitionKind>("stack")
  const [navTransitionId, setNavTransitionId] = useState<number>(0)
  const [orders, setOrders] = useState<Order[]>(() => createInitialOrders())
  const [activeOrderId, setActiveOrderId] = useState<string>("order-089")
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT_MESSAGES)
  const [revisedOrderSent, setRevisedOrderSent] = useState<boolean>(false)
  const [shipperOrderId, setShipperOrderId] = useState<string>("order-084")
  const [shipperStep, setShipperStep] = useState<ShipperStep>("DELIVERING")
  const [ragMessages, setRagMessages] = useState<RagMessage[]>(INITIAL_RAG_MESSAGES)
  const [ragLoading, setRagLoading] = useState<boolean>(false)
  const [inventory, setInventory] = useState<InventoryItem[]>(INVENTORY_ITEMS)
  const [inventoryFilter, setInventoryFilter] = useState<InventoryFilter>("all")
  const [buyerOrderFilter, setBuyerOrderFilter] = useState<BuyerOrderFilter>("all")
  const [returns, setReturns] = useState<ReturnRequest[]>(INITIAL_RETURNS)
  const [successModal, setSuccessModal] = useState<SuccessModalPayload | null>(null)
  const [originalRxOpen, setOriginalRxOpen] = useState<boolean>(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [hasUnreadBuyerChat, setHasUnreadBuyerChat] = useState<boolean>(true)
  const [hasUnreadPharmacistChat, setHasUnreadPharmacistChat] = useState<boolean>(true)
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS)

  const pushNotification = useCallback(
    (payload: Omit<AppNotification, "id" | "time" | "read">) => {
      setNotifications((prev) => [
        {
          ...payload,
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          time: nowTimeLabel(),
          read: false,
        },
        ...prev,
      ])
    },
    []
  )

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    )
  }, [])

  const markAllNotificationsRead = useCallback(
    (forRole?: UserRole) => {
      const targetRole = forRole ?? role
      setNotifications((prev) =>
        prev.map((n) => (n.role === targetRole ? { ...n, read: true } : n))
      )
    },
    [role]
  )

  useEffect(() => {
    if (screen === "buyer-chat-9a" || screen === "buyer-chat-9b") {
      setHasUnreadBuyerChat(false)
    }
    if (screen === "pharmacist-consult-10" || screen === "pharmacist-chat-11") {
      setHasUnreadPharmacistChat(false)
    }
  }, [screen])

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg)
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr))
    }, 2600)
  }, [])

  const navigate = useCallback(
    (nextScreen: ScreenId, orderId?: string) => {
      if (orderId) setActiveOrderId(orderId)
      if (nextScreen === screen) return

      const currIdx = getTabIndex(screen)
      const nextIdx = getTabIndex(nextScreen)
      const sameGroup =
        (screen in BUYER_TAB_ORDER && nextScreen in BUYER_TAB_ORDER) ||
        (screen in PHARMACIST_TAB_ORDER && nextScreen in PHARMACIST_TAB_ORDER)

      let nextDirection: 1 | -1 = 1
      let nextKind: NavTransitionKind = "stack"

      if (sameGroup && currIdx !== null && nextIdx !== null && isRootNavbarTab(nextScreen)) {
        if (nextIdx > currIdx) {
          nextDirection = 1
          nextKind = "tab"
        } else if (nextIdx < currIdx) {
          nextDirection = -1
          nextKind = "tab"
        } else {
          nextDirection = -1
          nextKind = "stack"
        }
      }

      setNavDirection(nextDirection)
      setNavTransitionKind(nextKind)
      setNavTransitionId((n) => n + 1)
      setHistory((prev) => (prev[prev.length - 1] === screen ? prev : [...prev.slice(-12), screen]))
      setScreen(nextScreen)
    },
    [screen]
  )

  const goBack = useCallback(() => {
    const nextTarget =
      history.length > 0 ? history[history.length - 1] : defaultHomeForRole(role)
    const nextIdx = getTabIndex(nextTarget)

    if (screen === "buyer-ai-rag" && nextIdx !== null && nextIdx > 2) {
      setNavDirection(1)
      setNavTransitionKind("tab")
    } else {
      setNavDirection(-1)
      setNavTransitionKind("stack")
    }

    setNavTransitionId((n) => n + 1)
    setHistory((prev) => (prev.length === 0 ? prev : prev.slice(0, -1)))
    setScreen(nextTarget)
  }, [history, role, screen])

  const loginAs = useCallback((nextRole: UserRole) => {
    setRole(nextRole)
    setNavDirection(1)
    setNavTransitionKind("stack")
    setNavTransitionId((n) => n + 1)
    setHistory([])
    setScreen(defaultHomeForRole(nextRole))
    if (nextRole === "buyer") setActiveOrderId("order-089")
    if (nextRole === "pharmacist") setActiveOrderId("order-089")
    if (nextRole === "shipper") setActiveOrderId("order-084")
  }, [])

  const switchRole = useCallback(
    (nextRole: UserRole) => {
      setRole(nextRole)
      setNavDirection(1)
      setNavTransitionKind("stack")
      setNavTransitionId((n) => n + 1)
      setHistory([])
      setSuccessModal(null)
      setOriginalRxOpen(false)
      setScreen(defaultHomeForRole(nextRole))
      showToast(
        nextRole === "buyer"
          ? "Đã chuyển sang vai trò Khách hàng"
          : nextRole === "pharmacist"
          ? "Đã chuyển sang vai trò Dược sĩ"
          : "Đã chuyển sang vai trò Shipper"
      )
    },
    [showToast]
  )

  const logout = useCallback(() => {
    setNavDirection(-1)
    setNavTransitionKind("stack")
    setNavTransitionId((n) => n + 1)
    setHistory([])
    setSuccessModal(null)
    setOriginalRxOpen(false)
    setScreen("login")
  }, [])

  const removeDrugFromOrder = useCallback(
    (orderId: string, drugId: string) => {
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order
          if (order.items.length <= 1) return order
          const nextItems = order.items.filter((item) => item.id !== drugId)
          const stillOutOfStock = nextItems.some((item) => item.stockStatus === "OUT_OF_STOCK")
          const nextStatus =
            order.status === "OUT_OF_STOCK_BLOCKED" && !stillOutOfStock
              ? "PENDING_CONFIRM"
              : order.status
          return {
            ...order,
            items: nextItems,
            status: nextStatus,
            summaryLabel: `${nextItems.length} thuốc • ${nextItems.map((i) => i.name).join(", ")}`,
          }
        })
      )
      showToast("Đã bỏ thuốc khỏi đơn hàng")
    },
    [showToast]
  )

  const swapDrugBrand = useCallback(
    (orderId: string, drugId: string, brand: BrandOption) => {
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order
          const nextItems = order.items.map((item) => {
            if (item.id !== drugId) return item
            const qty = item.quantity ?? 1
            return {
              ...item,
              price: brand.price,
              unitPrice: Math.round(brand.price / qty),
              selectedBrandId: brand.id,
              packagingLabel: `Vỉ 10 viên • ${brand.name}`,
            }
          })
          return { ...order, items: nextItems }
        })
      )
      showToast(`Đã đổi sang ${brand.name}`)
    },
    [showToast]
  )

  const updateDrugQuantity = useCallback((orderId: string, drugId: string, delta: number) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order
        const nextItems = order.items.map((item) => {
          if (item.id !== drugId) return item
          const currentQty = item.quantity ?? 1
          const nextQty = Math.max(1, currentQty + delta)
          if (nextQty === currentQty) return item
          const unit = item.unitLabel ?? "viên"
          const unitPrice = item.unitPrice ?? Math.round(item.price / currentQty)
          return {
            ...item,
            quantity: nextQty,
            quantityLabel: `SL: ${nextQty} ${unit}`,
            price: nextQty * unitPrice,
          }
        })
        return { ...order, items: nextItems }
      })
    )
  }, [])

  const replaceDrugInOrder = useCallback(
    (orderId: string, drugId: string, substitute: SubstituteOption, note?: string) => {
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order
          let oldName = ""
          const nextItems = order.items.map((item) => {
            if (item.id !== drugId) return item
            oldName = item.name
            return {
              ...item,
              name: substitute.name,
              activeIngredient: substitute.activeIngredient,
              packagingLabel: substitute.packagingLabel,
              price: substitute.price,
              quantity: 1,
              unitLabel: "hộp",
              unitPrice: substitute.price,
              quantityLabel: "SL: 1 hộp",
              stockCount: substitute.stockCount,
              stockUnit: "hộp",
              stockStatus: "SUBSTITUTED" as const,
              replacedFrom: item.name,
            }
          })
          return {
            ...order,
            items: nextItems,
            revisionNote: note?.trim() || order.revisionNote,
            replacedPair: oldName ? { from: oldName, to: substitute.name } : order.replacedPair,
          }
        })
      )
      showToast(`Đã đổi sang ${substitute.name}`)
    },
    [showToast]
  )

  const openInventoryAlerts = useCallback(
    (targetFilter?: InventoryFilter) => {
      setInventoryFilter(targetFilter ?? "alerts")
      navigate("pharmacist-inventory")
    },
    [navigate]
  )

  const openCancelledOrders = useCallback(() => {
    setBuyerOrderFilter("cancelled")
    navigate("buyer-orders")
  }, [navigate])

  const restockInventoryItem = useCallback(
    (itemId: string, addQty: number) => {
      if (addQty <= 0) return
      let targetLabel = ""
      setInventory((prev) =>
        prev.map((item) => {
          if (item.id !== itemId) return item
          const nextCount = item.stockCount + addQty
          const nextStatus = computeInventoryStatus(
            nextCount,
            item.unit,
            item.low_stock_threshold
          )
          targetLabel = `Đã nhập thêm +${addQty} ${item.unit} ${item.name} vào kho nội bộ`
          return {
            ...item,
            stockCount: nextCount,
            maxStock: Math.max(item.maxStock, nextCount),
            status: nextStatus,
          }
        })
      )
      if (targetLabel) showToast(targetLabel)
    },
    [showToast]
  )

  const confirmOrder = useCallback(
    (orderId: string) => {
      const target = orders.find((o) => o.id === orderId)
      if (!target) return
      const validItems = target.items.filter((i) => i.stockStatus !== "OUT_OF_STOCK")
      const total = calcOrderTotal(target)
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status: "PENDING_APPROVAL",
                items: validItems,
                ...(order.consultStage ||
                order.status === "OUT_OF_STOCK_BLOCKED" ||
                order.status === "REVISED_PENDING"
                  ? { consultStage: "COMPLETED" as const, consultOutcome: "CONFIRMED" as const }
                  : {}),
              }
            : order
        )
      )
      setSuccessModal({
        orderId: target.id,
        orderCode: target.code,
        itemCount: validItems.length,
        total,
        shippingFee: target.shippingFee,
      })
      pushNotification({
        role: "pharmacist",
        kind: "pharmacist_task",
        title: `Đơn ${target.code} chờ duyệt đi ship`,
        message: `Khách ${target.customerName} đã xác nhận mua. Vui lòng kiểm duyệt để bàn giao Shipper.`,
        orderId: target.id,
        targetScreen: "pharmacist-approval-7",
      })
    },
    [orders, pushNotification]
  )

  const cancelOrder = useCallback(
    (orderId: string) => {
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status: "CANCELLED",
                ...(order.consultStage ||
                order.status === "OUT_OF_STOCK_BLOCKED" ||
                order.status === "REVISED_PENDING"
                  ? { consultStage: "COMPLETED" as const, consultOutcome: "CANCELLED" as const }
                  : {}),
              }
            : order
        )
      )
      setSuccessModal(null)
      showToast("Đã hủy đơn hàng miễn phí")
      setNavDirection(-1)
      setNavTransitionKind("stack")
      setNavTransitionId((n) => n + 1)
      setScreen("buyer-home")
    },
    [showToast]
  )

  const acceptConsultOrder = useCallback(
    (orderId: string) => {
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order
          if (
            order.consultStage === "URGENT" ||
            (!order.consultStage && order.status === "OUT_OF_STOCK_BLOCKED")
          ) {
            return { ...order, consultStage: "IN_PROGRESS" }
          }
          return order
        })
      )
      navigate("pharmacist-chat-11", orderId)
    },
    [navigate]
  )

  const reorderCancelledOrder = useCallback(
    (orderId: string) => {
      const target = orders.find((o) => o.id === orderId && o.status === "CANCELLED")
      if (!target) return
      const hasOutOfStock = target.items.some((i) => i.stockStatus === "OUT_OF_STOCK")
      const nextStatus = hasOutOfStock ? "OUT_OF_STOCK_BLOCKED" : "PENDING_CONFIRM"
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status: nextStatus } : order
        )
      )
      setActiveOrderId(orderId)
      setNavDirection(1)
      setNavTransitionKind("stack")
      setNavTransitionId((n) => n + 1)
      setHistory((prev) => (prev[prev.length - 1] === screen ? prev : [...prev.slice(-12), screen]))
      setScreen(hasOutOfStock ? "buyer-quote-4b" : "buyer-quote-4a")
      showToast(`Đã mở lại đơn đã hủy ${target.code}`)
    },
    [orders, screen, showToast]
  )

  const sendChatMessage = useCallback((sender: "buyer" | "pharmacist", text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    setChatMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        sender,
        text: trimmed,
        time: nowTimeLabel(),
      },
    ])
    if (sender === "pharmacist") {
      setHasUnreadBuyerChat(true)
    } else {
      setHasUnreadPharmacistChat(true)
    }
  }, [])

  const publishRevisedOrder = useCallback(
    (orderId: string, substitute: SubstituteOption, note: string) => {
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order
          let replacedFromName = ""
          const nextItems = order.items.map((item) => {
            if (item.stockStatus !== "OUT_OF_STOCK" && item.stockStatus !== "LOW_STOCK") {
              return item
            }
            replacedFromName = item.name
            return {
              ...item,
              name: substitute.name,
              activeIngredient: substitute.activeIngredient,
              packagingLabel: substitute.packagingLabel,
              price: substitute.price,
              quantity: 1,
              unitLabel: "hộp",
              unitPrice: substitute.price,
              quantityLabel: "SL: 1 hộp",
              stockCount: substitute.stockCount,
              stockUnit: "hộp",
              stockStatus: "SUBSTITUTED" as const,
              replacedFrom: item.name,
            }
          })
          return {
            ...order,
            status: "REVISED_PENDING",
            consultStage: "IN_PROGRESS",
            items: nextItems,
            revisionNote: note,
            replacedPair: {
              from: replacedFromName || order.replacedPair?.from || "Alpha Choay 4.2mg",
              to: substitute.name,
            },
            summaryLabel: `${nextItems.length} thuốc • Đã đổi sang ${substitute.name}`,
          }
        })
      )
      setRevisedOrderSent(true)
      setHasUnreadBuyerChat(true)
      const targetOrder = orders.find((o) => o.id === orderId)
      pushNotification({
        role: "buyer",
        kind: "pharmacist_confirm",
        title: `Dược sĩ đã duyệt & điều chỉnh đơn ${targetOrder?.code ?? "#VN-2026-092"}`,
        message: `Đã đổi thuốc sang ${substitute.name}. Nhờ bạn kiểm tra lại giá và xác nhận chốt đơn.`,
        orderId,
        targetScreen: "buyer-chat-9b",
      })
      setChatMessages((prev) => [
        ...prev,
        {
          id: `msg-rev-${Date.now()}`,
          sender: "pharmacist",
          text: `Mình đã gửi đơn mới đã đổi thuốc sang ${substitute.name} ở khung ghim phía trên. Bạn kiểm tra lại tổng tiền và bấm xác nhận giúp mình nhé!`,
          time: nowTimeLabel(),
        },
      ])
      showToast("Đã gửi đơn mới (REVISED) vào chat khách hàng")
    },
    [orders, pushNotification, showToast]
  )

  const simulatePharmacistSendRevised = useCallback(() => {
    const defaultSub = ALPHA_CHOAY_SUBSTITUTES[0]
    publishRevisedOrder(
      "order-092",
      defaultSub,
      "Đổi sang Serratiopeptidase 10mg cùng công dụng giảm sưng viêm"
    )
    setActiveOrderId("order-092")
    setNavDirection(1)
    setNavTransitionKind("stack")
    setNavTransitionId((n) => n + 1)
    setScreen("buyer-chat-9b")
  }, [publishRevisedOrder])

  const approveOrderPharmacist = useCallback(
    (orderId: string) => {
      const targetOrder = orders.find((o) => o.id === orderId)
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status: "PICKING" } : order
        )
      )
      setShipperOrderId(orderId)
      setShipperStep("PICKED_UP")
      pushNotification({
        role: "buyer",
        kind: "order_approved",
        title: `Dược sĩ đã duyệt đơn ${targetOrder?.code ?? ""}`.trim(),
        message: "Đơn thuốc đã được Dược sĩ kiểm duyệt và chuyển kho chuẩn bị giao cho Shipper.",
        orderId,
        targetScreen: "buyer-tracking-4d",
      })
      showToast("Đã duyệt bán & đẩy chuyến giao cho Shipper")
      setNavDirection(-1)
      setNavTransitionKind("stack")
      setNavTransitionId((n) => n + 1)
      setScreen("pharmacist-queue")
    },
    [orders, pushNotification, showToast]
  )

  const rejectOrderPharmacist = useCallback(
    (orderId: string, reason?: string) => {
      const cleaned = reason?.trim()
      const rejectedAt = nowTimeLabel()
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status: "REJECTED",
                rejectionReason: cleaned || order.rejectionReason,
                rejectedAt,
                ...(order.consultStage ||
                order.status === "OUT_OF_STOCK_BLOCKED" ||
                order.status === "REVISED_PENDING"
                  ? { consultStage: "COMPLETED" as const, consultOutcome: "CANCELLED" as const }
                  : {}),
              }
            : order
        )
      )
      showToast(
        cleaned
          ? `Đã từ chối đơn hàng: ${cleaned}`
          : "Đã từ chối đơn hàng và thông báo cho khách"
      )
      setNavDirection(-1)
      setNavTransitionKind("stack")
      setNavTransitionId((n) => n + 1)
      setScreen("pharmacist-queue")
    },
    [showToast]
  )

  const requestRequotePharmacist = useCallback(
    (orderId: string) => {
      const targetOrder = orders.find((o) => o.id === orderId)
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status: "REVISED_PENDING" } : order
        )
      )
      pushNotification({
        role: "buyer",
        kind: "pharmacist_confirm",
        title: `Dược sĩ nhờ bạn xác nhận lại đơn ${targetOrder?.code ?? ""}`.trim(),
        message: "Đơn thuốc có cập nhật báo giá mới từ Dược sĩ, mời bạn xem và xác nhận.",
        orderId,
        targetScreen: "buyer-quote-4a",
      })
      showToast("Đã gửi yêu cầu xác nhận lại giá cho khách hàng")
      setNavDirection(-1)
      setNavTransitionKind("stack")
      setNavTransitionId((n) => n + 1)
      setScreen("pharmacist-queue")
    },
    [orders, pushNotification, showToast]
  )

  const advanceShipperStep = useCallback(
    (nextStep: ShipperStep) => {
      setShipperStep(nextStep)
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== shipperOrderId) return order
          const status =
            nextStep === "PICKED_UP"
              ? "PICKING"
              : nextStep === "DELIVERING"
              ? "DELIVERING"
              : "DELIVERED"
          return { ...order, status }
        })
      )
      showToast(
        nextStep === "PICKED_UP"
          ? "Đã xác nhận lấy hàng tại kho VNMED24"
          : nextStep === "DELIVERING"
          ? "Đang trên đường giao đến khách hàng"
          : "Giao hàng thành công!"
      )
    },
    [shipperOrderId, showToast]
  )

  const handleReturnDecision = useCallback(
    (returnId: string, status: "APPROVED" | "REJECTED", reason?: string) => {
      const cleaned = reason?.trim()
      const rejectedAt = nowTimeLabel()
      setReturns((prev) =>
        prev.map((r) =>
          r.id === returnId
            ? {
                ...r,
                status,
                ...(status === "REJECTED"
                  ? {
                      rejectionReason: cleaned || r.rejectionReason,
                      rejectedAt,
                    }
                  : {}),
              }
            : r
        )
      )
      showToast(
        status === "APPROVED"
          ? "Đã duyệt hoàn trả & hoàn tồn kho nội bộ"
          : cleaned
          ? `Đã từ chối hoàn trả: ${cleaned}`
          : "Đã từ chối yêu cầu hoàn trả"
      )
    },
    [showToast]
  )

  const askAiRag = useCallback((question: string) => {
    const trimmed = question.trim()
    if (!trimmed) return
    const time = nowTimeLabel()
    setRagMessages((prev) => [
      ...prev,
      { id: `rag-u-${Date.now()}`, sender: "user", text: trimmed, time },
    ])
    setRagLoading(true)

    window.setTimeout(() => {
      const lower = trimmed.toLowerCase()
      const entry = lower.includes("paracetamol") || lower.includes("hạ sốt")
        ? RAG_KNOWLEDGE_BASE.paracetamol
        : lower.includes("serratio") || lower.includes("kháng viêm") || lower.includes("alpha")
        ? RAG_KNOWLEDGE_BASE.serratio
        : lower.includes("bảo quản") || lower.includes("mùa nóng")
        ? RAG_KNOWLEDGE_BASE.storage
        : {
            title: "Tư vấn tham khảo từ Dược Thư QG",
            sections: {
              indication:
                "Thông tin được trích xuất tự động từ cơ sở dữ liệu Dược Thư Quốc Gia VN dựa trên câu hỏi của bạn.",
              usage:
                "Luôn tuân thủ liều lượng ghi trên đơn bác sĩ hoặc hướng dẫn của Dược sĩ VNMED24.",
              storage: "Bảo quản thuốc ở nơi khô ráo, dưới 25–30°C, tránh ánh sáng trực tiếp.",
              caution:
                "Nếu triệu chứng không cải thiện hoặc có dấu hiệu dị ứng, hãy trao đổi trực tiếp với Dược sĩ ở mục Chat.",
            },
            citation: {
              source: "Dược Thư Quốc Gia VN",
              page: 84,
              excerpt:
                "Khuyến cáo chung: Mọi câu trả lời tự động chỉ mang tính tham khảo và không thay thế chẩn đoán hay chỉ định của bác sĩ.",
            },
          }

      setRagMessages((prev) => [
        ...prev,
        {
          id: `rag-a-${Date.now()}`,
          sender: "ai",
          ...entry,
          time: nowTimeLabel(),
        },
      ])
      setRagLoading(false)
    }, 700)
  }, [])

  const resetDemo = useCallback(() => {
    setOrders(createInitialOrders())
    setActiveOrderId("order-089")
    setChatMessages(INITIAL_CHAT_MESSAGES)
    setRevisedOrderSent(false)
    setShipperOrderId("order-084")
    setShipperStep("DELIVERING")
    setRagMessages(INITIAL_RAG_MESSAGES)
    setRagLoading(false)
    setInventory(INVENTORY_ITEMS)
    setInventoryFilter("all")
    setBuyerOrderFilter("all")
    setReturns(INITIAL_RETURNS)
    setSuccessModal(null)
    setOriginalRxOpen(false)
    setHasUnreadBuyerChat(true)
    setHasUnreadPharmacistChat(true)
    setNotifications(INITIAL_NOTIFICATIONS)
    setHistory([])
    setNavDirection(-1)
    setNavTransitionKind("stack")
    setNavTransitionId((n) => n + 1)
    setScreen(defaultHomeForRole(role))
    showToast("Đã đặt lại dữ liệu Demo mặc định")
  }, [role, showToast])

  const activeOrder = useMemo(
    () => orders.find((o) => o.id === activeOrderId) ?? orders[0],
    [orders, activeOrderId]
  )

  const value = useMemo<DemoAppContextValue>(
    () => ({
      role,
      screen,
      navDirection,
      navTransitionKind,
      navTransitionId,
      orders,
      activeOrderId,
      activeOrder,
      chatMessages,
      revisedOrderSent,
      shipperOrderId,
      shipperStep,
      ragMessages,
      ragLoading,
      inventory,
      inventoryFilter,
      buyerOrderFilter,
      returns,
      successModal,
      originalRxOpen,
      toastMessage,
      hasUnreadBuyerChat,
      hasUnreadPharmacistChat,
      notifications,
      pushNotification,
      markNotificationRead,
      markAllNotificationsRead,
      loginAs,
      switchRole,
      logout,
      navigate,
      goBack,
      setInventoryFilter,
      openInventoryAlerts,
      setBuyerOrderFilter,
      openCancelledOrders,
      setOriginalRxOpen,
      closeSuccessModal: () => setSuccessModal(null),
      showToast,
      removeDrugFromOrder,
      updateDrugQuantity,
      replaceDrugInOrder,
      swapDrugBrand,
      restockInventoryItem,
      confirmOrder,
      cancelOrder,
      reorderCancelledOrder,
      acceptConsultOrder,
      sendChatMessage,
      publishRevisedOrder,
      simulatePharmacistSendRevised,
      approveOrderPharmacist,
      rejectOrderPharmacist,
      requestRequotePharmacist,
      advanceShipperStep,
      handleReturnDecision,
      askAiRag,
      resetDemo,
    }),
    [
      role,
      screen,
      navDirection,
      navTransitionKind,
      navTransitionId,
      orders,
      activeOrderId,
      activeOrder,
      chatMessages,
      revisedOrderSent,
      shipperOrderId,
      shipperStep,
      ragMessages,
      ragLoading,
      inventory,
      inventoryFilter,
      buyerOrderFilter,
      returns,
      successModal,
      originalRxOpen,
      toastMessage,
      hasUnreadBuyerChat,
      hasUnreadPharmacistChat,
      notifications,
      pushNotification,
      markNotificationRead,
      markAllNotificationsRead,
      loginAs,
      switchRole,
      logout,
      navigate,
      goBack,
      openInventoryAlerts,
      openCancelledOrders,
      showToast,
      removeDrugFromOrder,
      updateDrugQuantity,
      replaceDrugInOrder,
      swapDrugBrand,
      restockInventoryItem,
      confirmOrder,
      cancelOrder,
      reorderCancelledOrder,
      acceptConsultOrder,
      sendChatMessage,
      publishRevisedOrder,
      simulatePharmacistSendRevised,
      approveOrderPharmacist,
      rejectOrderPharmacist,
      requestRequotePharmacist,
      advanceShipperStep,
      handleReturnDecision,
      askAiRag,
      resetDemo,
    ]
  )

  return <DemoAppContext.Provider value={value}>{children}</DemoAppContext.Provider>
}

export function useDemoApp(): DemoAppContextValue {
  const ctx = useContext(DemoAppContext)
  if (!ctx) throw new Error("useDemoApp must be used inside DemoAppProvider")
  return ctx
}

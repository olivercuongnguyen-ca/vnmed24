import { createContext, useCallback, useContext, useMemo, useState } from "react"
import type { ReactNode } from "react"
import * as api from "../api/client"
import {
  ALPHA_CHOAY_SUBSTITUTES,
  INITIAL_CHAT_MESSAGES,
  INITIAL_RAG_MESSAGES,
  INITIAL_RETURNS,
  INVENTORY_ITEMS,
  RAG_KNOWLEDGE_BASE,
  calcOrderTotal,
  createInitialOrders,
} from "../mocks/demoData"
import type {
  BrandOption,
  ChatMessage,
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

interface DemoAppContextValue {
  role: UserRole
  screen: ScreenId
  navDirection: 1 | -1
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
  returns: ReturnRequest[]
  successModal: SuccessModalPayload | null
  originalRxOpen: boolean
  toastMessage: string | null
  apiConnected: boolean
  catalog: api.ApiCatalogMedicine[]
  loginAs: (role: UserRole) => void
  switchRole: (role: UserRole) => void
  logout: () => void
  uploadPrescriptionOrder: (file: File) => Promise<void>
  navigate: (nextScreen: ScreenId, orderId?: string) => void
  goBack: () => void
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
  sendChatMessage: (sender: "buyer" | "pharmacist", text: string) => void
  publishRevisedOrder: (orderId: string, substitute: SubstituteOption, note: string) => void
  simulatePharmacistSendRevised: () => void
  approveOrderPharmacist: (orderId: string) => void
  rejectOrderPharmacist: (orderId: string) => void
  requestRequotePharmacist: (orderId: string) => void
  advanceShipperStep: (nextStep: ShipperStep) => void
  handleReturnDecision: (returnId: string, status: "APPROVED" | "REJECTED") => void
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
  const [orders, setOrders] = useState<Order[]>(() => createInitialOrders())
  const [activeOrderId, setActiveOrderId] = useState<string>("order-089")
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT_MESSAGES)
  const [revisedOrderSent, setRevisedOrderSent] = useState<boolean>(false)
  const [shipperOrderId, setShipperOrderId] = useState<string>("order-084")
  const [shipperStep, setShipperStep] = useState<ShipperStep>("DELIVERING")
  const [ragMessages, setRagMessages] = useState<RagMessage[]>(INITIAL_RAG_MESSAGES)
  const [ragLoading, setRagLoading] = useState<boolean>(false)
  const [inventory, setInventory] = useState<InventoryItem[]>(INVENTORY_ITEMS)
  const [returns, setReturns] = useState<ReturnRequest[]>(INITIAL_RETURNS)
  const [successModal, setSuccessModal] = useState<SuccessModalPayload | null>(null)
  const [originalRxOpen, setOriginalRxOpen] = useState<boolean>(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [apiConnected, setApiConnected] = useState<boolean>(false)
  const [catalog, setCatalog] = useState<api.ApiCatalogMedicine[]>([])

  const upsertApiOrder = useCallback((detail: api.ApiOrderDetail): Order => {
    const mapped = api.mapApiOrderToUi(detail)
    setOrders((prev) => [mapped, ...prev.filter((o) => o.id !== mapped.id)])
    return mapped
  }, [])

  const syncRoleWithApi = useCallback(
    async (nextRole: UserRole) => {
      try {
        await api.loginSession(api.ROLE_TO_USERNAME[nextRole])
        setApiConnected(true)
        if (nextRole === "buyer") {
          const list = await api.listBuyerOrders()
          if (list.length > 0) {
            const details = await Promise.all(list.slice(0, 5).map((o) => api.getBuyerOrder(o.id)))
            const mapped = details.map(api.mapApiOrderToUi)
            setOrders((prev) => [
              ...mapped,
              ...prev.filter((o) => !mapped.some((m) => m.id === o.id)),
            ])
            setActiveOrderId(mapped[0].id)
          }
        } else if (nextRole === "pharmacist") {
          const [list, cat] = await Promise.all([
            api.listPharmacistOrders(),
            api.getPharmacistCatalog(),
          ])
          setCatalog(cat.medicines)
          if (cat.medicines.length > 0) {
            setInventory(api.mapCatalogToInventory(cat.medicines))
          }
          if (list.length > 0) {
            const details = await Promise.all(
              list.slice(0, 5).map((o) => api.getPharmacistOrder(o.id))
            )
            const mapped = details.map(api.mapApiOrderToUi)
            setOrders((prev) => [
              ...mapped,
              ...prev.filter((o) => !mapped.some((m) => m.id === o.id)),
            ])
            setActiveOrderId(mapped[0].id)
          }
        } else if (nextRole === "shipper") {
          const queue = await api.listDeliveryQueue()
          if (queue.length > 0) {
            const first = queue[0]
            const mapped: Order = {
              id: `api-${first.id}`,
              apiId: first.id,
              isApiOrder: true,
              code: `#ORD-${String(first.id).padStart(4, "0")}`,
              customerName: `Khách hàng #${first.id}`,
              customerPhone: "0912 345 678",
              customerAddress: "TP.HCM (Đơn API thực)",
              distanceKm: 2.0,
              createdAt: nowTimeLabel(),
              summaryLabel: `Đơn #${first.id} • ${first.status}`,
              status: first.status === "SHIPPING" ? "DELIVERING" : "PICKING",
              items: [],
              shippingFee: 0,
            }
            setOrders((prev) => [mapped, ...prev.filter((o) => o.id !== mapped.id)])
            setShipperOrderId(mapped.id)
            setShipperStep(first.status === "SHIPPING" ? "DELIVERING" : "PICKED_UP")
          }
        }
      } catch {
        setApiConnected(false)
      }
    },
    []
  )

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg)
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr))
    }, 2600)
  }, [])

  const navigate = useCallback(
    (nextScreen: ScreenId, orderId?: string) => {
      if (orderId) setActiveOrderId(orderId)
      setNavDirection(1)
      setHistory((prev) => (prev[prev.length - 1] === screen ? prev : [...prev.slice(-12), screen]))
      setScreen(nextScreen)
    },
    [screen]
  )

  const goBack = useCallback(() => {
    setNavDirection(-1)
    setHistory((prev) => {
      if (prev.length === 0) {
        setScreen(defaultHomeForRole(role))
        return prev
      }
      const next = prev[prev.length - 1]
      setScreen(next)
      return prev.slice(0, -1)
    })
  }, [role])

  const loginAs = useCallback(
    (nextRole: UserRole) => {
      setRole(nextRole)
      setNavDirection(1)
      setHistory([])
      setScreen(defaultHomeForRole(nextRole))
      if (nextRole === "buyer") setActiveOrderId("order-089")
      if (nextRole === "pharmacist") setActiveOrderId("order-089")
      if (nextRole === "shipper") setActiveOrderId("order-084")
      void syncRoleWithApi(nextRole)
    },
    [syncRoleWithApi]
  )

  const switchRole = useCallback(
    (nextRole: UserRole) => {
      setRole(nextRole)
      setNavDirection(1)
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
      void syncRoleWithApi(nextRole)
    },
    [showToast, syncRoleWithApi]
  )

  const logout = useCallback(() => {
    void api.logoutSession().catch(() => {})
    setApiConnected(false)
    setNavDirection(-1)
    setHistory([])
    setSuccessModal(null)
    setOriginalRxOpen(false)
    setScreen("login")
  }, [])

  const uploadPrescriptionOrder = useCallback(
    async (file: File) => {
      const detail = await api.createOrderFromPrescription(file)
      const mapped = upsertApiOrder(detail)
      setActiveOrderId(mapped.id)
      showToast(`Đã tạo đơn ${mapped.code} qua API`)
      setNavDirection(1)
      setScreen("buyer-quote-4a")
    },
    [showToast, upsertApiOrder]
  )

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

  const restockInventoryItem = useCallback(
    (itemId: string, addQty: number) => {
      if (addQty <= 0) return
      let targetLabel = ""
      setInventory((prev) =>
        prev.map((item) => {
          if (item.id !== itemId) return item
          const nextCount = item.stockCount + addQty
          const nextStatus =
            nextCount === 0 ? "OUT_OF_STOCK" : nextCount <= 10 ? "LOW_STOCK" : "IN_STOCK"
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
      if (target.isApiOrder && target.apiId && target.revision) {
        void (async () => {
          try {
            const detail = await api.confirmOrder(target.apiId!, target.revision!)
            const mapped = upsertApiOrder(detail)
            setSuccessModal({
              orderId: mapped.id,
              orderCode: mapped.code,
              itemCount: mapped.items.length,
              total: calcOrderTotal(mapped),
              shippingFee: mapped.shippingFee,
            })
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Không thể xác nhận đơn")
          }
        })()
        return
      }
      const validItems = target.items.filter((i) => i.stockStatus !== "OUT_OF_STOCK")
      const total = calcOrderTotal(target)
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status: "PENDING_APPROVAL",
                items: validItems,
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
    },
    [orders, showToast, upsertApiOrder]
  )

  const cancelOrder = useCallback(
    (orderId: string) => {
      const target = orders.find((o) => o.id === orderId)
      if (target?.isApiOrder && target.apiId) {
        void (async () => {
          try {
            const detail = await api.cancelOrder(target.apiId!)
            upsertApiOrder(detail)
            setSuccessModal(null)
            showToast("Đã hủy đơn hàng (API)")
            setNavDirection(-1)
            setScreen("buyer-home")
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Không thể hủy đơn")
          }
        })()
        return
      }
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status: "CANCELLED" } : order
        )
      )
      setSuccessModal(null)
      showToast("Đã hủy đơn hàng miễn phí")
      setNavDirection(-1)
      setScreen("buyer-home")
    },
    [orders, showToast, upsertApiOrder]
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
    [showToast]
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
    setScreen("buyer-chat-9b")
  }, [publishRevisedOrder])

  const approveOrderPharmacist = useCallback(
    (orderId: string) => {
      const target = orders.find((o) => o.id === orderId)
      if (target?.isApiOrder && target.apiId && target.revision) {
        const isBuyerConfirmed =
          target.confirmedRevision != null && target.confirmedRevision === target.revision - 1
        void (async () => {
          try {
            if (isBuyerConfirmed) {
              const detail = await api.dispatchOrder(target.apiId!, target.revision!)
              upsertApiOrder(detail)
              setShipperOrderId(orderId)
              setShipperStep("PICKED_UP")
              showToast("Đã duyệt bán & xuất kho (API)")
              setNavDirection(-1)
              setScreen("pharmacist-queue")
            } else {
              const fallbackMed = catalog[0]
              if (!fallbackMed && target.items.some((i) => !i.medicineId)) {
                showToast("Danh mục thuốc trống, không thể báo giá")
                return
              }
              const itemsPayload = target.items.map((it) => ({
                item_id: it.apiItemId!,
                medicine_id: it.medicineId ?? fallbackMed.id,
                quantity: it.quantity ?? 1,
                supply_source: "INTERNAL" as const,
                pricing_status: "PRICED" as const,
              }))
              const detail = await api.patchOrderItems(target.apiId!, {
                publish: true,
                expected_revision: target.revision!,
                items: itemsPayload,
                note: target.revisionNote,
              })
              upsertApiOrder(detail)
              showToast("Đã gửi báo giá cho khách xác nhận (API)")
              setNavDirection(-1)
              setScreen("pharmacist-queue")
            }
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Thao tác thất bại")
          }
        })()
        return
      }
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status: "PICKING" } : order
        )
      )
      setShipperOrderId(orderId)
      setShipperStep("PICKED_UP")
      showToast("Đã duyệt bán & đẩy chuyến giao cho Shipper")
      setNavDirection(-1)
      setScreen("pharmacist-queue")
    },
    [catalog, orders, showToast, upsertApiOrder]
  )

  const rejectOrderPharmacist = useCallback(
    (orderId: string) => {
      const target = orders.find((o) => o.id === orderId)
      if (target?.isApiOrder && target.apiId) {
        void (async () => {
          try {
            const detail = await api.rejectOrder(target.apiId!, "Dược sĩ từ chối đơn")
            upsertApiOrder(detail)
            showToast("Đã từ chối đơn hàng (API)")
            setNavDirection(-1)
            setScreen("pharmacist-queue")
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Không thể từ chối đơn")
          }
        })()
        return
      }
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status: "REJECTED" } : order
        )
      )
      showToast("Đã từ chối đơn hàng và thông báo cho khách")
      setNavDirection(-1)
      setScreen("pharmacist-queue")
    },
    [orders, showToast, upsertApiOrder]
  )

  const requestRequotePharmacist = useCallback(
    (orderId: string) => {
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status: "REVISED_PENDING" } : order
        )
      )
      showToast("Đã gửi yêu cầu xác nhận lại giá cho khách hàng")
      setNavDirection(-1)
      setScreen("pharmacist-queue")
    },
    [showToast]
  )

  const advanceShipperStep = useCallback(
    (nextStep: ShipperStep) => {
      const target = orders.find((o) => o.id === shipperOrderId)
      if (target?.isApiOrder && target.apiId && nextStep !== "PICKED_UP") {
        const apiStatus = nextStep === "DELIVERING" ? "SHIPPING" : "DELIVERED"
        void (async () => {
          try {
            await api.updateDeliveryStatus(target.apiId!, apiStatus)
            setShipperStep(nextStep)
            setOrders((prev) =>
              prev.map((o) =>
                o.id === shipperOrderId
                  ? { ...o, status: nextStep === "DELIVERING" ? "DELIVERING" : "DELIVERED" }
                  : o
              )
            )
            showToast(
              nextStep === "DELIVERING"
                ? "Đang trên đường giao đến khách hàng (API)"
                : "Giao hàng thành công! (API)"
            )
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Không thể cập nhật giao hàng")
          }
        })()
        return
      }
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
    [orders, shipperOrderId, showToast]
  )

  const handleReturnDecision = useCallback(
    (returnId: string, status: "APPROVED" | "REJECTED") => {
      setReturns((prev) =>
        prev.map((r) => (r.id === returnId ? { ...r, status } : r))
      )
      showToast(
        status === "APPROVED"
          ? "Đã duyệt hoàn trả & hoàn tồn kho nội bộ"
          : "Đã từ chối yêu cầu hoàn trả"
      )
    },
    [showToast]
  )

  const askAiRag = useCallback(
    (question: string) => {
      const trimmed = question.trim()
      if (!trimmed) return
      const time = nowTimeLabel()
      setRagMessages((prev) => [
        ...prev,
        { id: `rag-u-${Date.now()}`, sender: "user", text: trimmed, time },
      ])
      setRagLoading(true)

      void (async () => {
        try {
          const res = await api.askDrugQa(trimmed)
          const firstCite = res.citations?.[0]
          setRagMessages((prev) => [
            ...prev,
            {
              id: `rag-a-${Date.now()}`,
              sender: "ai",
              title: "Tư vấn từ hệ thống RAG VNMED24 (API)",
              sections: {
                indication: res.answer,
                usage: "Tuân thủ đơn bác sĩ và hướng dẫn của Dược sĩ VNMED24.",
                storage: "Nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.",
                caution: "Thông tin chỉ mang tính tham khảo từ nguồn đã duyệt.",
              },
              citation: firstCite
                ? {
                    source: firstCite.document_title || "Dược Thư Quốc Gia VN",
                    page: Number(firstCite.page_ref) || 1,
                    excerpt: firstCite.excerpt || "",
                  }
                : undefined,
              time: nowTimeLabel(),
            },
          ])
          setRagLoading(false)
          return
        } catch {
          // Fallback to mock knowledge base when backend RAG is offline
        }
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
      })()
    },
    []
  )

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
    setReturns(INITIAL_RETURNS)
    setSuccessModal(null)
    setOriginalRxOpen(false)
    setHistory([])
    setNavDirection(-1)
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
      returns,
      successModal,
      originalRxOpen,
      toastMessage,
      apiConnected,
      catalog,
      loginAs,
      switchRole,
      logout,
      uploadPrescriptionOrder,
      navigate,
      goBack,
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
      returns,
      successModal,
      originalRxOpen,
      toastMessage,
      apiConnected,
      catalog,
      loginAs,
      switchRole,
      logout,
      uploadPrescriptionOrder,
      navigate,
      goBack,
      showToast,
      removeDrugFromOrder,
      updateDrugQuantity,
      replaceDrugInOrder,
      swapDrugBrand,
      restockInventoryItem,
      confirmOrder,
      cancelOrder,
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

export type UserRole = "buyer" | "pharmacist" | "shipper"

export type ScreenId =
  | "login"
  | "buyer-home"
  | "buyer-orders"
  | "buyer-profile"
  | "buyer-camera"
  | "buyer-quote-4a"
  | "buyer-quote-4b"
  | "buyer-tracking-4d"
  | "buyer-ai-rag"
  | "buyer-chat-list"
  | "buyer-chat-9a"
  | "buyer-chat-9b"
  | "pharmacist-queue"
  | "pharmacist-approval-7"
  | "pharmacist-consult-10"
  | "pharmacist-chat-11"
  | "pharmacist-revise-12"
  | "pharmacist-inventory"
  | "pharmacist-returns"
  | "pharmacist-profile"
  | "shipper-delivery"

export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" | "SUBSTITUTED"

export type InventoryFilter = "all" | "alerts" | "out_of_stock" | "low_stock" | "in_stock"

export type BuyerOrderFilter =
  | "all"
  | "buyer_confirm"
  | "pharmacist_approval"
  | "delivering"
  | "delivered"
  | "cancelled"

export type NotificationKind =
  | "ai_confirm"
  | "pharmacist_confirm"
  | "order_approved"
  | "delivery"
  | "pharmacist_task"

export interface AppNotification {
  id: string
  role: UserRole
  kind: NotificationKind
  title: string
  message: string
  orderId?: string
  targetScreen: ScreenId
  time: string
  read: boolean
}

export type ConsultStage = "URGENT" | "IN_PROGRESS" | "COMPLETED"

export type ConsultOutcome = "CONFIRMED" | "CANCELLED"

export type OrderStatus =
  | "PENDING_CONFIRM"
  | "OUT_OF_STOCK_BLOCKED"
  | "PENDING_APPROVAL"
  | "REVISED_PENDING"
  | "PICKING"
  | "DELIVERING"
  | "DELIVERED"
  | "CANCELLED"
  | "REJECTED"

export type ShipperStep = "PICKED_UP" | "DELIVERING" | "DELIVERED"

export interface DemoAccount {
  role: UserRole
  label: string
  name: string
  account: string
  hint: string
  initials: string
  title?: string
}

export interface BrandOption {
  id: string
  name: string
  manufacturer: string
  origin: string
  price: number
  unitPriceLabel: string
  badgeText?: string
  savingsDiff: number
  stockStatus: StockStatus
}

export interface DrugItem {
  id: string
  name: string
  activeIngredient?: string
  dosage?: string
  quantity?: number
  unitLabel?: string
  unitPrice?: number
  quantityLabel: string
  packagingLabel: string
  category?: string
  price: number
  stockCount?: number
  stockUnit?: string
  stockStatus: StockStatus
  brandOptions?: BrandOption[]
  selectedBrandId?: string
  replacedFrom?: string
}

export interface SubstituteOption {
  id: string
  name: string
  activeIngredient: string
  packagingLabel: string
  stockCount: number
  price: number
  recommended?: boolean
  note?: string
}

export interface Order {
  id: string
  code: string
  customerName: string
  customerPhone: string
  customerAddress: string
  distanceKm: number
  createdAt: string
  waitTimeLabel?: string
  lastChatPreview?: string
  summaryLabel: string
  status: OrderStatus
  items: DrugItem[]
  shippingFee: number
  revisionNote?: string
  replacedPair?: { from: string; to: string }
  shipperName?: string
  shipperPhone?: string
  etaMinutes?: string
  sourceFileName?: string
  rejectionReason?: string
  rejectedAt?: string
  consultStage?: ConsultStage
  consultOutcome?: ConsultOutcome
}

export interface ChatMessage {
  id: string
  sender: "buyer" | "pharmacist"
  text: string
  time: string
  isSystemNote?: boolean
}

export interface RagCitation {
  source: string
  page: number
  excerpt: string
}

export interface RagMessage {
  id: string
  sender: "user" | "ai"
  text?: string
  title?: string
  sections?: {
    indication: string
    usage: string
    storage: string
    caution: string
  }
  citation?: RagCitation
  time: string
}

export interface NewsItem {
  id: string
  tag: string
  title: string
  source: string
  timeAgo: string
  image: string
  summary: string
}

export interface InventoryItem {
  id: string
  code?: string
  name: string
  activeIngredient?: string
  category: string
  packaging: string
  stockCount: number
  maxStock: number
  unit: string
  low_stock_threshold?: number
  price: number
  status: StockStatus
}

export interface ReturnRequest {
  id: string
  returnCode: string
  orderCode: string
  customerName: string
  reason: string
  itemSummary: string
  restockLabel: string
  restockQty?: number
  inventoryItemId?: string
  evidenceImage?: string
  requestedAt: string
  amount: number
  status: "PENDING" | "APPROVED" | "REJECTED"
  rejectionReason?: string
  rejectedAt?: string
}

export interface SuccessModalPayload {
  orderCode: string
  itemCount: number
  total: number
  shippingFee: number
  orderId: string
}

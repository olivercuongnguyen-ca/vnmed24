import type { DrugItem, InventoryItem, Order, OrderStatus, UserRole } from "../types/pharmacy"

const API_BASE = "/api/v1"

export const ROLE_TO_USERNAME: Record<UserRole, string> = {
  buyer: "buyer_a",
  pharmacist: "pharmacist",
  shipper: "shipper",
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    ...init,
  })
  if (!res.ok) {
    let msg = `Lỗi API (${res.status})`
    try {
      const body = await res.json()
      msg = body?.message || body?.detail || msg
    } catch {
      // ignore non-json error body
    }
    throw new ApiError(res.status, typeof msg === "string" ? msg : JSON.stringify(msg))
  }
  return (await res.json()) as T
}

// --- OpenAPI-aligned types (backend/app/schemas/*.py) ---

export interface ApiUser {
  id: number
  username: string
  display_name: string
  role: "BUYER" | "PHARMACIST" | "SHIPPER"
}

export interface ApiOrderItem {
  id: number
  order_id: number
  medicine_id: number | null
  drug_name: string
  dosage: string | null
  quantity: number | null
  supply_source: "INTERNAL" | "PARTNER"
  partner_id: number | null
  pricing_status: "PRICED" | "PENDING_PRICE"
  unit_price: number | null
  line_total: number | null
  extracted_json?: {
    strength?: string | null
    dosage_form?: string | null
    unit?: string | null
    raw_text?: string | null
    needs_review?: boolean
  }
}

export interface ApiOrderDetail {
  id: number
  buyer_id: number
  status: string
  revision: number
  total_amount: number | null
  created_at: string
  updated_at: string
  reject_reason?: string | null
  confirmed_revision?: number | null
  reviewed_by?: number | null
  items?: ApiOrderItem[]
}

export interface ApiCatalogMedicine {
  id: number
  brand_name: string
  listed_price: number
  stock_quantity: number
  unit: string
}

export interface ApiDeliveryQueueRow {
  id: number
  status: "APPROVED_DISPATCH" | "SHIPPING"
}

export interface ApiDrugQaResponse {
  answer: string
  citations?: {
    chunk_id?: number
    document_title?: string
    section_title?: string
    page_ref?: string
    excerpt?: string
  }[]
}

// --- Endpoints ---

export function loginSession(username: string) {
  return request<{ user: ApiUser; expires_at: string }>("/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
  })
}

export function logoutSession() {
  return request<{ revoked: boolean }>("/sessions/current", { method: "DELETE" })
}

export function createOrderFromPrescription(file: File) {
  const form = new FormData()
  form.append("file", file)
  return request<ApiOrderDetail>("/orders/from-prescription", {
    method: "POST",
    body: form,
  })
}

export function listBuyerOrders() {
  return request<ApiOrderDetail[]>("/orders")
}

export function getBuyerOrder(id: number) {
  return request<ApiOrderDetail>(`/orders/${id}`)
}

export function confirmOrder(id: number, expectedRevision: number) {
  return request<ApiOrderDetail>(`/orders/${id}/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      expected_revision: expectedRevision,
      idempotency_key: `ui-${id}-${expectedRevision}`,
    }),
  })
}

export function cancelOrder(id: number, reason = "Khách hàng hủy đơn") {
  return request<ApiOrderDetail>(`/orders/${id}/cancel`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  })
}

export function listDeliveryQueue() {
  return request<ApiDeliveryQueueRow[]>("/orders/delivery/queue")
}

export function updateDeliveryStatus(id: number, status: "SHIPPING" | "DELIVERED", note?: string) {
  return request<{ id: number; status: string }>(`/orders/${id}/delivery-status`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, note }),
  })
}

export function listPharmacistOrders() {
  return request<ApiOrderDetail[]>("/pharmacist/orders")
}

export function getPharmacistOrder(id: number) {
  return request<ApiOrderDetail>(`/pharmacist/orders/${id}`)
}

export function getPharmacistCatalog() {
  return request<{ medicines: ApiCatalogMedicine[]; partners: { id: number; name: string }[] }>(
    "/pharmacist/catalog"
  )
}

export function patchOrderItems(
  id: number,
  body: {
    publish: boolean
    expected_revision: number
    items: {
      item_id: number
      medicine_id?: number | null
      drug_name?: string
      dosage?: string | null
      quantity?: number
      supply_source?: "INTERNAL" | "PARTNER"
      pricing_status?: "PRICED" | "PENDING_PRICE"
      unit_price?: number
    }[]
    note?: string
  }
) {
  return request<ApiOrderDetail>(`/pharmacist/orders/${id}/items`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
}

export function dispatchOrder(id: number, expectedRevision: number, note?: string) {
  return request<ApiOrderDetail>(`/pharmacist/orders/${id}/dispatch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ expected_revision: expectedRevision, note }),
  })
}

export function rejectOrder(id: number, reason: string) {
  return request<ApiOrderDetail>(`/pharmacist/orders/${id}/reject`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  })
}

export function askDrugQa(query: string) {
  return request<ApiDrugQaResponse>("/chat/drug-qa", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  })
}

// --- Mappers ---

export function mapApiStatusToUi(o: ApiOrderDetail): OrderStatus {
  switch (o.status) {
    case "PENDING_RECONFIRM":
      return "PENDING_CONFIRM"
    case "PENDING_PHARMACIST":
      if (o.confirmed_revision != null && o.confirmed_revision === o.revision - 1) {
        return "PENDING_APPROVAL"
      }
      return "PENDING_CONFIRM"
    case "APPROVED_DISPATCH":
      return "PICKING"
    case "SHIPPING":
      return "DELIVERING"
    case "DELIVERED":
      return "DELIVERED"
    case "CANCELLED":
      return "CANCELLED"
    case "REJECTED":
      return "REJECTED"
    default:
      return "PENDING_APPROVAL"
  }
}

export function mapApiOrderToUi(o: ApiOrderDetail): Order {
  const items: DrugItem[] = (o.items ?? []).map((it) => {
    const ext = it.extracted_json
    const qty = it.quantity ?? 1
    const unit = ext?.unit || "đơn vị"
    const detailParts = [
      it.dosage || ext?.strength || "",
      ext?.dosage_form || "",
      it.pricing_status === "PENDING_PRICE" ? "Chờ Dược sĩ báo giá" : "",
    ].filter(Boolean)
    return {
      id: `api-item-${it.id}`,
      apiItemId: it.id,
      medicineId: it.medicine_id,
      pricingStatus: it.pricing_status,
      name: it.drug_name || "(Chưa rõ tên thuốc)",
      dosage: it.dosage ?? ext?.strength ?? undefined,
      quantity: qty,
      unitLabel: unit,
      unitPrice: it.unit_price ?? 0,
      quantityLabel: it.quantity != null ? `SL: ${qty} ${unit}` : "SL: Chưa rõ",
      packagingLabel: detailParts.length > 0 ? detailParts.join(" • ") : it.pricing_status,
      price: it.line_total ?? 0,
      stockStatus: ext?.needs_review ? "LOW_STOCK" : "IN_STOCK",
    }
  })

  const itemNames = items.map((i) => i.name).join(", ")
  return {
    id: `api-${o.id}`,
    apiId: o.id,
    revision: o.revision,
    confirmedRevision: o.confirmed_revision ?? null,
    reviewedBy: o.reviewed_by ?? null,
    isApiOrder: true,
    code: `#ORD-${String(o.id).padStart(4, "0")}`,
    customerName: `Khách hàng #${o.buyer_id}`,
    customerPhone: "0912 345 678",
    customerAddress: "TP.HCM (Đơn API thực)",
    distanceKm: 2.0,
    createdAt: new Date(o.created_at).toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    summaryLabel:
      items.length > 0
        ? `${items.length} thuốc • ${itemNames}`
        : `Đơn #${o.id} • ${o.status}`,
    status: mapApiStatusToUi(o),
    items,
    shippingFee: 0,
    sourceFileName: `prescription-${o.id}.png`,
  }
}

export function mapCatalogToInventory(meds: ApiCatalogMedicine[]): InventoryItem[] {
  return meds.map((m) => ({
    id: `med-${m.id}`,
    name: m.brand_name,
    category: "Kho nội bộ (API)",
    packaging: m.unit,
    stockCount: m.stock_quantity,
    maxStock: Math.max(50, m.stock_quantity),
    unit: m.unit,
    price: m.listed_price,
    status: m.stock_quantity <= 0 ? "OUT_OF_STOCK" : m.stock_quantity <= 10 ? "LOW_STOCK" : "IN_STOCK",
  }))
}

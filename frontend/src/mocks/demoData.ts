import type {
  AppNotification,
  BrandOption,
  ChatMessage,
  DemoAccount,
  InventoryItem,
  NewsItem,
  Order,
  RagMessage,
  ReturnRequest,
  SubstituteOption,
} from "../types/pharmacy"

export const FIXED_SHIPPING_FEE = 20000

export function getLowStockThreshold(unit: string, overrideThreshold?: number): number {
  if (
    typeof overrideThreshold === "number" &&
    Number.isFinite(overrideThreshold) &&
    overrideThreshold >= 0
  ) {
    return overrideThreshold
  }
  const normalized = unit.trim().toLowerCase()
  if (normalized === "hộp" || normalized === "hop") return 20
  if (normalized === "vỉ" || normalized === "vi") return 30
  if (normalized === "viên" || normalized === "vien") return 100
  return 20
}

export function computeInventoryStatus(
  stockCount: number,
  unit: string,
  overrideThreshold?: number
): "OUT_OF_STOCK" | "LOW_STOCK" | "IN_STOCK" {
  if (stockCount <= 0) return "OUT_OF_STOCK"
  if (stockCount <= getLowStockThreshold(unit, overrideThreshold)) return "LOW_STOCK"
  return "IN_STOCK"
}

export function isInventoryAlert(item: Pick<InventoryItem, "status">): boolean {
  return item.status === "OUT_OF_STOCK" || item.status === "LOW_STOCK"
}

export function sortInventoryByLowestStock(items: InventoryItem[]): InventoryItem[] {
  return [...items].sort((a, b) => {
    const statusDiff = statusPriority(a.status) - statusPriority(b.status)
    if (statusDiff !== 0) return statusDiff
    if (a.stockCount !== b.stockCount) return a.stockCount - b.stockCount
    const ratioA = a.stockCount / Math.max(1, a.maxStock)
    const ratioB = b.stockCount / Math.max(1, b.maxStock)
    if (ratioA !== ratioB) return ratioA - ratioB
    return a.name.localeCompare(b.name, "vi")
  })
}

export function getRestockPresets(unit: string): number[] {
  const normalized = unit.trim().toLowerCase()
  if (normalized === "viên" || normalized === "vien") return [50, 100, 200]
  if (normalized === "vỉ" || normalized === "vi") return [15, 30, 60]
  return [10, 20, 50]
}

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
}

function statusPriority(status: InventoryItem["status"]): number {
  if (status === "OUT_OF_STOCK") return 0
  if (status === "LOW_STOCK") return 1
  return 2
}

function isWordStartMatch(haystack: string, query: string): boolean {
  if (!haystack) return false
  if (haystack.startsWith(query)) return true
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return new RegExp(`(?:^|[\\s\\-/(])${escaped}`).test(haystack)
}

export function searchInventoryItems(
  items: InventoryItem[],
  rawQuery: string,
  signal?: AbortSignal
): Promise<InventoryItem[]> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"))
      return
    }

    const q = normalizeSearchText(rawQuery.trim())
    if (q.length < 5) {
      resolve([])
      return
    }

    const onAbort = () => {
      window.clearTimeout(timer)
      reject(new DOMException("Aborted", "AbortError"))
    }

    const timer = window.setTimeout(() => {
      signal?.removeEventListener("abort", onAbort)
      const scored = items
        .map((item) => {
          const nameNorm = normalizeSearchText(item.name)
          const ingredientNorm = normalizeSearchText(item.activeIngredient ?? "")
          const codeNorm = normalizeSearchText(item.code ?? "")
          const categoryNorm = normalizeSearchText(item.category)

          const matched =
            nameNorm.includes(q) ||
            ingredientNorm.includes(q) ||
            codeNorm.includes(q) ||
            categoryNorm.includes(q)

          if (!matched) return null

          const prefixMatch =
            isWordStartMatch(nameNorm, q) ||
            isWordStartMatch(ingredientNorm, q) ||
            isWordStartMatch(codeNorm, q)

          return {
            item,
            statusRank: statusPriority(item.status),
            prefixRank: prefixMatch ? 0 : 1,
          }
        })
        .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
        .sort((a, b) => {
          if (a.statusRank !== b.statusRank) return a.statusRank - b.statusRank
          if (a.prefixRank !== b.prefixRank) return a.prefixRank - b.prefixRank
          return a.item.name.localeCompare(b.item.name, "vi")
        })
        .map((entry) => entry.item)

      resolve(scored)
    }, 60)

    signal?.addEventListener("abort", onAbort, { once: true })
  })
}

export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString("vi-VN")}đ`
}

export function calcOrderSubtotal(order: Order): number {
  return order.items
    .filter((item) => item.stockStatus !== "OUT_OF_STOCK")
    .reduce((sum, item) => sum + item.price, 0)
}

export function calcOrderTotal(order: Order): number {
  return calcOrderSubtotal(order) + order.shippingFee
}

export const DEMO_ACCOUNTS: Record<DemoAccount["role"], DemoAccount> = {
  buyer: {
    role: "buyer",
    label: "Khách hàng",
    name: "Nguyễn Văn Minh",
    account: "0912 345 678",
    hint: "Nguyễn Văn Minh • Khách hàng",
    initials: "M",
  },
  pharmacist: {
    role: "pharmacist",
    label: "Dược sĩ",
    name: "DS. Trần Thị Lan",
    account: "duocsi.lan@vnmed24.vn",
    hint: "DS. Trần Thị Lan • Dược sĩ duyệt",
    initials: "TL",
    title: "Dược sĩ phụ trách",
  },
  shipper: {
    role: "shipper",
    label: "Shipper",
    name: "Phạm Văn Hùng",
    account: "0988 112 233",
    hint: "Phạm Văn Hùng • Shipper",
    initials: "PH",
    title: "Nhân viên giao hàng VNMED24",
  },
}

export const PHARMACY_PICKUP_POINT = {
  name: "Kho nhà thuốc VNMED24",
  address: "128 Nguyễn Trãi, P. Bến Thành, Q.1, TP.HCM",
  phone: "1900 2424",
}

export const PARACETAMOL_BRANDS: BrandOption[] = [
  {
    id: "brand-hapacol",
    name: "Hapacol 500",
    manufacturer: "Dược Hậu Giang",
    origin: "VN",
    price: 45000,
    unitPriceLabel: "2.250đ/viên",
    badgeText: "Đang chọn",
    savingsDiff: 0,
    stockStatus: "IN_STOCK",
  },
  {
    id: "brand-imexpharm",
    name: "Paracetamol 500mg Imexpharm",
    manufacturer: "Imexpharm",
    origin: "VN",
    price: 30000,
    unitPriceLabel: "1.500đ/viên",
    badgeText: "Tiết kiệm 15.000đ",
    savingsDiff: -15000,
    stockStatus: "IN_STOCK",
  },
  {
    id: "brand-panadol",
    name: "Panadol Extra / Panadol 500mg",
    manufacturer: "GlaxoSmithKline",
    origin: "Pháp",
    price: 65000,
    unitPriceLabel: "3.250đ/viên",
    savingsDiff: 20000,
    stockStatus: "IN_STOCK",
  },
]

export const ALPHA_CHOAY_SUBSTITUTES: SubstituteOption[] = [
  {
    id: "sub-serratio",
    name: "Serratiopeptidase 10mg",
    activeIngredient: "Serratiopeptidase",
    packagingLabel: "Hộp 2 vỉ x 10 viên",
    stockCount: 30,
    price: 55000,
    recommended: true,
    note: "Cùng công dụng hỗ trợ giảm sưng viêm",
  },
  {
    id: "sub-bromelain",
    name: "Bromelain 500mg",
    activeIngredient: "Bromelain",
    packagingLabel: "Hộp 30 viên",
    stockCount: 18,
    price: 65000,
    note: "Chiết xuất enzym hỗ trợ tiêu viêm",
  },
  {
    id: "sub-lysozyme",
    name: "Lysozyme 30mg",
    activeIngredient: "Lysozyme hydrochloride",
    packagingLabel: "Vỉ 10 viên",
    stockCount: 45,
    price: 48000,
    note: "Hỗ trợ giảm phù nề đường hô hấp",
  },
]

export function createInitialOrders(): Order[] {
  return [
    {
      id: "order-089",
      code: "#VN-2026-089",
      customerName: "Nguyễn Văn Minh",
      customerPhone: "0912 345 678",
      customerAddress: "45 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM",
      distanceKm: 1.2,
      createdAt: "Hôm nay, 10:24",
      waitTimeLabel: "5 phút trước",
      summaryLabel: "2 thuốc • Augmentin 1g, Paracetamol",
      status: "PENDING_CONFIRM",
      shippingFee: FIXED_SHIPPING_FEE,
      shipperName: "Phạm Hùng",
      shipperPhone: "0988 112 233",
      etaMinutes: "10–15 phút",
      sourceFileName: "IMG_20261228_1023.jpg",
      items: [
        {
          id: "item-089-1",
          name: "Augmentin 1g",
          activeIngredient: "Amoxicillin + Acid Clavulanic",
          dosage: "1 viên × 2 lần/ngày, đầu bữa ăn",
          quantity: 14,
          unitLabel: "viên",
          unitPrice: 15000,
          quantityLabel: "SL: 14 viên",
          packagingLabel: "Hộp GlaxoSmithKline",
          category: "Kháng sinh",
          price: 210000,
          stockCount: 42,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
        {
          id: "item-089-2",
          name: "Paracetamol 500mg",
          activeIngredient: "Paracetamol 500mg",
          dosage: "1–2 viên khi sốt > 38.5°C",
          quantity: 20,
          unitLabel: "viên",
          unitPrice: 2250,
          quantityLabel: "SL: 20 viên",
          packagingLabel: "Vỉ 10 viên • Hapacol 500",
          category: "Giảm đau, hạ sốt",
          price: 45000,
          stockCount: 85,
          stockUnit: "vỉ",
          stockStatus: "IN_STOCK",
          brandOptions: PARACETAMOL_BRANDS,
          selectedBrandId: "brand-hapacol",
        },
      ],
    },
    {
      id: "order-087",
      code: "#VN-2026-087",
      customerName: "Nguyễn Văn Minh",
      customerPhone: "0912 345 678",
      customerAddress: "45 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM",
      distanceKm: 1.2,
      createdAt: "Hôm nay, 09:50",
      waitTimeLabel: "15 phút trước",
      summaryLabel: "2 thuốc • Zinnat 500mg, Oresol 245",
      status: "PENDING_APPROVAL",
      shippingFee: FIXED_SHIPPING_FEE,
      sourceFileName: "Don_Ho_Hap_087.jpg",
      items: [
        {
          id: "item-087-1",
          name: "Zinnat 500mg",
          activeIngredient: "Cefuroxim 500mg",
          dosage: "1 viên × 2 lần/ngày sau ăn",
          quantity: 10,
          unitLabel: "viên",
          unitPrice: 22000,
          quantityLabel: "SL: 10 viên",
          packagingLabel: "Hộp 10 viên GSK",
          category: "Kháng sinh",
          price: 220000,
          stockCount: 32,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
        {
          id: "item-087-2",
          name: "Oresol 245 bù điện giải",
          activeIngredient: "Glucose + Natri clorid",
          dosage: "Pha 1 gói với 200ml nước đun sôi để nguội",
          quantity: 10,
          unitLabel: "gói",
          unitPrice: 4200,
          quantityLabel: "SL: 10 gói",
          packagingLabel: "Hộp 20 gói",
          category: "Tiêu hóa",
          price: 42000,
          stockCount: 58,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
      ],
    },
    {
      id: "order-084",
      code: "#VN-2026-084",
      customerName: "Nguyễn Văn Minh",
      customerPhone: "0912 345 678",
      customerAddress: "45 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM",
      distanceKm: 1.2,
      createdAt: "Hôm nay, 10:20",
      waitTimeLabel: "10 phút trước",
      summaryLabel: "3 thuốc • Đơn Tim mạch định kỳ",
      status: "DELIVERING",
      shippingFee: FIXED_SHIPPING_FEE,
      shipperName: "Phạm Hùng",
      shipperPhone: "0988 112 233",
      etaMinutes: "10–15 phút",
      sourceFileName: "Don_Tim_Mach_084.pdf",
      items: [
        {
          id: "item-084-1",
          name: "Amlodipin 5mg",
          dosage: "1 viên/ngày vào buổi sáng",
          quantity: 30,
          unitLabel: "viên",
          unitPrice: 4000,
          quantityLabel: "SL: 30 viên",
          packagingLabel: "Hộp 3 vỉ",
          price: 120000,
          stockCount: 60,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
        {
          id: "item-084-2",
          name: "Atorvastatin 10mg",
          dosage: "1 viên/ngày vào buổi tối",
          quantity: 30,
          unitLabel: "viên",
          unitPrice: 6167,
          quantityLabel: "SL: 30 viên",
          packagingLabel: "Hộp 3 vỉ",
          price: 185000,
          stockCount: 28,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
        {
          id: "item-084-3",
          name: "Aspirin 81mg",
          dosage: "1 viên/ngày sau bữa ăn",
          quantity: 30,
          unitLabel: "viên",
          unitPrice: 3167,
          quantityLabel: "SL: 30 viên",
          packagingLabel: "Hộp 3 vỉ",
          price: 95000,
          stockCount: 40,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
      ],
    },
    {
      id: "order-092",
      code: "#VN-2026-092",
      customerName: "Nguyễn Văn Minh",
      customerPhone: "0912 345 678",
      customerAddress: "45 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM",
      distanceKm: 1.2,
      createdAt: "Hôm nay, 10:29",
      waitTimeLabel: "2 phút trước",
      lastChatPreview: "Dạ loại đó có cần lưu ý gì khi uống cùng Augmentin không ạ?",
      summaryLabel: "3 thuốc • Alpha Choay hết hàng",
      status: "OUT_OF_STOCK_BLOCKED",
      consultStage: "URGENT",
      shippingFee: FIXED_SHIPPING_FEE,
      shipperName: "Phạm Hùng",
      shipperPhone: "0988 112 233",
      etaMinutes: "15–20 phút",
      sourceFileName: "IMG_20261228_1028.jpg",
      items: [
        {
          id: "item-092-1",
          name: "Augmentin 1g",
          activeIngredient: "Amoxicillin + Acid Clavulanic",
          dosage: "1 viên × 2 lần/ngày, đầu bữa ăn",
          quantity: 14,
          unitLabel: "viên",
          unitPrice: 15000,
          quantityLabel: "SL: 14 viên",
          packagingLabel: "Hộp GlaxoSmithKline",
          category: "Kháng sinh",
          price: 210000,
          stockCount: 42,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
        {
          id: "item-092-2",
          name: "Paracetamol 500mg",
          activeIngredient: "Paracetamol 500mg",
          dosage: "1–2 viên khi sốt > 38.5°C",
          quantity: 20,
          unitLabel: "viên",
          unitPrice: 2250,
          quantityLabel: "SL: 20 viên",
          packagingLabel: "Vỉ 10 viên • Hapacol 500",
          category: "Giảm đau, hạ sốt",
          price: 45000,
          stockCount: 85,
          stockUnit: "vỉ",
          stockStatus: "IN_STOCK",
          brandOptions: PARACETAMOL_BRANDS,
          selectedBrandId: "brand-hapacol",
        },
        {
          id: "item-092-3",
          name: "Alpha Choay 4.2mg",
          activeIngredient: "Chymotrypsin 4.2mg",
          dosage: "2 viên × 3 lần/ngày, ngậm dưới lưỡi",
          quantity: 20,
          unitLabel: "viên",
          unitPrice: 3000,
          quantityLabel: "SL: 20 viên",
          packagingLabel: "Hộp 2 vỉ",
          category: "Kháng viêm phù nề",
          price: 60000,
          stockCount: 0,
          stockUnit: "hộp",
          stockStatus: "OUT_OF_STOCK",
        },
      ],
    },
    {
      id: "order-088",
      code: "#VN-2026-088",
      customerName: "Lê Thị Hương",
      customerPhone: "0903 456 789",
      customerAddress: "18 Hai Bà Trưng, Q.1, TP.HCM",
      distanceKm: 2.1,
      createdAt: "Hôm nay, 10:12",
      waitTimeLabel: "12 phút trước",
      lastChatPreview: "Cảm ơn dược sĩ đã hướng dẫn liều bé uống, chị đã xác nhận chốt đơn rồi nhé.",
      summaryLabel: "3 thuốc • Đơn Nhi khoa",
      status: "PENDING_APPROVAL",
      consultStage: "COMPLETED",
      consultOutcome: "CONFIRMED",
      shippingFee: FIXED_SHIPPING_FEE,
      shipperName: "Phạm Hùng",
      shipperPhone: "0988 112 233",
      etaMinutes: "15–20 phút",
      sourceFileName: "Don_Nhi_Khoa_088.jpg",
      items: [
        {
          id: "item-088-1",
          name: "Hapacol 250",
          dosage: "1 gói khi sốt, cách nhau 4–6 giờ",
          quantity: 10,
          unitLabel: "gói",
          unitPrice: 8000,
          quantityLabel: "SL: 10 gói",
          packagingLabel: "Hộp 24 gói",
          category: "Hạ sốt trẻ em",
          price: 80000,
          stockCount: 25,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
        {
          id: "item-088-2",
          name: "Zinnat 125mg/5ml",
          dosage: "5ml × 2 lần/ngày sau ăn",
          quantity: 1,
          unitLabel: "chai",
          unitPrice: 220000,
          quantityLabel: "SL: 1 chai",
          packagingLabel: "Hỗn dịch uống 70ml",
          category: "Kháng sinh",
          price: 220000,
          stockCount: 14,
          stockUnit: "chai",
          stockStatus: "IN_STOCK",
        },
        {
          id: "item-088-3",
          name: "Oresol 245",
          dosage: "Pha 1 gói với 200ml nước đun sôi để nguội",
          quantity: 10,
          unitLabel: "gói",
          unitPrice: 6000,
          quantityLabel: "SL: 10 gói",
          packagingLabel: "Bù nước điện giải",
          category: "Tiêu hóa",
          price: 60000,
          stockCount: 55,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
      ],
    },
    {
      id: "order-090",
      code: "#VN-2026-090",
      customerName: "Trần Thị Mai",
      customerPhone: "0977 889 900",
      customerAddress: "92 Pasteur, Q.3, TP.HCM",
      distanceKm: 1.8,
      createdAt: "Hôm nay, 10:21",
      waitTimeLabel: "8 phút trước",
      lastChatPreview: "Chị đợi bên kho báo có thể đổi loại cùng hoạt chất giúp chị nhé.",
      summaryLabel: "Omeprazol 20mg còn 5/20 viên",
      status: "OUT_OF_STOCK_BLOCKED",
      consultStage: "URGENT",
      shippingFee: FIXED_SHIPPING_FEE,
      sourceFileName: "Don_Da_Day_090.jpg",
      items: [
        {
          id: "item-090-1",
          name: "Omeprazol 20mg",
          dosage: "1 viên/ngày trước bữa sáng 30 phút",
          quantity: 20,
          unitLabel: "viên",
          unitPrice: 3750,
          quantityLabel: "SL: 20 viên",
          packagingLabel: "Vỉ 10 viên",
          category: "Dạ dày",
          price: 75000,
          stockCount: 5,
          stockUnit: "viên",
          stockStatus: "LOW_STOCK",
        },
      ],
    },
    {
      id: "order-091",
      code: "#VN-2026-091",
      customerName: "Phạm Quốc Bảo",
      customerPhone: "0934 567 890",
      customerAddress: "64 Võ Văn Tần, Q.3, TP.HCM",
      distanceKm: 1.9,
      createdAt: "Hôm nay, 09:55",
      waitTimeLabel: "18 phút trước",
      lastChatPreview: "Dược sĩ cho em hỏi thuốc đổi có uống sau ăn sáng được không ạ?",
      summaryLabel: "2 thuốc • Đã đề xuất đổi sang Serratiopeptidase 10mg",
      status: "REVISED_PENDING",
      consultStage: "IN_PROGRESS",
      shippingFee: FIXED_SHIPPING_FEE,
      sourceFileName: "Don_Viem_Hong_091.jpg",
      replacedPair: { from: "Alpha Choay 4.2mg", to: "Serratiopeptidase 10mg" },
      revisionNote: "Đổi sang Serratiopeptidase 10mg cùng công dụng hỗ trợ giảm sưng viêm",
      items: [
        {
          id: "item-091-1",
          name: "Augmentin 1g",
          quantity: 14,
          unitLabel: "viên",
          unitPrice: 15000,
          quantityLabel: "SL: 14 viên",
          packagingLabel: "Hộp 14 viên GSK",
          category: "Kháng sinh",
          price: 210000,
          stockCount: 42,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
        {
          id: "item-091-2",
          name: "Serratiopeptidase 10mg",
          activeIngredient: "Serratiopeptidase",
          quantity: 1,
          unitLabel: "hộp",
          unitPrice: 55000,
          quantityLabel: "SL: 1 hộp",
          packagingLabel: "Hộp 2 vỉ x 10 viên",
          category: "Kháng viêm phù nề",
          price: 55000,
          stockCount: 30,
          stockUnit: "hộp",
          stockStatus: "SUBSTITUTED",
          replacedFrom: "Alpha Choay 4.2mg",
        },
      ],
    },
    {
      id: "order-082",
      code: "#VN-2026-082",
      customerName: "Nguyễn Văn Minh",
      customerPhone: "0912 345 678",
      customerAddress: "45 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM",
      distanceKm: 1.2,
      createdAt: "Hôm qua, 15:40",
      summaryLabel: "2 thuốc • Nexium Mups 40mg, Gaviscon",
      status: "DELIVERED",
      shippingFee: FIXED_SHIPPING_FEE,
      shipperName: "Phạm Hùng",
      shipperPhone: "0988 112 233",
      sourceFileName: "Don_Da_Day_082.jpg",
      items: [
        {
          id: "item-082-1",
          name: "Nexium Mups 40mg",
          activeIngredient: "Esomeprazol 40mg",
          dosage: "1 viên/ngày trước bữa sáng 30 phút",
          quantity: 14,
          unitLabel: "viên",
          unitPrice: 20000,
          quantityLabel: "SL: 14 viên",
          packagingLabel: "Hộp 2 vỉ × 7 viên",
          category: "Dạ dày",
          price: 280000,
          stockCount: 24,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
        {
          id: "item-082-2",
          name: "Gaviscon hỗn dịch",
          activeIngredient: "Natri alginat + Natri bicarbonat",
          dosage: "1 gói sau bữa ăn và trước khi ngủ",
          quantity: 10,
          unitLabel: "gói",
          unitPrice: 8500,
          quantityLabel: "SL: 10 gói",
          packagingLabel: "Hộp 24 gói",
          category: "Dạ dày",
          price: 85000,
          stockCount: 36,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
      ],
    },
    {
      id: "order-081",
      code: "#VN-2026-081",
      customerName: "Nguyễn Văn Minh",
      customerPhone: "0912 345 678",
      customerAddress: "45 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM",
      distanceKm: 1.2,
      createdAt: "Hôm qua, 18:15",
      lastChatPreview: "Dạ để hôm sau mình đặt lại sau nhé, cảm ơn dược sĩ tư vấn ạ.",
      summaryLabel: "2 thuốc • Panadol Extra, Vitamin C",
      status: "CANCELLED",
      consultStage: "COMPLETED",
      consultOutcome: "CANCELLED",
      shippingFee: FIXED_SHIPPING_FEE,
      sourceFileName: "Don_Cam_Cum_081.jpg",
      items: [
        {
          id: "item-081-1",
          name: "Panadol Extra 500mg",
          activeIngredient: "Paracetamol 500mg + Cafein 65mg",
          dosage: "1 viên khi đau đầu hoặc sốt, cách nhau 4–6 giờ",
          quantity: 10,
          unitLabel: "viên",
          unitPrice: 6500,
          quantityLabel: "SL: 10 viên",
          packagingLabel: "Vỉ 10 viên",
          category: "Giảm đau - Hạ sốt",
          price: 65000,
          stockCount: 40,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
        {
          id: "item-081-2",
          name: "Vitamin C 1000mg",
          activeIngredient: "Acid ascorbic 1000mg",
          dosage: "1 viên sủi/ngày sau bữa sáng",
          quantity: 1,
          unitLabel: "tuýp",
          unitPrice: 145000,
          quantityLabel: "SL: 1 tuýp",
          packagingLabel: "Tuýp 20 viên sủi",
          category: "Vitamin & Khoáng chất",
          price: 145000,
          stockCount: 35,
          stockUnit: "tuýp",
          stockStatus: "IN_STOCK",
        },
      ],
    },
    {
      id: "order-078",
      code: "#VN-2026-078",
      customerName: "Nguyễn Văn Minh",
      customerPhone: "0912 345 678",
      customerAddress: "45 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM",
      distanceKm: 1.2,
      createdAt: "2 ngày trước, 20:40",
      summaryLabel: "2 thuốc • Smecta, Men vi sinh Enterogermina",
      status: "CANCELLED",
      shippingFee: FIXED_SHIPPING_FEE,
      sourceFileName: "Don_Tieu_Hoa_078.jpg",
      items: [
        {
          id: "item-078-1",
          name: "Smecta 3g",
          activeIngredient: "Diosmectite 3g",
          dosage: "1 gói × 3 lần/ngày pha với 50ml nước",
          quantity: 10,
          unitLabel: "gói",
          unitPrice: 5500,
          quantityLabel: "SL: 10 gói",
          packagingLabel: "Hộp 30 gói",
          category: "Tiêu hóa",
          price: 55000,
          stockCount: 42,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
        {
          id: "item-078-2",
          name: "Enterogermina 2 tỷ",
          activeIngredient: "Bacillus clausii",
          dosage: "1 ống × 2 lần/ngày uống trực tiếp",
          quantity: 10,
          unitLabel: "ống",
          unitPrice: 9500,
          quantityLabel: "SL: 10 ống",
          packagingLabel: "Hộp 20 ống uống",
          category: "Tiêu hóa",
          price: 95000,
          stockCount: 30,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
      ],
    },
    {
      id: "order-075",
      code: "#VN-2026-075",
      customerName: "Nguyễn Văn Minh",
      customerPhone: "0912 345 678",
      customerAddress: "45 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM",
      distanceKm: 1.2,
      createdAt: "4 ngày trước, 09:10",
      summaryLabel: "2 thuốc • Cetirizin 10mg, Xịt mũi Sterimar",
      status: "CANCELLED",
      shippingFee: FIXED_SHIPPING_FEE,
      sourceFileName: "Don_Di_Ung_075.jpg",
      items: [
        {
          id: "item-075-1",
          name: "Cetirizin 10mg",
          activeIngredient: "Cetirizin hydroclorid 10mg",
          dosage: "1 viên/ngày vào buổi tối",
          quantity: 10,
          unitLabel: "viên",
          unitPrice: 2500,
          quantityLabel: "SL: 10 viên",
          packagingLabel: "Vỉ 10 viên",
          category: "Chống dị ứng",
          price: 25000,
          stockCount: 55,
          stockUnit: "hộp",
          stockStatus: "IN_STOCK",
        },
        {
          id: "item-075-2",
          name: "Xịt mũi Sterimar 50ml",
          activeIngredient: "Nước biển sâu tinh khiết",
          dosage: "Xịt 1–2 nhát mỗi bên mũi, 2–3 lần/ngày",
          quantity: 1,
          unitLabel: "chai",
          unitPrice: 135000,
          quantityLabel: "SL: 1 chai",
          packagingLabel: "Chai xịt 50ml",
          category: "Tai Mũi Họng",
          price: 135000,
          stockCount: 28,
          stockUnit: "chai",
          stockStatus: "IN_STOCK",
        },
      ],
    },
  ]
}

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: "msg-1",
    sender: "pharmacist",
    text: "Chào Minh, mình đã nhận đơn #VN-2026-092. Hiện thuốc Alpha Choay 4.2mg trong kho đang hết. Mình đề xuất đổi sang loại tương đương có sẵn là Serratiopeptidase 10mg (cùng công dụng hỗ trợ giảm sưng viêm) nhé. Bạn xem có đồng ý không ạ?",
    time: "10:31",
  },
  {
    id: "msg-2",
    sender: "buyer",
    text: "Dạ loại đó có cần lưu ý gì khi uống cùng Augmentin không ạ?",
    time: "10:32",
  },
]

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: "notif-b-1",
    role: "buyer",
    kind: "pharmacist_confirm",
    title: "Dược sĩ nhờ bạn xác nhận đơn #VN-2026-092",
    message:
      "Dược sĩ Lan Anh đã kiểm tra kho và đề xuất đổi Alpha Choay sang Serratiopeptidase 10mg. Mời bạn xem và xác nhận chốt đơn.",
    orderId: "order-092",
    targetScreen: "buyer-chat-9a",
    time: "2 phút trước",
    read: false,
  },
  {
    id: "notif-b-2",
    role: "buyer",
    kind: "ai_confirm",
    title: "AI đã đọc xong đơn #VN-2026-089",
    message:
      "Hệ thống AI đã trích xuất đủ 2 thuốc còn hàng (275.000đ). Mời bạn kiểm tra báo giá và xác nhận mua.",
    orderId: "order-089",
    targetScreen: "buyer-quote-4a",
    time: "5 phút trước",
    read: false,
  },
  {
    id: "notif-b-3",
    role: "buyer",
    kind: "delivery",
    title: "Đơn #VN-2026-084 đang trên đường giao",
    message:
      "Shipper Phạm Hùng đang giao đơn Tim mạch định kỳ, dự kiến tới trong 10–15 phút.",
    orderId: "order-084",
    targetScreen: "buyer-tracking-4d",
    time: "15 phút trước",
    read: true,
  },
  {
    id: "notif-p-1",
    role: "pharmacist",
    kind: "pharmacist_task",
    title: "Đơn #VN-2026-092 cần tư vấn đổi thuốc",
    message: "Khách Nguyễn Văn Minh có thuốc Alpha Choay 4.2mg hết hàng đang chờ tư vấn.",
    orderId: "order-092",
    targetScreen: "pharmacist-consult-10",
    time: "2 phút trước",
    read: false,
  },
  {
    id: "notif-p-2",
    role: "pharmacist",
    kind: "pharmacist_task",
    title: "Đơn #VN-2026-087 chờ duyệt đi ship",
    message:
      "Khách Nguyễn Văn Minh đã xác nhận mua 2 thuốc. Vui lòng kiểm duyệt để bàn giao Shipper.",
    orderId: "order-087",
    targetScreen: "pharmacist-approval-7",
    time: "12 phút trước",
    read: false,
  },
  {
    id: "notif-s-1",
    role: "shipper",
    kind: "delivery",
    title: "Chuyến giao #VN-2026-084 đang hoạt động",
    message: "Giao đến 45 Lê Lợi, Q.1 (Nguyễn Văn Minh) • COD 420.000đ.",
    orderId: "order-084",
    targetScreen: "shipper-delivery",
    time: "10 phút trước",
    read: false,
  },
]

export const CLOSED_CHAT_HISTORIES: Record<
  string,
  { pharmacistName: string; closedAt: string; messages: ChatMessage[] }
> = {
  "order-084": {
    pharmacistName: "DS. Trần Thị Lan",
    closedAt: "Hôm nay, 09:42",
    messages: [
      {
        id: "hist-084-1",
        sender: "buyer",
        text: "Chào dược sĩ, đơn Tim mạch định kỳ của bố em lần này uống thuốc huyết áp lúc sáng hay tối thì tốt hơn ạ?",
        time: "09:34",
      },
      {
        id: "hist-084-2",
        sender: "pharmacist",
        text: "Chào Minh, với đơn #VN-2026-084 thuốc huyết áp nên uống cố định vào buổi sáng sau ăn nhẹ khoảng 30 phút để ổn định huyết áp cả ngày nhé.",
        time: "09:36",
      },
      {
        id: "hist-084-3",
        sender: "buyer",
        text: "Dạ em hiểu rồi ạ, kho đủ cả 3 loại thuốc luôn phải không dược sĩ?",
        time: "09:39",
      },
      {
        id: "hist-084-4",
        sender: "pharmacist",
        text: "Dạ kho nội bộ VNMED24 có đủ cả 3 thuốc chuẩn GPP. Mình đã xác nhận đơn và bàn giao Shipper Phạm Hùng giao trong 15 phút, cảm ơn Minh nhé!",
        time: "09:41",
      },
    ],
  },
  "order-081": {
    pharmacistName: "Dược sĩ Lan Anh",
    closedAt: "Hôm qua, 18:22",
    messages: [
      {
        id: "hist-081-1",
        sender: "buyer",
        text: "Dược sĩ ơi, Panadol Extra có uống chung với viên sủi Vitamin C 1000mg được không ạ?",
        time: "18:16",
      },
      {
        id: "hist-081-2",
        sender: "pharmacist",
        text: "Chào Minh, bạn có thể dùng cả hai nhưng nên uống Vitamin C vào buổi sáng sau ăn và giãn cách với Panadol Extra khoảng 1–2 giờ để tránh kích ứng dạ dày nhé.",
        time: "18:18",
      },
      {
        id: "hist-081-3",
        sender: "buyer",
        text: "Dạ em cảm ơn, ở nhà em vừa kiểm tra lại còn vỉ thuốc hạ sốt nên để hôm sau em đặt lại đơn này sau nhé ạ.",
        time: "18:20",
      },
      {
        id: "hist-081-4",
        sender: "pharmacist",
        text: "Dạ vâng, VNMED24 đã hỗ trợ hủy miễn phí đơn #VN-2026-081. Khi nào cần bạn có thể vào mục Đặt lại đơn bất cứ lúc nào nhé!",
        time: "18:22",
      },
    ],
  },
}

export const INITIAL_RAG_MESSAGES: RagMessage[] = [
  {
    id: "rag-1",
    sender: "user",
    text: "Augmentin 1g uống lúc nào tốt nhất và cần lưu ý gì khi dùng?",
    time: "10:15",
  },
  {
    id: "rag-2",
    sender: "ai",
    title: "Augmentin 1g (Amoxicillin + Clavulanic)",
    sections: {
      indication:
        "Điều trị nhiễm khuẩn đường hô hấp trên/dưới, tai mũi họng và tiết niệu do vi khuẩn nhạy cảm.",
      usage:
        "Uống ngay đầu bữa ăn để giảm kích ứng dạ dày và tăng hấp thu thuốc. Nuốt nguyên viên với nước lọc.",
      storage:
        "Giữ trong vỉ kín ở nơi khô ráo, nhiệt độ dưới 25°C, tránh ánh sáng trực tiếp.",
      caution:
        "Không tự ý ngưng thuốc giữa chừng. Thông báo ngay cho dược sĩ nếu có tiền sử dị ứng nhóm Penicillin.",
    },
    citation: {
      source: "Dược Thư Quốc Gia VN",
      page: 142,
      excerpt:
        "Chuyên luận Amoxicillin + Acid Clavulanic (trang 142): Nên uống thuốc vào đầu bữa ăn để hạn chế rối loạn tiêu hóa và tối ưu sinh khả dụng của acid clavulanic. Theo dõi dấu hiệu quá mẫn da liễu trong 48 giờ đầu.",
    },
    time: "10:15",
  },
]

export const RAG_QUICK_PROMPTS = [
  "Paracetamol 500mg dùng tối đa mấy viên?",
  "Serratiopeptidase uống cùng kháng sinh được không?",
  "Cách bảo quản thuốc kháng sinh mùa nóng?",
]

export const RAG_KNOWLEDGE_BASE: Record<string, Omit<RagMessage, "id" | "sender" | "time">> = {
  paracetamol: {
    title: "Paracetamol 500mg (Hapacol / Panadol)",
    sections: {
      indication: "Giảm đau nhẹ đến vừa (đau đầu, đau răng, đau cơ) và hạ sốt.",
      usage:
        "Người lớn uống 1–2 viên mỗi 4–6 giờ khi cần. Không quá 8 viên (4.000mg) trong 24 giờ.",
      storage: "Bảo quản nơi khô thoáng dưới 30°C, tránh ẩm và để xa tầm tay trẻ em.",
      caution:
        "Không dùng chung với các thuốc khác cũng chứa Paracetamol. Thận trọng ở người suy gan hoặc uống rượu thường xuyên.",
    },
    citation: {
      source: "Dược Thư Quốc Gia VN",
      page: 1128,
      excerpt:
        "Chuyên luận Paracetamol (trang 1128): Liều tối đa cho người lớn không vượt quá 4g/ngày để tránh độc tính trên gan.",
    },
  },
  serratio: {
    title: "Serratiopeptidase 10mg",
    sections: {
      indication: "Hỗ trợ giảm sưng, phù nề sau viêm nhiễm hoặc chấn thương phần mềm.",
      usage: "Uống sau bữa ăn với nhiều nước lọc để hạn chế kích ứng dạ dày.",
      storage: "Giữ nguyên trong bao bì kín, nhiệt độ dưới 25°C, tránh ánh sáng.",
      caution:
        "Có thể dùng cùng nhóm kháng sinh theo chỉ định bác sĩ. Cần thông báo cho dược sĩ nếu đang dùng thuốc chống đông máu.",
    },
    citation: {
      source: "Dược Thư Quốc Gia VN",
      page: 1496,
      excerpt:
        "Tham khảo nhóm enzym kháng viêm (trang 1496): Có thể phối hợp điều trị hỗ trợ kháng khuẩn; thận trọng ở bệnh nhân rối loạn đông máu.",
    },
  },
  storage: {
    title: "Bảo quản thuốc kháng sinh đúng cách",
    sections: {
      indication: "Áp dụng cho viên nén, viên nang và hỗn dịch kháng sinh dùng tại nhà.",
      usage:
        "Luôn giữ nguyên thuốc trong vỉ hoặc lọ gốc có nhãn hướng dẫn để theo dõi hạn dùng.",
      storage:
        "Nhiệt độ lý tưởng 15–25°C, tránh đặt gần bếp, cửa sổ nắng trực tiếp hoặc phòng tắm ẩm ướt.",
      caution:
        "Không sử dụng thuốc khi có dấu hiệu đổi màu, chảy nước hoặc mùi lạ. Liên hệ dược sĩ nếu nghi ngờ thuốc hỏng.",
    },
    citation: {
      source: "Hướng dẫn GPP · Bộ Y tế",
      page: 38,
      excerpt:
        "Quy định bảo quản thuốc tại hộ gia đình: Độ ẩm cao và nhiệt độ trên 30°C làm suy giảm nhanh hoạt lực kháng sinh nhóm beta-lactam.",
    },
  },
}

export const HEALTH_NEWS: NewsItem[] = [
  {
    id: "news-1",
    tag: "Khuyến cáo",
    title: "Cách bảo quản thuốc kháng sinh đúng cách trong mùa nóng",
    source: "Sức khỏe & Đời sống",
    timeAgo: "2 giờ trước",
    image: "/assets/news-1.png",
    summary:
      "Kháng sinh nhóm Beta-lactam như Augmentin rất nhạy cảm với độ ẩm và nhiệt độ cao. Nên để thuốc ở nơi thoáng mát dưới 25°C, giữ nguyên trong vỉ nhôm và tuyệt đối không bỏ vào tủ đông.",
  },
  {
    id: "news-2",
    tag: "Dinh dưỡng",
    title: "5 lưu ý quan trọng khi dùng thuốc hạ sốt tại nhà",
    source: "Bộ Y tế",
    timeAgo: "Hôm nay",
    image: "/assets/news-2.png",
    summary:
      "Giãn cách mỗi liều Paracetamol ít nhất 4–6 giờ, uống đủ nước ấm, không phối hợp 2 sản phẩm hạ sốt cùng chứa Paracetamol và đến cơ sở y tế nếu sốt cao trên 39°C kéo dài quá 48 giờ.",
  },
]

export const INVENTORY_ITEMS: InventoryItem[] = [
  {
    id: "inv-1",
    code: "MED-001",
    name: "Alpha Choay 4.2mg",
    activeIngredient: "Chymotrypsin 4.2mg",
    category: "Kháng viêm phù nề",
    packaging: "Hộp 2 vỉ x 10 viên",
    stockCount: 0,
    maxStock: 50,
    unit: "hộp",
    price: 60000,
    status: computeInventoryStatus(0, "hộp"),
  },
  {
    id: "inv-2",
    code: "MED-002",
    name: "Omeprazol 20mg",
    activeIngredient: "Omeprazol 20mg",
    category: "Dạ dày",
    packaging: "Vỉ 10 viên",
    stockCount: 5,
    maxStock: 200,
    unit: "viên",
    price: 75000,
    status: computeInventoryStatus(5, "viên"),
  },
  {
    id: "inv-3",
    code: "MED-003",
    name: "Augmentin 1g",
    activeIngredient: "Amoxicillin + Acid Clavulanic",
    category: "Kháng sinh",
    packaging: "Hộp 14 viên GSK",
    stockCount: 42,
    maxStock: 100,
    unit: "hộp",
    price: 210000,
    status: computeInventoryStatus(42, "hộp"),
  },
  {
    id: "inv-4",
    code: "MED-004",
    name: "Paracetamol 500mg (Hapacol)",
    activeIngredient: "Paracetamol 500mg",
    category: "Giảm đau, hạ sốt",
    packaging: "Vỉ 10 viên DHG",
    stockCount: 85,
    maxStock: 120,
    unit: "vỉ",
    price: 45000,
    status: computeInventoryStatus(85, "vỉ"),
  },
  {
    id: "inv-5",
    code: "MED-005",
    name: "Serratiopeptidase 10mg",
    activeIngredient: "Serratiopeptidase 10mg",
    category: "Kháng viêm phù nề",
    packaging: "Hộp 2 vỉ x 10 viên",
    stockCount: 30,
    maxStock: 100,
    unit: "hộp",
    price: 55000,
    status: computeInventoryStatus(30, "hộp"),
  },
  {
    id: "inv-6",
    code: "MED-006",
    name: "Paracetamol 500mg Imexpharm",
    activeIngredient: "Paracetamol 500mg",
    category: "Giảm đau, hạ sốt",
    packaging: "Hộp 10 vỉ x 10 viên",
    stockCount: 48,
    maxStock: 100,
    unit: "hộp",
    price: 30000,
    status: computeInventoryStatus(48, "hộp"),
  },
  {
    id: "inv-7",
    code: "MED-007",
    name: "Panadol Extra 500mg",
    activeIngredient: "Paracetamol 500mg + Cafein 65mg",
    category: "Giảm đau, hạ sốt",
    packaging: "Hộp 15 vỉ x 12 viên",
    stockCount: 64,
    maxStock: 100,
    unit: "hộp",
    price: 65000,
    status: computeInventoryStatus(64, "hộp"),
  },
  {
    id: "inv-8",
    code: "MED-008",
    name: "Efferalgan 500mg",
    activeIngredient: "Paracetamol 500mg",
    category: "Giảm đau, hạ sốt",
    packaging: "Tuýp 16 viên sủi",
    stockCount: 36,
    maxStock: 80,
    unit: "hộp",
    price: 52000,
    status: computeInventoryStatus(36, "hộp"),
  },
  {
    id: "inv-9",
    code: "MED-009",
    name: "Hapacol 250mg trẻ em",
    activeIngredient: "Paracetamol 250mg",
    category: "Hạ sốt trẻ em",
    packaging: "Hộp 24 gói",
    stockCount: 54,
    maxStock: 100,
    unit: "hộp",
    price: 80000,
    status: computeInventoryStatus(54, "hộp"),
  },
  {
    id: "inv-10",
    code: "MED-010",
    name: "Tylenol Extra 500mg",
    activeIngredient: "Paracetamol 500mg",
    category: "Giảm đau, hạ sốt",
    packaging: "Vỉ 10 viên",
    stockCount: 44,
    maxStock: 100,
    unit: "vỉ",
    price: 49000,
    status: computeInventoryStatus(44, "vỉ"),
  },
  {
    id: "inv-11",
    code: "MED-011",
    name: "Amoxicillin 500mg Domesco",
    activeIngredient: "Amoxicillin 500mg",
    category: "Kháng sinh",
    packaging: "Hộp 10 vỉ x 10 viên",
    stockCount: 38,
    maxStock: 100,
    unit: "hộp",
    price: 95000,
    status: computeInventoryStatus(38, "hộp"),
  },
  {
    id: "inv-12",
    code: "MED-012",
    name: "Viên sủi Vitamin C 1000mg",
    activeIngredient: "Acid Ascorbic 1000mg",
    category: "Vitamin & Khoáng chất",
    packaging: "Tuýp 10 viên",
    stockCount: 72,
    maxStock: 120,
    unit: "hộp",
    price: 145000,
    status: computeInventoryStatus(72, "hộp"),
  },
  {
    id: "inv-13",
    code: "MED-013",
    name: "Paracetamol 650mg Boston",
    activeIngredient: "Paracetamol 650mg",
    category: "Giảm đau, hạ sốt",
    packaging: "Hộp 10 vỉ x 10 viên",
    stockCount: 150,
    maxStock: 250,
    unit: "viên",
    price: 38000,
    status: computeInventoryStatus(150, "viên"),
  },
  {
    id: "inv-14",
    code: "MED-014",
    name: "Smecta 3g",
    activeIngredient: "Diosmectite 3g",
    category: "Tiêu hóa",
    packaging: "Hộp 30 gói",
    stockCount: 24,
    maxStock: 80,
    unit: "hộp",
    price: 120000,
    status: computeInventoryStatus(24, "hộp"),
  },
  {
    id: "inv-15",
    code: "MED-015",
    name: "Enterogermina 2 tỷ",
    activeIngredient: "Bacillus clausii",
    category: "Tiêu hóa",
    packaging: "Hộp 20 ống uống",
    stockCount: 28,
    maxStock: 80,
    unit: "hộp",
    price: 175000,
    status: computeInventoryStatus(28, "hộp"),
  },
  {
    id: "inv-16",
    code: "MED-016",
    name: "Cetirizin 10mg",
    activeIngredient: "Cetirizin hydroclorid 10mg",
    category: "Chống dị ứng",
    packaging: "Vỉ 10 viên",
    stockCount: 34,
    maxStock: 100,
    unit: "vỉ",
    price: 25000,
    status: computeInventoryStatus(34, "vỉ"),
  },
  {
    id: "inv-17",
    code: "MED-017",
    name: "Xịt mũi Sterimar 50ml",
    activeIngredient: "Nước biển sâu tinh khiết",
    category: "Tai Mũi Họng",
    packaging: "Chai xịt 50ml",
    stockCount: 26,
    maxStock: 60,
    unit: "hộp",
    price: 135000,
    status: computeInventoryStatus(26, "hộp"),
  },
  {
    id: "inv-18",
    code: "MED-018",
    name: "Berberin 100mg",
    activeIngredient: "Berberin clorid 100mg",
    category: "Tiêu hóa",
    packaging: "Lọ 100 viên",
    stockCount: 115,
    maxStock: 200,
    unit: "viên",
    price: 35000,
    status: computeInventoryStatus(115, "viên"),
  },
  {
    id: "inv-19",
    code: "MED-019",
    name: "Oresol 245 bù điện giải",
    activeIngredient: "Glucose + Natri clorid",
    category: "Tiêu hóa",
    packaging: "Hộp 20 gói",
    stockCount: 58,
    maxStock: 100,
    unit: "hộp",
    price: 42000,
    status: computeInventoryStatus(58, "hộp"),
  },
  {
    id: "inv-20",
    code: "MED-020",
    name: "Zinnat 500mg",
    activeIngredient: "Cefuroxim 500mg",
    category: "Kháng sinh",
    packaging: "Hộp 10 viên",
    stockCount: 32,
    maxStock: 80,
    unit: "hộp",
    price: 220000,
    status: computeInventoryStatus(32, "hộp"),
  },
  {
    id: "inv-21",
    code: "MED-021",
    name: "Loratadin 10mg",
    activeIngredient: "Loratadin 10mg",
    category: "Chống dị ứng",
    packaging: "Vỉ 10 viên",
    stockCount: 62,
    maxStock: 120,
    unit: "vỉ",
    price: 22000,
    status: computeInventoryStatus(62, "vỉ"),
  },
  {
    id: "inv-22",
    code: "MED-022",
    name: "Nước muối sinh lý Natri Clorid 0.9%",
    activeIngredient: "Natri Clorid 0.9%",
    category: "Sát khuẩn",
    packaging: "Chai 500ml",
    stockCount: 90,
    maxStock: 150,
    unit: "hộp",
    price: 12000,
    status: computeInventoryStatus(90, "hộp"),
  },
  {
    id: "inv-23",
    code: "MED-023",
    name: "Kẽm Gluconate 70mg",
    activeIngredient: "Zinc Gluconate 70mg",
    category: "Vitamin & Khoáng chất",
    packaging: "Hộp 100 viên",
    stockCount: 140,
    maxStock: 250,
    unit: "viên",
    price: 68000,
    status: computeInventoryStatus(140, "viên"),
  },
]

export const INITIAL_RETURNS: ReturnRequest[] = [
  {
    id: "ret-1",
    returnCode: "#RT-004",
    orderCode: "#VN-2026-079",
    customerName: "Nguyễn Hoàng Nam",
    reason: "Giao nhầm hàm lượng (đặt 500mg, nhận 1000mg)",
    itemSummary: "14 viên Augmentin 1g",
    restockLabel: "+14 viên hoàn về kho nội bộ",
    restockQty: 14,
    inventoryItemId: "inv-3",
    evidenceImage: "/assets/prescription-sample.png",
    requestedAt: "Hôm nay, 09:40",
    amount: 210000,
    status: "PENDING",
  },
  {
    id: "ret-2",
    returnCode: "#RT-003",
    orderCode: "#VN-2026-075",
    customerName: "Phạm Thị Thu",
    reason: "Khách đổi ý không dùng thêm Vitamin C",
    itemSummary: "1 hộp Vitamin C 1000mg",
    restockLabel: "+1 hộp hoàn về kho nội bộ",
    restockQty: 1,
    requestedAt: "Hôm qua, 16:15",
    amount: 145000,
    status: "PENDING",
  },
  {
    id: "ret-3",
    returnCode: "#RT-002",
    orderCode: "#VN-2026-068",
    customerName: "Lê Minh Quân",
    reason: "Hộp thuốc bị móp góc khi vận chuyển",
    itemSummary: "2 vỉ Paracetamol 500mg",
    restockLabel: "+2 vỉ hoàn về kho nội bộ",
    restockQty: 2,
    inventoryItemId: "inv-4",
    requestedAt: "26/12, 14:20",
    amount: 90000,
    status: "APPROVED",
  },
]

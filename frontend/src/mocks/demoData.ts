import type {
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
      id: "order-084",
      code: "#VN-2026-084",
      customerName: "Nguyễn Văn Minh",
      customerPhone: "0912 345 678",
      customerAddress: "45 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM",
      distanceKm: 1.2,
      createdAt: "Hôm nay, 10:20",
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
      summaryLabel: "3 thuốc • Alpha Choay hết hàng",
      status: "OUT_OF_STOCK_BLOCKED",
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
      summaryLabel: "3 thuốc • Đơn Nhi khoa",
      status: "PENDING_APPROVAL",
      shippingFee: FIXED_SHIPPING_FEE,
      shipperName: "Phạm Hùng",
      shipperPhone: "0988 112 233",
      etaMinutes: "15–20 phút",
      sourceFileName: "Don_Nhi_Khoa_088.jpg",
      items: [
        {
          id: "item-088-1",
          name: "Hapacol 250",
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
      summaryLabel: "Omeprazol 20mg còn 5/20 viên",
      status: "OUT_OF_STOCK_BLOCKED",
      shippingFee: FIXED_SHIPPING_FEE,
      sourceFileName: "Don_Da_Day_090.jpg",
      items: [
        {
          id: "item-090-1",
          name: "Omeprazol 20mg",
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
    name: "Alpha Choay 4.2mg",
    category: "Kháng viêm phù nề",
    packaging: "Hộp 2 vỉ x 10 viên",
    stockCount: 0,
    unit: "hộp",
    price: 60000,
    status: "OUT_OF_STOCK",
  },
  {
    id: "inv-2",
    name: "Omeprazol 20mg",
    category: "Dạ dày",
    packaging: "Vỉ 10 viên",
    stockCount: 5,
    unit: "vỉ",
    price: 75000,
    status: "LOW_STOCK",
  },
  {
    id: "inv-3",
    name: "Augmentin 1g",
    category: "Kháng sinh",
    packaging: "Hộp 14 viên GSK",
    stockCount: 42,
    unit: "hộp",
    price: 210000,
    status: "IN_STOCK",
  },
  {
    id: "inv-4",
    name: "Paracetamol 500mg (Hapacol)",
    category: "Giảm đau, hạ sốt",
    packaging: "Vỉ 10 viên DHG",
    stockCount: 85,
    unit: "vỉ",
    price: 45000,
    status: "IN_STOCK",
  },
  {
    id: "inv-5",
    name: "Serratiopeptidase 10mg",
    category: "Kháng viêm phù nề",
    packaging: "Hộp 2 vỉ x 10 viên",
    stockCount: 30,
    unit: "hộp",
    price: 55000,
    status: "IN_STOCK",
  },
]

export const INITIAL_RETURNS: ReturnRequest[] = [
  {
    id: "ret-1",
    orderCode: "#VN-2026-079",
    customerName: "Nguyễn Hoàng Nam",
    reason: "Hộp thuốc bị móp góc khi giao hàng",
    itemSummary: "1 hộp Vitamin C 1000mg",
    requestedAt: "Hôm nay, 09:40",
    amount: 145000,
    status: "PENDING",
  },
]

---
name: vnmed24-ui-polish
description: Chuẩn hóa và nâng cấp bố cục UX/UI phong cách MyVinmec dịu nhẹ cho các màn hình còn lại của VNMED24 (Khách hàng: Đơn hàng, Chat Dược sĩ; Dược sĩ: Hàng đợi, Tư vấn, Đơn thuốc, Hoàn trả).
---

# VNMED24 — UI/UX Polish Skill (MyVinmec Soft-Medical Style)

## 1. Triết lý màu sắc & Cảm giác thị giác (Soft & Trustworthy)
Áp dụng bảng màu nhẹ nhàng, thoáng mắt, đồng bộ với Trang chủ & Hồ sơ đã nâng cấp theo phong cách MyVinmec:
- **Primary Teal (Chủ đạo dịu mắt):** `#00A896` | Pastel nền: `#F0FDFA` | Hover: `#00897B`.
- **Medical Blue (Nhấn tin cậy, tiêu đề & giá tiền):** `#00529B` | Pastel nền: `#EFF6FF`.
- **Surface & Card:** Nền trang `#F4F8FB` (ice blue nhẹ), thẻ trắng `#FFFFFF`, bo góc `rounded-[18px]`–`rounded-[20px]`, viền mảnh `1px solid #E2E8F0`, đổ bóng êm `0 4px 16px rgba(0, 168, 150, 0.06)`.
- **Trạng thái Pastel (KHÔNG dùng nền đậm chói):**
  - `Còn hàng / Đã giao / Đã duyệt`: nền `#ECFDF5`, chữ `#059669`.
  - `Sắp hết / Chờ xác nhận / Đang xử lý`: nền `#FFFBEB`, chữ `#D97706`.
  - `Hết hàng / Từ chối / Đã hủy`: nền `#FEF2F2`, chữ `#DC2626`.
  - `Đang giao`: nền `#EFF6FF`, chữ `#00529B`.
  - `Đã đổi thuốc / Đang tư vấn`: nền `#F0FDFA`, chữ `#00A896`.
- **Font:** `Be Vietnam Pro` (body & tiêu đề), `tabular-nums` (giá tiền VNĐ & mã đơn).
- **Quy tắc Shell cố định:** Giữ `TopHeader` cố định trên cùng (`pt-16`), `BottomNav` cố định sát đáy (`pb-24`) ở các màn danh sách chính; **ẩn `BottomNav`** ở màn Chat toàn màn hình. **Loại bỏ hoàn toàn** nhãn `Đại lý đối tác` và `Trần giá +30%` (VNMED24 v1.3 chỉ dùng 01 kho nội bộ duy nhất).

---

## 2. Phía Người dùng (Customer / Buyer)

### A. Màn Đơn hàng (`OrdersScreen` — Danh sách & Chi tiết)
- **Bộ lọc trạng thái (Segmented Pill Bar):** Hàng ngang gọn gồm `Tất cả` | `Chờ duyệt` | `Đang giao` | `Đã giao` (nền active `#00A896` chữ trắng, inactive `#FFFFFF` viền `#E2E8F0`).
- **Thẻ đơn hàng (Tối ưu dễ quét trong 2 giây):**
  - Dòng 1: Mã đơn (`#VN-2026-089`, font mono mờ) bên trái + **StatusBadge pastel** bên phải.
  - Dòng 2: Ảnh thumbnail thu nhỏ icon thuốc/đơn (`40x40px`, nền `#F0FDFA`, bo `12px`) + Tên thuốc tóm tắt (`truncate`) + Số lượng (`2 loại thuốc`).
  - Dòng 3 (Footer thẻ): Thời gian cập nhật gần nhất bên trái + **Tổng tiền in đậm `#00529B` (`tabular-nums`)** bên phải.
  - Đường nhấn cạnh trái mảnh (`border-l-[3px]`) đổi màu theo trạng thái (Xanh ngọc cho `Đang giao`, Xanh lá cho `Đã giao`, Đỏ nhạt cho `Hết hàng cần tư vấn`).
- **Trạng thái rỗng (Empty State):** Nếu không có đơn trong bộ lọc, hiển thị icon y tế nét mảnh màu `#00A896` + thông báo ngắn + nút `Chụp đơn thuốc ngay`.
- **Chi tiết đơn hàng (khi bấm vào thẻ):**
  - Horizontal Stepper mềm mại: `Đã đặt` → `Chờ duyệt` → `Đang chuẩn bị` → `Đang giao` → `Đã giao`.
  - Hiển thị rõ dòng thuốc nếu có **`Đã đổi thuốc`** (kèm tên thuốc cũ bị hết & ghi chú Dược sĩ).
  - Nút **`Hủy đơn`** (Destructive Outline: nền trắng, viền `1.5px solid #EF4444`, chữ `#EF4444`, không icon) tự động chuyển sang dạng disabled khi đơn đang ở `Đang giao`.

### B. Màn Chat với Dược sĩ (`PharmacistChatScreen` — 9A & 9B)
- **Bố cục Full-Screen Chat:** Ẩn `BottomNav`. Thanh tiêu đề phụ ngay dưới `TopHeader` gồm: Nút Back (`<`), Avatar tròn Dược sĩ kèm chấm xanh trực tuyến, tên `Dược sĩ Lan Anh`, mã đơn `#VN-2026-092`, nút outline nhỏ **`Xem đơn gốc`**.
- **Luồng 9A (Đang tư vấn đơn hết hàng):**
  - Tin nhắn đầu tiên là **Thẻ tóm tắt đơn hết hàng** (nền trắng, viền `#FECACA`, badge đỏ `Hết 1 thuốc`, hiện rõ thuốc còn hàng + thuốc hết hàng gạch ngang + tổng ước lượng gồm `20.000đ` ship).
  - Bong bóng chat **Dược sĩ (bên trái)**: nền trắng `#FFFFFF`, viền `#E2E8F0`, bo `rounded-2xl rounded-tl-sm`, bóng nhẹ.
  - Bong bóng chat **Khách hàng (bên phải)**: nền xanh ngọc dịu **`#00A896`**, chữ trắng, bo `rounded-2xl rounded-tr-sm`.
- **Luồng 9B (Đã có đơn mới `REVISED`):**
  - **Ghim cố định thẻ đơn thuốc mới** ngay phía dưới tiêu đề phụ (`sticky`, chiếm ~25–30% chiều cao, nền `#F0FDFA`, viền `1.5px solid #00A896`, `shadow-sm`) để khách vừa cuộn chat hỏi thêm vừa thấy rõ nút **`Xác nhận & Chốt đơn mới`** (nền `#00A896` chữ trắng) và **`Hủy đơn`** (viền đỏ).
  - Bổ sung nút thu gọn/mở rộng (`ChevronUp/Down`) trên thẻ ghim để khi khách muốn đọc lịch sử chat dài thì không bị chiếm màn hình.
- **Thanh nhập liệu (Pinned Bottom):** Nền trắng, `border-t border-slate-100`, gồm icon Camera custom bên trái, ô nhập bo tròn nền `#F4F8FB`, và nút Gửi tròn màu `#00A896`.

---

## 3. Phía Dược sĩ (Pharmacist OMS Portal)

### C. Màn Hàng đợi (`QueueScreen`)
- **KPI Summary 2x2 gọn mắt (Nền pastel nhẹ, KHÔNG dùng 4 màu chói):**
  - `Chờ duyệt` (nền `#EFF6FF`, số `#00529B`)
  - `Cần tư vấn hết hàng` (nền `#FEF2F2`, số `#DC2626`)
  - `Đang chuẩn bị` (nền `#FFFBEB`, số `#D97706`)
  - `Cảnh báo tồn kho` (nền `#F0FDFA`, số `#00A896`)
- **Thanh lọc nhanh:** Pill tabs (`Tất cả` | `Chờ duyệt` | `Hết hàng` | `Đang giao`) + ô tìm kiếm gọn (`Tìm mã đơn, tên khách...`).
- **Thẻ đơn trong hàng đợi:**
  - Phân cấp rõ: Mã đơn & Thời gian chờ (`2 phút trước`) ở hàng trên; Tên khách + nhãn tình trạng (`Đủ hàng` / `Hết 1 thuốc`) ở hàng giữa; Tổng tiền + nút CTA **`Kiểm tra & Duyệt`** (nền `#00529B`) hoặc **`Tiếp nhận`** (nền `#00A896`) ở hàng dưới.

### D. Màn Tư vấn (`ConsultationQueueScreen` — Handoff & Chat Lễ tân)
- **Tách 2 tab rõ ràng:** `Cần tư vấn (3)` (có chấm đếm đỏ nhẹ) | `Cảnh báo kho (2)`.
- **Tab `Cần tư vấn`:** Danh sách hội thoại khách chuyển từ đơn hết hàng (`OUT_OF_STOCK_HANDOFF`). Mỗi thẻ hiện: tên khách, mã đơn, pill đỏ mềm `Hết: Alpha Choay 4.2mg`, dòng tin nhắn cuối mờ và nút **`Tiếp nhận & Chat ngay`**.
- **Tab `Cảnh báo kho`:** Thẻ tồn kho tối giản gồm tên thuốc, thanh tiến trình tồn kho nhỏ (ví dụ `5 / 100 viên` màu vàng cam), mức cảnh báo (`Sắp hết` / `Hết hàng`) và nút **`Nhập thêm kho`** mở bottom sheet cộng tồn kho nhanh.
- **Khi mở hội thoại (Chat xử lý):** Dùng chung style bong bóng chat dịu mắt như màn 9A, có nút **`Điều chỉnh đơn`** màu `#00A896` cố định ở góc phải tiêu đề phụ và dải cảnh báo mảnh màu đỏ nhạt (`#FEF2F2`) ghi tên thuốc hết hàng.

### E. Màn Đơn thuốc (`PrescriptionReviewScreen` — Duyệt & Điều chỉnh)
- **Segmented Toggle ở đầu màn:** **`[Đơn thuốc AI]`** | **`[Xem ảnh/PDF gốc]`** (nền capsule `#E2E8F0/60`, tab active nền trắng bóng nhẹ `#00529B`).
- **Thẻ thuốc chỉnh sửa được:**
  - Viền trái theo tình trạng kho nội bộ: Xanh lá (`Còn hàng`), Vàng (`Sắp hết`), Đỏ (`Hết hàng`).
  - Thông tin gọn: Tên thuốc, Liều dùng, Số lượng (`+/-` stepper nhỏ), Tồn kho hiện tại (`Kho: 42`), Đơn giá niêm yết.
  - Dòng `Hết hàng` nổi bật nhẹ nền `#FEF2F2/60` kèm nút **`Đổi thuốc tương tự`** (mở Bottom Sheet chọn thuốc còn tồn kho trong kho nội bộ) và nút **Xóa**.
- **Ô ghi chú tư vấn đổi thuốc:** Nền `#F8FAFC`, viền `#E2E8F0`, bo `rounded-xl`.
- **Sticky Footer:** Hiển thị rõ `Phí ship cố định: 20.000đ` + **`Tổng thanh toán mới`** in đậm `#00529B`, và hàng 2 nút song song:
  - Phải (~68%): **`Duyệt bán & Đi đơn`** (hoặc **`Gửi xác nhận đơn mới vào chat`** nền `#00A896`).
  - Trái (~32%): **`Từ chối`** (Destructive Outline đồng bộ: nền trắng, viền `1.5px solid #EF4444`, chữ `#EF4444`, **không icon**).

### F. Màn Hoàn trả (`ReturnsScreen`)
- **Thiết kế nhẹ nhàng, rõ ràng để đối soát nhanh:**
  - Filter tabs: `Chờ xử lý` | `Đã duyệt` | `Từ chối`.
  - **Thẻ yêu cầu hoàn trả:**
    - Header: Mã đơn + Mã hoàn trả (`#RT-004`) + Badge trạng thái pastel (`Chờ xử lý` vàng nhạt).
    - Khối thông tin khách & lý do: Nền phụ `#F4F8FB`, bo `rounded-xl`, ghi rõ lý do khách trả (*"Giao nhầm hàm lượng"* / *"Khách đổi ý"*) kèm thumbnail ảnh minh chứng (nếu có).
    - Dòng nhấn tồn kho (soft teal strip `#F0FDFA`): **`+14 viên hoàn về kho nội bộ`**.
    - Hàng 2 nút thao tác (chỉ hiện khi `Chờ xử lý`): **`Từ chối`** (viền đỏ `#EF4444`, chỉ chữ) bên trái (~35%) + **`Duyệt hoàn trả`** (nền `#00A896`, chữ trắng) bên phải (~65%).

---

## 4. Micro-interactions & Kiểm tra sau khi code
- Dùng `whileTap={{ scale: 0.97 }}` cho toàn bộ nút bấm và thẻ đơn.
- Dùng **Spring Bottom Sheet** (nền mờ `backdrop-blur-sm bg-slate-900/25`) khi mở *Đổi thuốc tương tự*, *Nhập thêm kho*, và *Xác nhận hủy/từ chối*.
- Kiểm tra không tràn chữ, không bị che bởi `TopHeader`/`BottomNav` trên cả **iPhone SE (`375×667`)** và **iPhone 16 Pro Max (`440×956`)**.
- Chạy `npm run build` trong `frontend/` đảm bảo **PASS** không lỗi TypeScript.

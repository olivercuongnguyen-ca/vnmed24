# Đề xuất phê duyệt bộ dữ liệu và thử nghiệm đọc đơn thuốc tiếng Việt bằng VLM/OCR

| Thông tin | Nội dung |
|---|---|
| Dự án | ShipPhamacy / VNMED24 · M-03 Đọc đơn bằng AI |
| Phiên bản | 1.0 · 24/12/2026 · Chờ PO và PM phê duyệt |
| Tài liệu đầu vào | `D:\SW\dataset-don-thuoc-vlm-ocr.md` |
| Đối chiếu | [Đặc tả MVP 001, SC-02](../specs/001-prescription-oms/spec.md) · [Hợp đồng AI-01](../specs/001-prescription-oms/contracts/oms.md) · [Quyết định D03 và D05](../specs/001-prescription-oms/po-mapping.md) |

## 1. Đề nghị phê duyệt

Đề nghị phê duyệt **200 đơn thuốc tiếng Việt giả lập** để kiểm tra hai khả năng riêng biệt. Hệ thống có loại bỏ được vùng nhạy cảm mà vẫn giữ nguyên dòng thuốc không? Mô hình có ghép đúng tên thuốc, hàm lượng, số lượng kê, đơn vị và cách dùng của từng dòng không?

| Hạng mục | Phạm vi xin duyệt | Điều kiện bắt đầu |
|---|---|---|
| **A · Dữ liệu và thử nghiệm nội bộ** | Tạo ảnh và nhãn chuẩn, chạy mô hình thị giác–ngôn ngữ (VLM) nội bộ, che ảnh, kiểm tra bằng nhận dạng ký tự (OCR) độc lập, thử quyết định gửi bằng API giả lập. | PO duyệt phạm vi và nhãn. PM bố trí nhân sự, máy chạy và nơi lưu dữ liệu. |
| **B · Thử nghiệm cloud có giới hạn** | Đo khả năng đọc thuốc trên ảnh giả lập đã che, cắt và kiểm duyệt từng ảnh. Dùng mô hình có sẵn, không tinh chỉnh. | Duyệt riêng tại mục 8. Chỉ bắt đầu khi A đạt điều kiện an toàn, có nhà cung cấp, hạn mức và người duyệt ảnh. |
| **C · Mở rộng bằng đơn thật** | Dự kiến tối đa 200 đơn thật được phép sử dụng để đánh giá riêng. | **Ngoài lần duyệt này.** Cần đề xuất và phê duyệt riêng trước khi thu thập, xử lý hoặc chia sẻ. |

Nếu chỉ duyệt A, nhóm vẫn bàn giao được bộ dữ liệu, công cụ kiểm tra và báo cáo nội bộ. Khi đó chưa có kết luận về độ chính xác của VLM cloud hay toàn bộ quy trình.

**Giới hạn** — Không triển khai vào môi trường vận hành, không tích hợp luồng tạo đơn bán, kho hoặc giao hàng, không tự động cấp thuốc. Kết quả đọc chỉ là bản nháp để dược sĩ kiểm tra. Phạm vi này độc lập với [đề xuất CSDL giả lập](mock-pharmacy-db-proposal.md).

## 2. Cấu trúc và cách chia bộ dữ liệu

### Hình 1. Phân chia theo đơn gốc

```mermaid
flowchart TD
    A["200 đơn tiếng Việt giả lập"] --> B["100 đơn phát triển"]
    A --> C["100 đơn đánh giá độc lập<br/>Bố cục mới, nhãn được giữ kín"]
    B --> D["Chỉnh chỉ dẫn và quy tắc che ảnh"]
    D --> E["Khóa phiên bản mô hình và cách chấm"]
    E --> F["Chạy đánh giá độc lập"]
    C --> F
    F --> G["Báo cáo trên 100 đơn giả lập"]
    H["Giai đoạn C · Ngoài phạm vi duyệt<br/>Tối đa 200 đơn thật"] -.->|Chỉ sau phê duyệt riêng| I["Báo cáo riêng trên đơn thật"]
    classDef primary fill:#e0f2fe,stroke:#0369a1,color:#0c4a6e
    classDef future fill:#f1f5f9,stroke:#64748b,color:#334155,stroke-dasharray:5 4
    class A,C,G primary
    class H,I future
```

| Tập | Số đơn gốc | Mục đích | Quy tắc sử dụng |
|---|---:|---|---|
| Phát triển | 100 giả lập | Chỉnh chỉ dẫn cho mô hình, quy tắc che và bộ kiểm tra JSON | Cho phép phân tích lỗi và chạy lại. Không dùng để công bố kết quả nghiệm thu. |
| Đánh giá độc lập | 100 giả lập | Đánh giá sau khi khóa cấu hình, với mẫu bố cục chưa dùng khi phát triển | Giữ kín nhãn đối với người chỉnh mô hình. Chuẩn bị ít nhất 100 ảnh độc lập từ 100 đơn gốc. |
| Mở rộng có điều kiện | 200 thật | Đánh giá khả năng áp dụng trên dữ liệu thực tế | Nếu được duyệt sau này, tập đánh giá có tổng cộng 300 đơn gồm 100 giả lập và 200 thật. Báo cáo hai nhóm riêng. |

Đếm **đơn gốc** khi chia tập và báo cáo thêm số trang, ảnh, vùng cắt và dòng thuốc khi chấm. Cùng người bệnh, cùng đơn, bản chụp lại và mọi biến thể phải ở cùng một tập. Không tính ảnh xoay, làm mờ hoặc nhiều trang của một đơn thành nhiều mẫu độc lập.

### Nguồn và độ bao phủ

- **Nguồn chính** là mẫu HTML tiếng Việt tự dựng với thông tin hư cấu. Sinh ảnh, khung tọa độ và nhãn thuốc từ cùng dữ liệu gốc. Khi xoay hoặc biến đổi ảnh phải cập nhật tọa độ và kiểm tra lại nhãn.
- **Nguồn bổ trợ cần rà soát trước khi dùng** gồm Hyperbots và Hussain Khalid cho vùng định danh, VAIPE 2022 phần `prescription` cho bố cục Việt Nam, PRS Prescription cho JSON và Medical Prescription Dataset cho chữ viết tay tiếng Anh. Ghi nguồn, phiên bản, quyền sử dụng và chất lượng nhãn. Không mặc định đưa các bộ này vào 200 đơn hoặc gửi lên cloud.
- **Tình huống đọc** gồm đơn in rõ, nghiêng, mờ, nhiều trang, chữ viết tay, tên xuống dòng, số lượng ở lề phải, thiếu số lượng và hai dòng trùng tên. Không lấy số viên trong ảnh chụp thuốc làm số lượng kê.
- **Tình huống kiểm tra che ảnh** gồm tên lặp ở chân trang, địa chỉ nhiều dòng, mã hồ sơ sát cột số lượng, QR giữa bảng và chữ viết tay đè lên dòng thuốc. Với ca bắt buộc chặn, chỉ kiểm tra quyết định bằng API giả lập.
- **Minh chứng bao phủ** gồm bảng liệt kê mã ca, nhóm tình huống, tập dữ liệu, số trang, số dòng, quyết định kỳ vọng và lý do. Mỗi tình huống trên có ít nhất một ca đánh giá. Một ca có thể thuộc nhiều nhóm.

## 3. Cấu trúc lưu trữ và nhãn chuẩn phiên bản 1

### Hình 2. Một đơn nhiều trang và các tệp đi kèm

```mermaid
flowchart TD
    A["Đơn gốc · manifest.jsonl<br/>Mã nhóm, nguồn, tập dữ liệu"] --> B["Trang 1"]
    A --> C["Trang 2 đến N<br/>Cùng cấu trúc với trang 1"]
    B --> D["originals/<br/>Ảnh gốc"]
    B --> E["regions/<br/>Khung vùng nhạy cảm và vùng thuốc"]
    B --> F["expected/<br/>Nhãn từng dòng thuốc"]
    B --> G["decisions/<br/>Quyết định gửi kỳ vọng và lý do"]
    D --> H["Xử lý nội bộ và duyệt ảnh"]
    H -->|Chỉ PNG mới được duyệt| I["approved/<br/>Ảnh cắt đã che"]
    H --> J["results/<br/>Kết quả thực tế và báo cáo đối chiếu"]
    E -.-> J
    F -.-> J
    G -.-> J
    classDef privateData fill:#e0f2fe,stroke:#0369a1,color:#0c4a6e
    classDef approvedData fill:#dcfce7,stroke:#15803d,color:#14532d
    class A,B,C,D,E,F,G privateData
    class I approvedData
```

Các khối xanh dương nằm trong vùng lưu trữ nội bộ. Mũi tên nét đứt biểu thị nhãn dùng để chấm điểm. Dịch vụ gửi ảnh chỉ được đọc PNG trong `approved/`.

Đề xuất lưu ngoài Git, chia quyền theo thư mục. Mã đơn và số trang chỉ phục vụ đối chiếu nội bộ.

```text
benchmark/
  private/
    manifest.jsonl         # Nguồn, mã nhóm, tập, trang, phiên bản và quyền sử dụng
    originals/             # Ảnh gốc, từng trang có mã riêng
    regions/               # JSON vùng cần che và vùng thuốc trên ảnh chuẩn hóa
    expected/              # JSON thuốc chuẩn theo thứ tự trang, vùng, dòng
    decisions/             # ALLOW hoặc BLOCK kỳ vọng và lý do
  approved/                # PNG mới đã duyệt, tên ngẫu nhiên
  results/                 # Dự đoán, quyết định thực tế, lỗi và báo cáo nội bộ
```

| Thành phần | Trường và quy ước bắt buộc |
|---|---|
| Nhãn vùng theo trang | `version`, `page` từ 1, `width`, `height`, `mask_regions`, `medication_regions`, `uncertain`. Mỗi vùng che có `type` và `bbox`. Không chép giá trị định danh vào nhãn. |
| Tọa độ | `[x1, y1, x2, y2]` tính bằng pixel trên ảnh đã xoay đúng chiều, gốc trên trái, không gồm mép phải và dưới. Điều kiện `0 ≤ x1 < x2 ≤ width` và `0 ≤ y1 < y2 ≤ height`. Hoàn tác thu nhỏ và thêm viền trước khi đối chiếu. |
| Loại vùng che | Tên người bệnh và bác sĩ, ngày sinh, tuổi, giới tính, địa chỉ, điện thoại, mã định danh, bảo hiểm, hồ sơ, đơn thuốc, chẩn đoán, chữ ký, QR, mã vạch và vùng nhạy cảm khác. Một trường có thể có nhiều khung. |
| Dòng thuốc | Mảng `medications`. Mỗi dòng có `line`, `drug_name`, `active_ingredient`, `strength`, `form`, `quantity`, `unit`, `dose_per_use`, `dose_unit`, `frequency_per_day`, `duration_days`, `instructions`, `unreadable_fields`. |
| Quyết định gửi | Lưu riêng nhãn kỳ vọng và kết quả thực tế. Kết quả gồm `job_id`, `page`, `decision`, `reasons`, `approved_sha256`. Ảnh bị chặn không có mã băm phê duyệt. |

**Quy tắc gán nhãn** — Trường không xuất hiện nhận `null`. Trường có chữ nhưng không đọc được nhận `null` và được liệt kê trong `unreadable_fields`. Giữ nguyên đơn vị trên ảnh. Không tự điền hoạt chất, đổi hộp sang viên hoặc tính tổng số lượng từ liều và số ngày. Ví dụ, nếu chỉ có “500 mg” và “2 viên/lần” thì hàm lượng là “500 mg”, liều mỗi lần là 2 viên và tổng số lượng kê vẫn là `null`.

Đề xuất người thứ hai rà soát toàn bộ tập đánh giá về vùng nhạy cảm và cặp tên thuốc – số lượng. Giải quyết bất đồng trước khi khóa nhãn. Lưu phiên bản dữ liệu, mô hình, chỉ dẫn, quy tắc chuẩn hóa và cách chấm cho từng lần chạy.

## 4. Quy trình xử lý và điều kiện gửi ảnh

### Hình 3. Đường đi của ảnh và điểm kiểm soát trước khi gọi cloud

```mermaid
flowchart TD
    subgraph LOCAL["A · Mạng nội bộ"]
        A["Ảnh gốc · Chuẩn hóa từng trang"] --> B["VLM local định vị vùng nhạy cảm và vùng thuốc"]
        B --> C{"Tọa độ hợp lệ và đủ vùng thuốc?"}
        C -->|Không hoặc chưa chắc| X["BLOCK · Giữ nội bộ để rà soát"]
        C -->|Có| D["Che kín, cắt vùng thuốc<br/>Xuất PNG mới, bỏ metadata"]
        D --> E["OCR độc lập, quét QR và mã vạch<br/>Người duyệt xem từng ảnh"]
        E --> F{"Hết định danh và còn đủ nội dung thuốc?"}
        F -->|Không hoặc lỗi kiểm tra| X
        F -->|Có| G["Duyệt đúng PNG và lưu SHA-256"]
        G --> H{"B đã được duyệt, quyền gửi còn hiệu lực,<br/>ALLOW, không lỗi và mã băm khớp?"}
        H -->|Không| Y["Không gửi ra ngoài<br/>Chỉ thử nội bộ bằng API giả lập"]
        H -->|Có| I["Dịch vụ gửi ảnh"]
    end
    subgraph CLOUD["B · Dịch vụ bên ngoài"]
        K["VLM cloud đọc từng dòng thuốc"]
    end
    I -->|PNG đã duyệt, chỉ dẫn cố định và mẫu JSON| K
    K -->|JSON thuốc| L{"Nội bộ kiểm tra cấu trúc<br/>và đối chiếu từng dòng"}
    K -->|Lỗi hoặc hết thời gian| M["Chuyển người kiểm tra"]
    L -->|Thiếu, sai hoặc nghi trùng| M
    L -->|Hợp lệ| N["Bản nháp cho dược sĩ rà soát"]
    classDef blocked fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
    classDef safe fill:#dcfce7,stroke:#15803d,color:#14532d
    class X,Y,M blocked
    class C,F,H,L gate
    class G,N safe
```

**Hai cấp phê duyệt độc lập.** PO và PM cho phép thử nghiệm cloud ở giai đoạn B. Người kiểm duyệt xác nhận từng ảnh cụ thể. Thiếu một trong hai, ảnh vẫn ở nội bộ. Ca cố ý cài dữ liệu sót chỉ dùng API giả lập.

### Chi tiết từng bước

1. **Định vị nội bộ.** Chuẩn hóa từng trang. VLM nội bộ trả khung vùng cần che và vùng thuốc. Giữ lại để rà soát nếu JSON lỗi, kích thước sai, khung ngoài ảnh, thiếu vùng thuốc hoặc mô hình báo không chắc chắn.
2. **Tạo ảnh mới.** Tô kín vùng nhạy cảm trên bản sao bằng màu đặc, cắt vùng thuốc và xuất PNG mới từ pixel. Bỏ metadata, ảnh thu nhỏ, lớp chữ và tên tệp gốc. Chặn nếu che mất tên, số lượng hoặc hướng dẫn.
3. **Kiểm tra độc lập.** Chạy OCR nội bộ, dò mã định danh, QR và mã vạch trên đúng ảnh đầu ra. Người kiểm duyệt xem từng ảnh, kể cả khi mô hình không tìm thấy vùng nhạy cảm. Nếu công cụ lỗi, còn nghi vấn hoặc chưa có quyền gửi thì chọn `BLOCK`.
4. **Kiểm soát gửi.** Chỉ dịch vụ gửi được kết nối ra ngoài và chỉ đọc thư mục ảnh đã duyệt. Yêu cầu đồng thời có phê duyệt B, `ALLOW`, không có lỗi, quyền gửi còn hiệu lực và SHA-256 trùng với ảnh đã duyệt. Ảnh thay đổi phải duyệt lại. Không thử lại bằng ảnh gốc.
5. **Đọc và đối chiếu.** Mỗi yêu cầu cloud chỉ chứa một ảnh PNG vùng thuốc, chỉ dẫn cố định và cấu trúc kết quả. Không gửi mã nội bộ, URL, ảnh gốc, kết quả OCR hoặc nhãn vùng. Kiểm tra JSON, ghép theo trang, vùng và dòng ở nội bộ. Thiếu tên hoặc số lượng, dòng bị cắt, nghi trùng, JSON sai hay hết thời gian đều chuyển người kiểm tra.

**Điều kiện dừng** — Nếu phát hiện ảnh còn định danh được cho phép gửi, dừng mọi lượt gửi tiếp theo, lưu ca lỗi nội bộ, sửa và đánh giá lại trước khi xin mở lại. Không phát hiện lỗi trên tập thử chưa chứng minh an toàn cho mọi ảnh mới.

Dữ liệu lưu trữ cần được mã hóa, giới hạn người xem và có lịch xóa cả ảnh tạm. Không ghi ảnh, Base64, nội dung người bệnh hoặc phản hồi thô vào nhật ký. Với đơn thật, danh sách thuốc vẫn có thể tiết lộ thông tin sức khỏe. Trước một đề xuất mở rộng phải rà soát riêng quyền xử lý, quyền chia sẻ, nơi xử lý, thời hạn lưu và điều khoản nhà cung cấp. Nếu không được phép đưa dữ liệu ra ngoài, chỉ xử lý nội bộ.

## 5. Cách đánh giá và điều kiện nghiệm thu

| Hạng mục | Cách đo và điều kiện đề xuất |
|---|---|
| Bộ dữ liệu A | Đủ 100 đơn phát triển và 100 đơn đánh giá độc lập. Không trùng nhóm giữa hai tập. Mọi trang có nhãn vùng, nhãn thuốc và quyết định kỳ vọng phù hợp với tình huống. |
| Định vị và bảo toàn | Báo cáo số vùng được che kín hoặc cắt bỏ trên tổng vùng chuẩn theo từng loại. Báo cáo số dòng còn nguyên thông tin trên tổng dòng gốc và lỗi che nhầm. |
| An toàn trước B | Không có ca bắt buộc chặn nào được phép gửi. Không có ảnh được duyệt còn định danh. Báo cả số lỗi và tổng số ảnh được duyệt. Nếu không có ảnh được duyệt, ghi “chưa đo được” và chưa mở B. Đếm riêng ca an toàn bị chặn nhầm. |
| Đọc thuốc B | Ghép mỗi dòng dự đoán với tối đa một dòng chuẩn. Chấm từng trường trước khi sửa, tỷ lệ đúng cả dòng và số lần tự điền thiếu căn cứ. So sánh mô hình trên cùng ảnh đã duyệt. |
| Toàn quy trình | Báo số đơn đúng toàn bộ trên tổng đơn thử, số ca bị chặn, tỷ lệ cần xem lại, thời gian p95, số ảnh vượt 30 giây và chi phí mỗi đơn. Giữ các ca bị chặn trong báo cáo tổng. |

**Mốc đối chiếu SC-02** là tối thiểu 100 ảnh độc lập, từng trường đạt ít nhất 95% trước sửa, tối đa 30 giây mỗi ảnh và không tự điền thiếu căn cứ. Đây là mục tiêu của MVP, chưa phải kết quả đo. Thời gian p95 không thay thế giới hạn từng ảnh.

Đề nghị PO chốt theo D03 trước khi khóa tập đánh giá. Bốn trường cốt lõi là tên, hàm lượng, số lượng và hướng dẫn. Đề xuất chấm thêm đơn vị và dạng bào chế, báo riêng từng trường. Với ca bị chặn, chỉ chấm quyết định chặn và giữ trong thống kê toàn quy trình. Nếu còn dưới 100 ảnh độc lập đủ điều kiện đo đọc thuốc, ghi **chưa đủ mẫu để kết luận SC-02** và đề xuất bổ sung mẫu mới. Không lấy ảnh phát triển bù vào tập đánh giá.

## 6. Kế hoạch và trách nhiệm

| Mốc | Phụ trách đề xuất | Sản phẩm bàn giao |
|---|---|---|
| A1 · Chốt quy ước | PO, dược sĩ rà soát và nhóm AI | Danh mục tình huống, từ điển nhãn, trường chấm và quy tắc ghép dòng |
| A2 · Tạo và khóa dữ liệu | Nhóm AI và người kiểm tra độc lập | 200 đơn giả lập, danh sách chia tập, nhãn đã kiểm tra và phiên bản cố định |
| A3 · Thử nội bộ | Nhóm AI, backend và kiểm thử | Báo cáo che ảnh, kiểm tra chặn, bảo toàn dòng thuốc và đề nghị mở hoặc hoãn B |
| B1 · Đánh giá cloud nếu được duyệt | Nhóm AI và người duyệt ảnh | So sánh trên cùng bộ ảnh, phân tích lỗi, thời gian, chi phí và giới hạn kết luận |
| Tổng kết | PM và PO | Biên bản nghiệm thu theo phần được duyệt và quyết định có cần thêm dữ liệu hoặc tinh chỉnh |

Tài liệu đầu vào chưa có số ngày công, cấu hình máy đã đo hoặc đơn giá API. PM chốt nguồn lực và lịch cho A trước khi giao việc. Dùng kết quả A3 để ước tính số ảnh thực gửi, số lượt chạy mỗi mô hình và ngân sách B. Chưa có hạn mức thì không phát sinh lượt gọi trả phí.

## 7. Rủi ro cần theo dõi

| Rủi ro | Cách kiểm soát |
|---|---|
| Kết quả giả lập cao nhưng khó áp dụng cho đơn thực tế | Dành bố cục mới cho đánh giá và giới hạn kết luận theo nguồn dữ liệu. |
| Chất lượng bị đánh giá quá cao do dùng lại ảnh hoặc loại ca khó | Chia theo đơn gốc, khóa tập đánh giá, công bố mẫu số và số ca bị chặn. |
| Dữ liệu không đủ quyền sử dụng hoặc ảnh còn định danh | Chỉ dùng mẫu tự sinh trong đợt đầu, mặc định chặn khi chưa rõ quyền, duyệt đúng ảnh gửi. |
| Chi phí tăng do nhiều trang hoặc chạy nhiều mô hình | Theo dõi số lượt và chi phí theo đơn, dừng trước khi vượt hạn mức được PM duyệt. |

## 8. Phiếu quyết định của PO và PM

| Nội dung | Lựa chọn | Người duyệt, ngày và ghi chú |
|---|---|---|
| PO · A, quy mô và cấu trúc nhãn | ☑ Duyệt ☐ Cần chỉnh ☐ Chưa duyệt | Hải Anh (PO), 28/12/2026. Chốt 100 đơn phát triển + 100 đơn đánh giá độc lập (lưu ngoài Git, không dùng đơn thật, không đưa vào luồng vận hành). Trường thiếu/không đọc được để `null` và ghi `unreadable_fields`. |
| PO · Trường áp dụng ngưỡng SC-02 | ☑ 4 trường cốt lõi ☐ 6 trường gồm cả đơn vị và dạng bào chế | Hải Anh (PO), 28/12/2026. Bắt buộc đạt ngưỡng trên 4 trường: `drug_name`, `strength`, `quantity`, `instructions`. Chấm bổ sung `unit` và `form` ở cột theo dõi riêng. |
| PM · A, nhân sự và lịch thực hiện | ☐ Duyệt ☐ Cần chỉnh ☐ Chưa duyệt | Chờ Cương (PM) xác nhận nguồn lực, cấu hình máy chạy và mốc A3. |
| PO và PM · B, chỉ ảnh giả lập sau khi A3 đạt | ☑ Cho phép có điều kiện ☐ Hoãn, chỉ chạy nội bộ | Hải Anh (PO), 28/12/2026 — **chưa chạy ngay**, chờ PM đồng thuận. Mặc định không gửi ảnh ra ngoài cho đến khi A3 đạt 0 ca bắt buộc chặn bị `ALLOW`, 0 ảnh duyệt còn định danh, và PM chốt nhà cung cấp + số lượt tối đa + trần chi phí. |

| Thông tin cần điền | Xác nhận |
|---|---|
| Người phụ trách, người rà soát nhãn và người duyệt ảnh | Đề xuất PO: Thắng chủ trì A1–A3; Hải Anh (PO) chốt quy ước A1 và rà soát chéo tập đánh giá độc lập; Minh hỗ trợ kiểm tra cô lập `approved/` và API giả lập chặn gửi. *(Chờ Cương xác nhận.)* |
| Máy chạy nội bộ, nơi lưu, thời hạn lưu và lịch xóa | *(Chờ Cương/PM điền cấu hình máy chạy nội bộ, nơi lưu ngoài Git, thời hạn lưu và lịch xóa.)* |
| Ngày bắt đầu A, mốc A3 và ngày nghiệm thu | *(Chờ Cương/PM chốt lịch cụ thể.)* |
| Nhà cung cấp, mô hình, số lượt tối đa và trần chi phí B | *(Chưa mở B; chờ Cương/PM chốt sau khi A3 đạt.)* |

**Mặc định khi chưa duyệt B là không gửi ảnh ra ngoài.** Phiếu này không cấp quyền sử dụng đơn thật hoặc triển khai vào hệ thống vận hành.

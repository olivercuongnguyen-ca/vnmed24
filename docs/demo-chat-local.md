# VNMED24 · Chat tra cứu nội bộ

Mở [chat trên máy](http://127.0.0.1:8044/). Thử “Amoxicillin 500 mg giá bao nhiêu và cách dùng?”, chọn quy cách, rồi hỏi “Thành phần thuốc này là gì?”. Thử “Thông tin Vacocerex 200” để kiểm tra tình huống thiếu tài liệu. Chỉ hai vai trò mô phỏng. Không nhập dữ liệu cá nhân.

## Đọc ảnh đơn giả lập

1. Chọn **Tải ảnh đơn** hoặc **Chụp ảnh**. Bạn cũng có thể kéo thả một ảnh hoặc dán bằng Ctrl + V. Khi đang trò chuyện, dùng biểu tượng kẹp giấy hoặc máy ảnh cạnh ô nhập. Dùng webcam hoặc chọn JPEG/PNG tối đa 10 MB, tối đa 20 triệu điểm ảnh. Có thể dùng ảnh chụp từ điện thoại đã chuyển sang máy tính. Ảnh mẫu để thử là `dataset/vlm_benchmark/synthetic/private/originals/SYN-000-p1.png`. Không dùng đơn thật, VAIPE hoặc ảnh từ tập đánh giá độc lập.
2. Chọn **Đọc ảnh bằng VLM**. Đối chiếu tên, hàm lượng và dạng bào chế với ảnh. Sửa, thêm hoặc bỏ dòng. Có thể nhập tay nếu VLM lỗi.
3. Sửa ô **Văn bản đơn thuốc** sau VLM hoặc chọn **Nhập tay**. Mỗi thuốc một dòng, tối đa 30 dòng. Có thể nhập `Vitamin C 100mg` hoặc `1. Vitamin C | 100mg | Viên nén`. Dùng Enter để thêm dòng, xóa văn bản để bỏ dòng. Đối chiếu tên, hàm lượng và dạng với ảnh trước khi xác nhận.
4. Chọn **Xác nhận và tra cứu DAV**. Chọn quy cách nếu có nhiều kết quả, sửa dòng chưa khớp. Chọn **Hỏi tiếp về thuốc này** rồi hỏi “thành phần”. Đóng ảnh hoặc xóa hội thoại để bỏ bản nháp. Không tạo giao dịch.
4. Máy cần [tài nguyên Qwen và llama.cpp](vlm-local-quickstart.md). Ảnh xử lý trong bộ nhớ, loại metadata và giới hạn chiều dài tối đa 1.920 pixel. Chỉ một yêu cầu đọc ảnh cùng lúc. Tiến trình model đóng sau 60 giây chờ hoặc 12 ảnh. Khi đo riêng với `.venv/Scripts/python.exe -m vlm.bench_chat`, dùng bản dự đoán và kết quả riêng trong `.local/vlm/chat-bench`.

## Khởi động từ thư mục dự án

Cần Python 3.11, Node, PostgreSQL local vnmed24 đã nạp DAV với hai view public.dav_catalog và public.dav_packages. Trong tệp .env tại gốc dự án, đặt DAV_PORT=5438 và DAV_PASSWORD theo mật khẩu PostgreSQL của vnmed24-catalog-pg. Không dùng mật khẩu Supabase. Máy đã cài phụ thuộc và tải model có thể bỏ qua khối đầu. Lệnh setup tải BGE-M3 từ Hugging Face và kiểm tra SHA-256. Khi tệp tải hỏng, đổi tên riêng tệp lỗi trước khi chạy lại.

```powershell
uv pip install --python .venv/Scripts/python.exe -r backend/requirements-demo.txt
$env:PYTHONPATH='backend'
.venv/Scripts/python.exe -m app.demo.model --setup
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
```

```powershell
docker start vnmed24-catalog-pg
.venv/Scripts/python.exe -m uvicorn app.demo.api:app --app-dir backend --host 127.0.0.1 --port 8044 --no-proxy-headers --no-access-log
```

Chỉ chạy trên loopback, không mở tunnel. Dừng bằng Ctrl+C ở terminal chạy server. Đây là ứng dụng riêng. API OMS và DB thật giữ nguyên. Chat và ảnh đã xác nhận chỉ đọc cùng danh mục DAV như trang 3002. Không chuyển sang kho mô phỏng nếu mất kết nối. Tồn kho luôn hiển thị “Chưa có dữ liệu”. Số trên quy cách đóng gói và hàm lượng không phải số tồn. Không giữ hàng, không tạo báo giá hay bán hàng.

## API

- POST `/api/v1/demo/chat/extract` nhận byte ảnh trực tiếp với image/jpeg hoặc image/png, trả medications gồm drug_name, strength, form và uncertain. Không gọi tra cứu DAV.
- POST `/api/v1/demo/chat/check` nhận JSON có confirmed=true và medications (1–30 dòng gồm drug_name, strength, form, sku tùy chọn để phân biệt sản phẩm). Trả danh sách đúng thứ tự với MATCHED, AMBIGUOUS hoặc NOT_FOUND. Chỉ tên khớp và thuộc tính được cung cấp phù hợp mới hiển thị giá kê khai. Không tự đổi hoạt chất.
- Tách hàm lượng cuối tên ở cả bản nháp và bước tra cứu. Nếu hai hàm lượng khác nhau, sửa lại trước khi tra. Trường parsed cho biết dữ liệu đã tách. choices chỉ gồm quy cách phù hợp để chọn. suggestions khi NOT_FOUND là các sản phẩm chỉ để đối chiếu, không tự thay thế. Kiểm tra warning nếu có. Sửa văn bản sẽ xóa lựa chọn cũ.
- Với câu hỏi văn bản, khi choose_mode=true, gửi lại câu hỏi với mode=name hoặc mode=ingredient. Giữ mode lúc xác nhận lựa chọn. Khớp tên và khớp hoạt chất được so sánh độc lập. Khi hai tập ứng viên khác nhau, hỏi lại thay vì tự chọn.
- Dev đặt `$env:DEMO_TRACE='1'` trước khi chạy server để xem request_id, ý định, loại khớp, chế độ chọn, bí danh và ngữ cảnh trong log. Không lưu nguyên câu hỏi và số tồn.


POST `/api/v1/demo/chat/query` với Content-Type application/json.

```json
{"request_id":"bd9784ef-1c95-4fd7-aa44-e36f91b29004","question":"Giá Amoxicillin 500 mg và cách dùng?"}
```

- Khi nhận NEED_CLARIFICATION, chọn một SKU trong choices, gửi lại cùng câu hỏi với request_id mới, sku và confirm_choice=true. Tối đa 50 lựa chọn, nhập tên rõ hơn nếu cần.
- Với câu tiếp theo, gửi sku làm ngữ cảnh. ANSWERED và MATCHED trả product gồm wholesale (giá bán buôn dự kiến theo kê khai DAV, đồng/đơn vị), unit, declared_at và stock_status=UNKNOWN. Các trường price và price_status của giá bán mô phỏng đã bỏ.
- Mỗi mục trong sections trả OK kèm citation, NO_APPROVED_SOURCE hoặc ERROR. REFUSED từ chối yêu cầu ngoài phạm vi. ERROR cấp cao nhất báo danh mục DAV gián đoạn. Nội dung hỏi được xử lý tại máy. Chỉ khi tự mở liên kết trích dẫn trình duyệt mới truy cập nguồn bên ngoài.

## Tìm theo hoạt chất và nồng độ

Thử `SODIUM CHLORIDE | 0,9% | 2 Chai` và `NƯỚC MUỐI SINH LÝ | 0,9% | 1 Lọ` ở hai dòng. Thử câu chat “Giá 2 chai Sodium Chloride 0,9%”. Kiểm tra số lượng và đơn vị đọc từ ảnh trước khi xác nhận. Số lượng trên đơn không dùng để tính giá hay suy ra tồn kho. Chọn đúng đường dùng và dung tích. Nếu có nhiều bản kê khai trong cùng quy cách, mở nhóm để xem mã nguồn, ngày và giá trước khi chọn.

Từ điển cụm từ ở backend/app/demo/dav_terms.py dùng thêm scripts/alias_vn_usan.json. Kiểm tra thành phần đơn, quy đổi khối lượng/thể tích khi có đủ dữ kiện, không suy diễn thể tích từ 9mg. Với dung dịch NaCl, hỗ trợ đối chiếu 0,9%, 9mg/ml và 900mg/100ml. Không tự động thay sản phẩm chỉ vì cùng hoạt chất. Kết quả gần đúng chỉ dùng đối chiếu. API trả parsed.quantity, parsed.unit và parsed.ingredient khi có. choices có thể chứa variants với các bản kê khai theo SKU.

Sau khi cài BGE-M3 và nạp DAV, dựng chỉ mục bằng lệnh sau ở thư mục dự án. Dựng lại khi thay danh mục hoặc model rồi khởi động lại dịch vụ. Tệp .local/chat/dav-names.npz chỉ chứa tên DAV, phiên bản và vector. Không ghi nội dung chat hoặc ảnh vào chỉ mục. Thiếu chỉ mục hoặc lỗi model thì tra theo quy tắc và độ giống chữ.

```powershell
$env:PYTHONPATH='backend'
.venv/Scripts/python.exe -m app.demo.dav_vectors
```

## Khi bản nháp ghi “Dùng ngoài”

Ví dụ nhập `SODIUM CHLORIDE | 0,9% | Dùng ngoài 2 chai` và `NƯỚC MUỐI SINH LÝ | 0,9% | Dùng ngoài 1 lọ`. Kết quả trùng dạng được xếp trước, dạng cụ thể thuộc nhóm dùng ngoài cần xác nhận. Chế phẩm tiêm truyền bị loại. Dòng lọ có thể chỉ có mục đối chiếu. Đọc lại nhãn và sửa đường dùng đúng với đơn trước khi tra lại. Ví dụ nếu đơn thực sự ghi nhỏ mũi, dùng `Nhỏ mũi 1 lọ`. Không bỏ thông tin đường dùng để ép khớp.

## Duyệt chuyên môn

Chỉ dược sĩ được phân công thao tác CLI trong thư mục local tin cậy. ID nhập thủ công phục vụ ghi nhận, chưa có xác thực danh tính. Nút đổi vai trò trên web không cấp quyền duyệt.

1. Chạy lệnh dưới để dựng lại phiếu từ bản nháp DAV và ZIP openFDA local. Lệnh giữ các bản dịch đã có của cùng phiên bản nhãn.
2. Đọc tệp tương ứng ở `.local/chat/drafts`, đối chiếu với `.local/chat/products.json`. Kiểm tra giấy phép, phiên bản, hoạt chất, hàm lượng, dạng, đường dùng, nội dung gốc và tính phù hợp cho sản phẩm Việt Nam. Chỉ sửa body_vi. Tuyệt đối không đồng nhất sản phẩm chỉ vì cùng hoạt chất.
3. Mỗi lần duyệt một chủ đề usage, storage hoặc administration. Bộ lọc kỹ thuật hiện chỉ cho phép một số dạng viên uống có bằng chứng hàm lượng phù hợp. Không dùng hướng dẫn liều cá nhân. Lệnh approve bên dưới là mẫu thao tác cho dược sĩ sau khi xác minh. Lưu UUID kết quả để thu hồi.
4. Sau xác nhận, CLI sinh vector 1.024 chiều rồi ghi vào SQLite riêng. Duyệt lại cùng SKU, nhãn và chủ đề thay thế bản cũ. Thu hồi loại bản ghi khỏi lần tra cứu kế tiếp. Làm mới hội thoại để bỏ câu trả lời cũ trên màn hình.

```powershell
$env:PYTHONPATH='backend'
.venv/Scripts/python.exe -m app.demo.prepare
.venv/Scripts/python.exe -m app.demo.knowledge approve MED-011 --sku SKU-7ff49ca0b594c82f2d71 --topic administration --route ORAL --reviewer <ma-duoc-si>
.venv/Scripts/python.exe -m app.demo.knowledge revoke <uuid> --reviewer <ma-duoc-si>
```

## Kiểm thử

```powershell
$env:DAV_CHECK='1'
$env:DEMO_INTEGRATION='1'
.venv/Scripts/python.exe -m pytest -q tests/test_demo_chat.py tests/test_chat_photo.py tests/test_dav_search.py tests/test_hybrid_rag_contract.py tests/test_rag_corpus.py
$env:DEMO_URL='http://127.0.0.1:8044/'
$env:BROWSER_CHANNEL='msedge'
Set-Location frontend
node_modules/.bin/playwright.cmd test demo-chat
```

Các ca có phê duyệt trong test dùng dữ liệu giả và chỉ mục tạm. Nghiệm thu SC-03/04 cần bộ tối thiểu 100 câu độc lập và đánh giá bởi người có chuyên môn. Không dùng các bản nháp hoặc dữ liệu test làm nguồn trả lời thật.


## Đọc đơn và bảng kê theo hàng

Cài lại môi trường demo bằng `uv pip install -r backend/requirements-demo.txt` để có RapidOCR chạy tại máy. Mỗi dòng nháp có dạng `Tên | Hàm lượng | Dạng bào chế | Đường dùng | SL: 10 viên`. Có thể để trống từng trường sau tên. Vẫn hỗ trợ nhập tay mẫu 3 trường. SL là số lượng cấp, không phải liều dùng. Không dùng bản nháp để hướng dẫn uống thuốc.

OCR kiểm tra vị trí SL trên cùng hàng hoặc cột số lượng, đối chiếu với VLM. Nếu thiếu bằng chứng sẽ bỏ SL và đánh dấu cần kiểm tra. Với bảng kẻ rõ có cột STT, Thuốc, Đơn vị, Số lượng, khi số hàng hoặc tên lệch, đọc lại từng ô tên (tối đa 12 hàng), để trống SL. Tên xuống dòng trong ô vẫn thuộc một thuốc. Trên ảnh mờ hoặc bảng nghiêng có thể đọc nhầm ký tự hoặc bỏ sót hàng. Hãy kiểm tra số dòng, tên, hàm lượng và SL trên ảnh trước khi xác nhận.


## Tra cứu theo hoạt chất và hàm lượng trên 8044

Thử “Paracetamol 250 mg” hoặc “Acetaminophen 0,25 g”. Khi nhập “PARACETAMOL | 250 mg | | Uống |”, bản ghi thuốc cốm và bột chưa rõ đường dùng chỉ xuất hiện để đối chiếu. Tên gần giống không được bỏ qua kiểm tra hàm lượng. Mô tả “Mỗi 5 ml chứa” giữ mẫu số kể cả khi trường hàm lượng chỉ ghi khối lượng. Chuẩn hóa tại thời điểm tra cứu, giữ nguyên DAV. Mô tả phức tạp chưa tách được có thể thiếu kết quả.

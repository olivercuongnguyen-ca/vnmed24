VNMED24 Antigravity Lab · Mã nguồn và tài liệu kiến trúc được quản lý bằng Git. Chỉ publish mã nguồn và báo cáo đã rà soát. Không đưa dataset, model, cache, token, ảnh riêng tư hoặc DB lên GitHub. manifest-original.json chứa SHA-256 trước khi gỡ vòng import. Dùng môi trường và token riêng cho Lab, không dùng tài khoản hay DB sản phẩm.

## Demo độc lập
Không cần cấu hình DB khi không có .env. Demo đọc hai CSV đã xác minh trong dataset/data_bo_yte/data. Các tệp dữ liệu, mô hình và cache chỉ dùng tại máy.
Chạy npm --prefix frontend run build, sau đó .venv/Scripts/python.exe -m uvicorn app.demo.api:app --app-dir backend --host 127.0.0.1 --port 8156. Dùng DEMO_URL=http://127.0.0.1:8156 và BROWSER_CHANNEL=msedge khi chạy Playwright e2e/demo-chat.spec.ts từ frontend.
Graphify chạy riêng với scripts/graph.py --watch. Không thêm remote hoặc chia sẻ bản Lab.


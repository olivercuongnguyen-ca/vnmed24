# Kế hoạch chạy ngoại tuyến

Dùng Python 3.11+ và app.dav để kiểm tra SHA-256, tái lập danh mục, lập chỉ mục bằng chứng, xuất CSV UTF-8 BOM cùng báo cáo Markdown. Dùng thư mục đầu ra mới mỗi lần để bảo vệ kết quả đã duyệt.

Từ gốc dự án chạy `python scripts/clean_dav.py ../dataset/data_bo_yte/data`. Mặc định ghi vào `.local/dav-clean`. Chạy lại với `--out .local/dav-clean-check`. Kiểm tra bằng `python -m unittest discover -s tests -p test_clean_dav.py`. Không cần khóa dịch vụ hoặc kết nối DB.

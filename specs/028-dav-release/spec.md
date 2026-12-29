# Giai đoạn 4 · Đề nghị phát hành DAV lên Supabase staging

**Trạng thái chờ duyệt.** Commit mô phỏng 4ea4998. Chưa ghi dữ liệu, chưa xác nhận nghiệm thu PO/PM và chưa thử phục hồi bản sao lưu thật.

## Phạm vi đề xuất

Dùng lại hai view vnmed24.dav_catalog và vnmed24.dav_packages cùng ID hiện có. Bổ sung bảng nhóm SĐK và trạng thái SKU phiên bản 1. Chỉ cấp SELECT cho vnmed24_api trên hai bảng phụ. Bật có kiểm soát cho trang tra cứu staging, không đổi đơn hàng, giá nguồn, OTC, mã thuốc hoặc dữ liệu gốc. Giữ 781 đề xuất ở trạng thái chờ xác minh.

## Mốc kiểm tra chỉ đọc

PostgreSQL 17.12, schema vnmed24 có 25 bảng, phiên bản 0005_main_ai. Cả hai bảng phụ đều chưa tồn tại. Vai trò API đọc được hai view, không có quyền CREATE trên schema. Có 40.389 dòng giá, 5.248 OTC, 19.132 sản phẩm, 17.859 SĐK và 20.480 SKU. Tổng kiểm tra SKU, mã thuốc, SĐK và giá gốc khớp 4cf3878c81519917ac7dbaae6f3cb45e. Cần đối chiếu lại ngay trước phát hành.

## Nghiệm thu

Quét đủ 179 trang, giữ liên kết theo ID thật và 20.480 SKU. Hiển thị 20.479 giá, ẩn giá xung đột VD-31429-19 kể cả trên chi tiết và khi tắt nhóm. Không thay đổi dữ liệu đơn hàng. Không coi cờ OTC là kết luận hiệu lực đăng ký.

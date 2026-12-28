# Kiểm tra DAV trên localhost V2

Chạy trong thư mục ShipPhamacy-v2 với project Docker vnmed24-thang-v2.
Lệnh nhập dành cho bản dữ liệu cố định đã kiểm tra SHA-256. Chạy lại cùng
nguồn sẽ đối soát hoặc tiếp tục lô đang dở. Không nhập vào Supabase.

```powershell
docker compose run --rm --no-deps -v "${pwd}/dataset/dav/dav_rag_20261223_225237_841091.csv:/dav/dav_rag_20261223_225237_841091.csv:ro" -v "${pwd}/dataset/dav/dav_otc_rag_20261224_113730_767796.csv:/dav/dav_otc_rag_20261224_113730_767796.csv:ro" api python -m app.import_dav /dav
docker compose exec -T db psql -U vnmed24 -d vnmed24 -c "SELECT count(*) FROM dav.catalog WHERE strpos(search_key,'paracetamol')>0"
docker compose exec -T db psql -U vnmed24 -d vnmed24 -c "SELECT c.name,c.strength,p.pack,p.wholesale,p.declared_at,p.url FROM dav.catalog c JOIN dav.packages p ON p.medicine_id=c.id ORDER BY c.id,p.sku_code LIMIT 5"
```

Giá wholesale là giá bán buôn dự kiến theo kê khai. Không suy ra khả năng cung ứng.
Health vẫn đếm 10 thuốc kinh doanh. Không dùng số này để đối soát DAV.

## Kết quả 25/12/2026

- Nhập hai lần, chỉ một bản công bố, 88 lô thành công. Có 19.132 thuốc,
  20.480 quy cách kèm giá và nguồn. Có 11 OTC, 19.121 UNKNOWN. Paracetamol trả 268 thuốc.
- Dấu vân tay của 10 dòng medicines giữ nguyên. Cột embedding vẫn là vector(1024).
- 30 kiểm thử đạt. Hạ rồi nâng lại được khi rỗng. DB thử có dữ liệu đã chặn hạ
  và giữ đủ 19.132 thuốc. Web và API vẫn báo DB và vùng lưu ảnh hoạt động.

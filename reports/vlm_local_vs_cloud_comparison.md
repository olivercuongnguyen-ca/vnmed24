# So sánh VLM Local vs Cloud (`20` trang giả lập `SYN-000..SYN-019`)

Ngày chạy: **2026-12-28** · Quy tắc chấm: chuẩn hóa hoa/thường + khoảng trắng, ghép 1–1 theo dòng (`SC-02` ≥ 95% từng trường).

| Trường | Baseline cũ (`110` trang) | Local: `qwen2.5vl:7b` (sau sửa prompt) | Local: `PaddleOCR+VietOCR → qwen2.5:7b` | Cloud: `gpt-4o-mini` Vision |
| :--- | :---: | :---: | :---: | :---: |
| `drug_name` | 58.11% | **100.00%** (40/40) | 57.50% (23/40) | **92.50%** (37/40) |
| `strength` | 69.81% | **95.00%** (38/40) | 85.00% (34/40) | **90.00%** (36/40) |
| `quantity` | 67.17% | **92.50%** (37/40) | 80.00% (32/40) | **100.00%** (40/40) |
| `unit` | 66.04% | **92.50%** (37/40) | 75.00% (30/40) | **97.50%** (39/40) |
| `instructions` | 54.34% | **100.00%** (40/40) | 65.00% (26/40) | **87.50%** (35/40) |
| `form` | 68.3% | **100.00%** (40/40) | 85.00% (34/40) | **100.00%** (40/40) |
| **Đúng toàn bộ đơn** | 16 / 100 | **16 / 20** | 3 / 20 | **12 / 20** |
| **Latency P95 / trang** | 8.14s | **7.81s** | 28.94s | **4.8s** |
| **Latency tối đa / trang** | 10.34s | **14.26s** | 53.93s | **5.0s** |
| **Tổng chi phí (20 ảnh)** | $0 | **$0** | $0 | **$0.11282** (739440+3174 tokens) |

## Nhận định quyền riêng tư & bảo mật
- `qwen2.5vl:7b` chạy **100% local trên RTX 4060 8 GB**, phù hợp trực tiếp với ràng buộc `cloud_allowed: false` của ảnh đơn thuốc nhạy cảm.
- `gpt-4o-mini` Vision chỉ chạy benchmark trên **20 ảnh giả lập** đã được chủ dự án phê duyệt tường minh.

# Chấm điểm Exact Match từng trường: Baseline vs Phương án 1 vs Phương án 2

Ngày chấm: **2026-12-28** · Số trang đối chiếu: **`20`** (`development`, `cloud_allowed: false`)
Quy tắc chấm: chuẩn hóa hoa/thường + khoảng trắng, ghép 1–1 theo thứ tự dòng, mẫu số = dòng chuẩn + dòng thừa (`SC-02` ≥ 95% từng trường).

| Trường | Baseline cũ (`110` trang) | Phương án 1: `qwen2.5vl:7b` | Phương án 2: `PaddleOCR+VietOCR → qwen2.5:7b` |
| :--- | :---: | :---: | :---: |
| `drug_name` | 58.11% | **100.00%** (40/40) | **57.50%** (23/40) |
| `strength` | 69.81% | **95.00%** (38/40) | **85.00%** (34/40) |
| `quantity` | 67.17% | **92.50%** (37/40) | **80.00%** (32/40) |
| `unit` | 66.04% | **92.50%** (37/40) | **75.00%** (30/40) |
| `instructions` | 54.34% | **100.00%** (40/40) | **65.00%** (26/40) |
| `form` | 68.3% | **100.00%** (40/40) | **85.00%** (34/40) |
| **Đúng toàn bộ đơn** | 16 / 100 | **16 / 20** | **3 / 20** |
| **Latency P95 / trang** | 8.14s | **7.81s** | **28.94s** |
| **Latency tối đa / trang** | 10.34s | **14.26s** | **53.93s** |

## Nhận định mẫu lỗi (top diffs)

- **Phương án 1 (`qwen2.5vl:7b`):** `expected_lines=40`, `predicted_lines=40`
- **Phương án 2 (`ocr_llm`):** `expected_lines=40`, `predicted_lines=40`

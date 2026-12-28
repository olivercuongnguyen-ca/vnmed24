# So sánh môi trường & kết quả nâng cấp VLM local (Phương án 1 vs Phương án 2)

Ngày kiểm tra: **2026-12-25** · GPU: **`NVIDIA GeForce RTX 4060 Laptop GPU, 8188 MiB`** · `cloud_allowed`: **`false`** (100% local)

## 1. Trạng thái môi trường thực thi

| Thành phần | Trạng thái | Ghi chú |
| :--- | :---: | :--- |
| `Pillow` (PIL) + `OpenCV` (cv2) + `httpx` | ✅ Sẵn sàng | Dùng resize ảnh ≤1600px & gọi HTTP local |
| `Ollama` CLI | ✅ Đã cài | Cần để chạy `qwen2.5vl:7b` và `qwen2.5:7b` |
| `Ollama` Server (`localhost:11434`) | ✅ Đang chạy | Models: `qwen2.5:7b, qwen2.5vl:7b` |
| `PaddleOCR` + `VietOCR` + `torch` | ✅ Đã cài | Chỉ cần cho Phương án 2 (`ocr_llm`) |

## 2. Kết quả so sánh trên tập `development`

| Chỉ số | Baseline cũ (`development.md`) | Phương án 1 (`ollama_vl`: `qwen2.5vl:7b`) | Phương án 2 (`ocr_llm`: `PaddleOCR+VietOCR -> qwen2.5:7b`) |
| :--- | :---: | :---: | :---: |
| Trang đã chạy | 110 | 20 | 20 |
| `SUCCESS` / `PARTIAL` / `FAILED` | đúng toàn đơn: 16 | 5/15/0 | 12/8/0 |
| Latency P95 / trang | 8.14s | 6.94s | 24.7s |
| Latency tối đa / trang | 10.34s | 13.52s | 44.59s |

## 3. Lệnh cài đặt & chạy so sánh trực tiếp

```powershell
# 1. Cài Ollama (https://ollama.com/download/windows) và kéo 2 model Apache-2.0:
ollama pull qwen2.5vl:7b
ollama pull qwen2.5:7b

# 2. (Chỉ cho Phương án 2) Cài OCR tiếng Việt:
.\.venv\Scripts\pip.exe install paddlepaddle paddleocr vietocr torch

# 3. Chạy so sánh song song trên 20 trang đầu (an toàn VRAM 8 GB):
.\.venv\Scripts\python.exe scripts/benchmark_vlm_local.py --provider both --max-pages 20
```

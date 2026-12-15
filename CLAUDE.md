# CLAUDE.md

Mọi quy tắc nằm trong [AGENTS.md](AGENTS.md). Mỗi phiên làm theo mục "Quy trình mỗi phiên làm việc" trong đó: đọc [HANDOVER.md](HANDOVER.md) → [docs/AI_TASK_BOARD.md](docs/AI_TASK_BOARD.md), nhận việc trên bảng, làm trên nhánh `feature/claude-<id>-<tên>`, và cập nhật bảng cùng HANDOVER trước khi kết thúc.

Những điểm hay gây lỗi khi làm việc với Claude Code:
- **Kiểm tra trực quan trong cloud.** Dùng Playwright với `--use-angle=swiftshader` (xem `playwright.config.ts`), viewport 1180×820 để khớp iPad Air ngang. Ảnh chụp chỉ để kiểm tra bố cục; **không** dùng FPS trong môi trường này để đánh giá hiệu năng.
- **`window.__session`** là `GameSession`. Test E2E chỉ dùng nó để **đọc** trạng thái. Thao tác phải đi qua UI thật: click, chạm, kéo thả.
- **Chạy E2E** nên để chạy nền vì tổng cộng mất khoảng 25 phút. Nút "Bỏ qua" trong trận tính kết quả ngay bằng engine thật.
- **Ảnh trong `screenshots/`** bị E2E ghi đè bằng PNG thô. Nén lại bằng `sharp` (`png({ palette: true, quality: 90 })`) trước khi commit.
- **Sửa CSS** trong `src/ui/styles.css`. Dùng biến `--gold`, `--ink`, `--font-title`… và chừa khoảng `env(safe-area-inset-*)`.
- **Mạng của môi trường cloud** chỉ cho GitHub và các kho gói (npm, PyPI…). Các trang asset như quaternius.com, itch.io, opengameart.org bị chặn (xem docs/ASSET_PIPELINE.md).
- **Blender không giao diện:** `python3.11 -m venv` rồi `pip install bpy==4.5.3`. Gói này chạy được, nhưng chỉ dùng để xử lý model có sẵn, không dựng model bằng ghép primitive.
- **Kiểm tra trước khi commit:** `npm run typecheck`, `npm test`, và nếu có sửa asset thì `npm run assets:validate`.

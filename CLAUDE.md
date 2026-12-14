# CLAUDE.md

Mọi quy tắc cho agent nằm trong [AGENTS.md](AGENTS.md). Đọc file đó trước, sau đó đọc [HANDOVER.md](HANDOVER.md) để nắm việc tiếp theo.

Những điểm hay gây lỗi khi làm việc với Claude Code:
- **Kiểm tra trực quan trong cloud.** Dùng Playwright với `--use-angle=swiftshader` (xem `playwright.config.ts`), viewport 1180×820 để khớp iPad Air ngang. Ảnh chụp chỉ để kiểm tra bố cục; **không** dùng FPS trong môi trường này để đánh giá hiệu năng.
- **`window.__session`** là `GameSession`. Test E2E chỉ dùng nó để **đọc** trạng thái. Thao tác phải đi qua UI thật: click, chạm, kéo thả.
- **Chạy E2E** nên để chạy nền vì mất khoảng 12 phút cho vòng chơi và vài phút cho trận boss. Nút "Bỏ qua" trong trận tính kết quả ngay bằng engine thật.
- **Sửa CSS** trong `src/ui/styles.css`. Dùng biến `--gold`, `--ink`, `--font-title`… và chừa khoảng `env(safe-area-inset-*)`.
- **Kiểm tra trước khi commit:** typecheck, `npm test`, và nếu có sửa asset thì `npm run assets:validate`.

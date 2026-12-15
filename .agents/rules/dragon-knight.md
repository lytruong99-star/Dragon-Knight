---
trigger: always_on
description: Quy tắc dự án Dragon Knight (Tàn Lửa Long Vực) — áp dụng cho mọi việc trong repo
---

# Dragon Knight — quy tắc cho Antigravity

Quy tắc đầy đủ và bắt buộc nằm trong `AGENTS.md` ở gốc repo. Đọc file đó trước khi sửa bất cứ thứ gì. File này chỉ tóm tắt.

1. GitHub (`origin`) là nguồn sự thật duy nhất. Mọi quyết định, tiến độ và việc dở dang phải được ghi vào repo.
2. Đầu phiên:
   - chạy `git status` và `git fetch origin`;
   - đọc `HANDOVER.md` → `docs/AI_TASK_BOARD.md` → `AGENTS.md`;
   - nhận một nhiệm vụ `TODO` trên bảng và làm trên nhánh `feature/antigravity-<id>-<tên>`;
   - không đụng vào phạm vi file của nhiệm vụ đang `DOING` của Claude.
3. Không force push, không xóa nhánh của agent khác, không reset làm mất thay đổi chưa commit. Làm song song thì dùng `git worktree` riêng.
4. Trước khi merge vào `main`:
   - chạy `npm run typecheck`, `npm test`, `npm run build`, `npm run assets:validate` (khi đụng model) và `npm run e2e` (khi đụng gameplay hoặc UI);
   - đồ họa phải có ảnh chụp từ game đang chạy và được chủ dự án duyệt.
5. Cuối phiên: commit, push, cập nhật `docs/AI_TASK_BOARD.md` và `HANDOVER.md` (đã xong, chưa xong, kết quả test, commit, việc tiếp theo).
6. Chỉ dùng asset CC0 hoặc CC-BY-4.0, có ghi nguồn trong `assets/manifest.json`. Không ghép primitive rồi coi là model hoàn chỉnh. Chuẩn đồ họa nằm trong `docs/ART_DIRECTION.md`, quy trình model trong `docs/ASSET_PIPELINE.md`.
7. Giữ tương thích save. Đổi `SaveData` thì phải có migration và test.
8. Trung thực: không báo hoàn thành hay công bố FPS khi chưa có sản phẩm thật và số đo thật.

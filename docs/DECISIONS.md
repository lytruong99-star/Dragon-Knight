# Quyết định kỹ thuật

Mỗi quyết định có ID cố định và **không sửa nội dung cũ**. Muốn thay đổi thì thêm quyết định mới ghi "thay thế D-xxx", rồi đổi trạng thái của quyết định cũ thành "đã thay thế".

| ID | Quyết định | Lý do | Trạng thái |
|---|---|---|---|
| D-001 | Web stack: TypeScript, React 18, Three.js (WebGL2), Vite, Vitest, Playwright. Không chuyển sang Unity hay Unreal. | Chạy thẳng trên Safari iPad, không cần cài đặt; yêu cầu của chủ dự án. | Hiệu lực |
| D-002 | Logic gameplay (`core`, `data`, `combat`, các module gameplay) không import Three.js, React hay DOM. | Test được bằng Vitest/Node; sau này chạy được phía server. | Hiệu lực |
| D-003 | Trận đấu tất định và event-sourced: seed mulberry32, view chỉ phát lại sự kiện, "Bỏ qua" chạy engine tới cuối. | Kết quả không phụ thuộc hoạt cảnh; tái lập được để test hoặc xác thực. | Hiệu lực |
| D-004 | Save là JSON `SaveData` có `schemaVersion` và `migrate()`; IndexedDB 3 slot có bản backup; **save không lưu model ID**. | Không mất save khi nâng cấp; thay model không cần migration. | Hiệu lực |
| D-005 | Mọi số liệu nằm trong `src/data/*.ts` và qua zod. Data Editor ghi đè nhưng vẫn qua cùng bước kiểm tra. | Một nguồn sự thật; cân bằng mà không đụng mã. | Hiệu lực |
| D-006 | Asset chỉ CC0 hoặc CC-BY-4.0. GLB nén bằng meshopt (một decoder duy nhất), texture WebP, manifest có sha256 và giấy phép. | Hợp pháp, nhẹ, kiểm tra tự động được. | Hiệu lực |
| D-007 | Một WebGLRenderer chính cho cả game. | iOS Safari giới hạn số WebGL context. | Hiệu lực |
| D-008 | Chỉ offline. Không người chơi giả, không máy chủ giả. Đấu Trường đấu với AI và ghi rõ điều đó. | Trung thực; chưa có backend. | Hiệu lực |
| D-009 | Đồ họa tạm dùng KayKit chibi cho tới khi có model đạt concept. Không ghép primitive để thay. | Giữ chất lượng đồng đều; xem ART_DIRECTION. | Hiệu lực |
| D-010 | Chạy được trong iframe sandbox: `base: './'`; IndexedDB lỗi thì chuyển sang bộ nhớ tạm và cảnh báo; Xuất/Dán JSON; không service worker trong khung nhúng; manifest nhận URL tuyệt đối. | Bản chơi thử qua artifact claude.ai. | Hiệu lực |
| D-011 | Phát triển hai agent (Claude Code + Antigravity): GitHub là nguồn sự thật; nhánh `feature/<agent>-<id>-*`; bảng nhiệm vụ `docs/AI_TASK_BOARD.md`; quy tắc trong `AGENTS.md`; Antigravity có thêm `.agents/rules/dragon-knight.md` (`trigger: always_on`). | Hai agent tiếp quản việc của nhau mà không mất dữ liệu. | Hiệu lực |
| D-012 | E2E chạy trên Chromium + SwiftShader chỉ để kiểm logic và UI, **không** dùng làm bằng chứng hiệu năng. | Môi trường cloud không có GPU. | Hiệu lực |
| D-013 | Ảnh trong `screenshots/` được nén thành PNG bảng màu (`sharp`, `palette: true, quality: 90`) trước khi commit. | Giảm khoảng 3 lần dung lượng repo. | Hiệu lực |
| D-014 | Khu mới làm theo kiểu dữ liệu: `zones.ts` (nhóm quái, boss), `layouts.ts` (bố cục từ asset có sẵn), `quests.ts`. Boss dùng chung `bosses/scripts.ts`. | Thêm khu mà không đổi engine; Antigravity làm phần cảnh, Claude làm phần gameplay, cả hai cùng sửa được. | Hiệu lực |
| D-015 | Chỉ số loài theo thang chung: `base + growth × (cấp − 1)`, base cùng cỡ với loài khu 1 (HP vài trăm), độ khó tăng theo cấp quái. Mỗi khu mới phải có test tích hợp chơi tiếp từ khu trước bằng logic thật cho cả 4 nghề, kiểm thắng boss ở cấp yêu cầu và thua khi cấp quá thấp. | Dữ liệu "Phase 3" cũ của khu 2 có HP gốc 760–1.100 (boss 6.000) so với 150–300 (boss 650) ở khu 1 nên không chơi được; test chơi thật phát hiện lệch thang sớm. | Hiệu lực (T-201) |
| D-016 | Bản lưu cho E2E (`tests/e2e/fixtures/*.json`) được sinh từ chính kịch bản test tích hợp, không chỉnh tay. Ví dụ `pre-fairy.json`: `WRITE_E2E_FIXTURE=1 npx vitest run tests/integration/rung-hoa-linh.test.ts -t warrior`. | E2E cho khu sau không phải chơi lại từ đầu qua UI (rất chậm trên SwiftShader), mà vẫn dùng trạng thái chơi thật. | Hiệu lực (T-201) |
| D-017 | Mở rộng giấy phép asset 3D trong `assets/manifest.json` thêm `MIT` cho model tạo từ mô hình mã nguồn mở (ví dụ `microsoft/TRELLIS.2-4B`), bắt buộc ghi `attribution`, `sourceUrl`, `sha256` và nguồn gốc trong manifest và `CREDITS.md`; không gán CC0 khi chưa có cơ sở. | Cho phép sử dụng hợp pháp tài nguyên tạo từ mô hình 3D mã nguồn mở miễn phí dưới sự ghi công minh bạch theo `ASSET_PIPELINE.md` mục 1. | Hiệu lực (T-311) |

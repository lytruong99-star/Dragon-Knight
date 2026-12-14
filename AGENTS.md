# AGENTS.md — quy tắc cho AI agent (Codex, Antigravity, Claude…)

Đọc trước khi sửa mã: [README.md](README.md) → [ARCHITECTURE.md](ARCHITECTURE.md) → [HANDOVER.md](HANDOVER.md).

## Lệnh

```bash
npm install
npm run dev               # máy chủ dev http://localhost:5173
npx tsc --noEmit -p .     # typecheck (phải sạch)
npm test                  # vitest (phải xanh trước khi commit)
npm run assets:validate   # bắt buộc chạy khi thêm hoặc sửa model trong assets/
npm run build             # tsc + vite build
npm run e2e               # Playwright (chậm: ~15 phút trên SwiftShader)
```

## Quy tắc bắt buộc

1. **Trung thực.**
   - Không ghi là đã chạy test, đã tải asset hay đã kiểm chứng trên Safari/iPad nếu thực tế chưa làm.
   - Không công bố số FPS chưa đo trên thiết bị đó.
   - E2E hiện chạy trên Chromium + SwiftShader, **không phải** Safari iPad.
2. **Không giả lập online.**
   - Không thêm người chơi giả, máy chủ giả hay danh sách bạn bè giả.
   - Tính năng cần server phải ghi rõ "cần máy chủ".
3. **Giấy phép.**
   - Chỉ dùng asset CC0 hoặc CC-BY-4.0 (hoặc tự tạo).
   - Ghi đầy đủ nguồn, tác giả, giấy phép và attribution vào `assets/manifest.json`, rồi chạy `npm run assets:validate`.
   - Không dùng asset, tên riêng, văn bản hay âm thanh của Tamer Saga/PopPace.
   - Không thêm model voxel, stickman hay khối hình học thô làm đồ họa chính thức.
4. **Bảo mật và an toàn.**
   - Không commit token, API key hay thông tin đăng nhập.
   - Không dùng API trả phí. Không tích hợp thanh toán thật.
   - Không force-push. Không xóa repository.
5. **Dữ liệu người chơi.**
   - Thay đổi `SaveData` phải tăng `SAVE_SCHEMA_VERSION` (`src/persistence/schema.ts`) và thêm bước `migrate()` trong `src/persistence/save.ts`.
   - Thêm test chuyển đổi save cũ.
   - Không bao giờ làm mất save cũ.

## Quy ước mã

- **Phân lớp.**
  - `src/core`, `src/data`, `src/combat` và các module gameplay **không** import `three`, `react` hay DOM.
  - Hành động gameplay có dạng `(save, …) => string | null`. Chuỗi trả về là lỗi tiếng Việt hiển thị cho người chơi.
- **Thay đổi state từ UI phải đi qua `session`** (`src/game/session.ts`): `session.act(fn, okMsg)` hoặc một method của session. Sau khi sửa save thủ công, gọi `session.afterChange()`.
- **Số liệu cân bằng nằm trong `src/data/`**, không viết cứng trong UI hay render. Mọi dữ liệu phải qua schema zod.
- **Văn bản hiển thị bằng tiếng Việt có dấu.** Tên định danh trong mã dùng tiếng Anh.
- **Hiệu năng iPad.**
  - Chỉ dùng một WebGLRenderer chính.
  - Giải phóng geometry/material/texture khi rời cảnh (`dispose`).
  - Tránh tạo object trong vòng lặp `update`.
- **Thêm khu mới:**
  1. Thêm dữ liệu vào `src/data/zones.ts`.
  2. Thêm bố cục vào `src/world/layouts.ts`.
  3. Thêm quái vào `species.ts` (model phải có trong manifest).
  4. Thêm nhiệm vụ.
  5. Đặt `implemented: true`.
  6. Thêm test.
- **Thêm model:**
  1. Đặt file vào `assets/<category>/`.
  2. Khai báo trong `assets/manifest.json` (hoặc thêm vào `scripts/asset-sources.mjs` rồi chạy `scripts/import-assets.mjs`).
  3. Chạy `assets:validate`.

## Git

- Commit theo từng mốc chạy được. Tag phiên bản ổn định sau khi build và test thành công.
- Message nên viết tiếng Việt và theo dạng `feat(...)`, `fix(...)`, `docs(...)`.

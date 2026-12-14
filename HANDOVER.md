# Bàn giao

Tài liệu dành cho người hoặc agent tiếp quản dự án (Google Antigravity, OpenAI Codex, Claude Code…).

## Trạng thái (v0.1.0)

- **Phase 1 (Vertical Slice) chạy được từ đầu đến cuối.** Xem bảng trạng thái trong [README.md](README.md).
- **Kiểm thử đã chạy thật:**
  - `npm test`: 36 test xanh, gồm chơi trọn Phase 1 bằng logic cho cả 4 nghề.
  - Playwright E2E qua UI trên Chromium + SwiftShader. Kết quả chi tiết nằm trong [CHANGELOG.md](CHANGELOG.md).
- **Chưa kiểm chứng:** Safari, iPad thật, PWA cài lên màn hình chính iOS, hiệu năng thật trên thiết bị đích.

## Bắt đầu nhanh

```bash
npm install && npm run dev
npx tsc --noEmit -p . && npm test
```

Trong game:
- Cài đặt → bật "Rút ngắn thời gian triệu hồi/huấn luyện" để thử nhanh.
- Cài đặt → "Asset Manager & Data Editor" để chỉnh model và số liệu.

## Bản đồ mã nguồn

| Bạn muốn… | Sửa ở |
|---|---|
| Thêm hoặc chỉnh quái, pet, kỹ năng, vật phẩm, nhiệm vụ | `src/data/*.ts` (có schema zod kiểm tra) |
| Đổi công thức chiến đấu | `src/combat/engine.ts`, hằng số trong `src/data/config.ts` |
| Đổi hành vi boss | `src/bosses/scripts.ts` |
| Thêm cảnh khu vực | `src/world/layouts.ts` (bố cục), `src/rendering/world-view.ts` (dựng cảnh), `src/data/zones.ts` |
| Thêm bảng UI | `src/ui/panels/*.tsx`, đăng ký trong `PanelHost.tsx` và `PanelId` (`src/game/session.ts`) |
| Thêm hành động người chơi | hàm thuần trong `src/game/actions.ts`, gọi qua `session.act(...)`, viết test trong `tests/unit/actions.test.ts` |
| Đổi cấu trúc save | `src/persistence/schema.ts` + `migrate()` trong `src/persistence/save.ts`, kèm test |
| Âm thanh | `src/audio/audio.ts` (`audio.sfx(name)`, `audio.music(theme)`) |

## Việc tiếp theo (ưu tiên giảm dần)

1. **Kiểm thử trên iPad Air M3 với Safari thật.**
   - Mở `npm run dev` qua mạng LAN hoặc bản `npm run preview`.
   - Đo FPS: Cài đặt hiển thị số đo thật trên thiết bị.
   - Kiểm tra cử chỉ: joystick, chụm để zoom, kéo thả đội hình.
   - Kiểm tra mở khóa âm thanh và PWA.
   - Ghi kết quả vào CHANGELOG.
2. **Phase 2:** làm cảnh Rừng Hoa Linh và nhóm quái; tìm model CC0/CC-BY cho Hoa Tiên Tử và Độc Giác Thú. Hiện chưa có model kỳ lân.
3. **Model nữ** cho Chiến Sĩ, Pháp Sư, Mục Sư; hiện đang dùng chung model nam (`src/data/classes.ts → models`).
4. **Điều kiện Long Ấn khi triệu hồi** loài mạnh (giống game gốc, xem `docs/REFERENCE_RESEARCH.md` A4).
5. **Tối ưu:** texture KTX2, gộp mesh tĩnh ở khu đông, LOD.

## Vấn đề đã biết

- Tầm nhìn khi xoay camera trong thành: một số cột đèn hoặc mái nhà ở gần camera có thể che nhân vật. Chưa có cơ chế làm mờ vật che.
- 6 loài đang dùng model tạm tô màu (`placeholderModel: true`): robo_cat, flower_fairy, crystal_golem, desert_spider, mummy_king, medusa. Trong số đó chỉ Mèo Robot (`robo_cat`, gắn với Thành Gió Bắc) thuộc khu đang chơi được; nó dùng model mèo CC0 tô màu. Các loài còn lại thuộc khu 2–6. Asset Manager kiểm tra và liệt kê chúng.
- 3 thú cưỡi bị đánh dấu "chưa mở bán" (tiger, snowbear, holy_dragon) vì chưa có model.
- **Đấu Trường chỉ đấu với AI.** Hội là màn hình thông báo "cần máy chủ". Cả hai đều đã ghi rõ trong game.
- Vòng E2E mất khoảng 12 phút trên SwiftShader, vì vậy nên chạy riêng ngoài CI nhanh.
- `scripts/import-assets.mjs` cần các gói nguồn đặt ở `VENDOR_ROOT`; các gói này không có trong repo. File GLB đã tối ưu thì đã được commit trong `assets/`.

## Quy trình phát hành

1. Chạy typecheck, `npm test`, `npm run assets:validate`, `npm run build` (và `npm run e2e` khi có thời gian).
2. Cập nhật `CHANGELOG.md` và `package.json` version.
3. Commit, sau đó gắn tag `vX.Y.Z`.

## Đưa mã lên GitHub

Kho git local hiện **chưa có remote**. Phiên làm việc trên cloud không có repo GitHub nào dành cho dự án và không có quyền tạo repo mới, nên mã chưa được đẩy lên đâu cả. Chủ dự án tự làm như sau:

1. Tạo một repo **rỗng** trên GitHub. Không tạo sẵn README hay .gitignore để tránh xung đột lịch sử.
2. Chạy trong thư mục dự án:

   ```bash
   git remote add origin https://github.com/<tài-khoản>/<tên-repo>.git
   git push -u origin main
   git push origin --tags
   ```

Không dùng `--force`. Repo không chứa token hay khóa API; nếu sau này cần, đặt trong biến môi trường và đừng commit.

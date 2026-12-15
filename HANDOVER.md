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
3. **Nâng cấp 3D 4 nghề (cả nam và nữ), 2 thú cưỡi, 2 pet theo concept chính thức.** Hiện chưa có model nền hợp lệ đạt chất lượng; nhân vật nữ vẫn dùng chung model nam (`src/data/classes.ts → models`). Đọc [docs/ASSET_OVERHAUL_3D.md](docs/ASSET_OVERHAUL_3D.md) để biết các nguồn đã kiểm tra, các hướng mở khóa và hợp đồng tích hợp.
4. **Điều kiện Long Ấn khi triệu hồi** loài mạnh (giống game gốc, xem `docs/REFERENCE_RESEARCH.md` A4).
5. **Tối ưu:** texture KTX2, gộp mesh tĩnh ở khu đông, LOD.

## Vấn đề đã biết

- Tầm nhìn khi xoay camera trong thành: một số cột đèn hoặc mái nhà ở gần camera có thể che nhân vật. Chưa có cơ chế làm mờ vật che.
- 6 loài đang dùng model tạm tô màu (`placeholderModel: true`): robo_cat, flower_fairy, crystal_golem, desert_spider, mummy_king, medusa. Trong số đó chỉ Mèo Robot (`robo_cat`, gắn với Thành Gió Bắc) thuộc khu đang chơi được; nó dùng model mèo CC0 tô màu. Các loài còn lại thuộc khu 2–6. Asset Manager kiểm tra và liệt kê chúng.
- 3 thú cưỡi bị đánh dấu "chưa mở bán" (tiger, snowbear, holy_dragon) vì chưa có model.
- **Đấu Trường chỉ đấu với AI.** Hội là màn hình thông báo "cần máy chủ". Cả hai đều đã ghi rõ trong game.
- Vòng E2E mất khoảng 12 phút trên SwiftShader, vì vậy nên chạy riêng ngoài CI nhanh.
- Không có WebGL (tắt tăng tốc phần cứng, trình duyệt quá cũ): `WebGLRenderer` ném lỗi khi dựng khung xem trước nhân vật ở màn hình tiêu đề, cả giao diện React bị gỡ, chỉ còn màn hình tối. Cần một error boundary hoặc kiểm tra WebGL trước, rồi hiện thông báo dễ hiểu.
- `scripts/import-assets.mjs` cần các gói nguồn đặt ở `VENDOR_ROOT`; các gói này không có trong repo. File GLB đã tối ưu thì đã được commit trong `assets/`.

## Quy trình phát hành

1. Chạy typecheck, `npm test`, `npm run assets:validate`, `npm run build` (và `npm run e2e` khi có thời gian).
2. Cập nhật `CHANGELOG.md` và `package.json` version.
3. Commit, sau đó gắn tag `vX.Y.Z`.

## GitHub

- Remote `origin` là `https://github.com/lytruong99-star/Dragon-Knight` (repo riêng tư).
- Nhánh `main` đã được đẩy lên. Lịch sử có commit merge `956f252`, gộp commit "Initial commit" (README tạo sẵn trên GitHub) bằng `--allow-unrelated-histories`; README của dự án được giữ nguyên.
- **Tag `v0.1.0` chưa có trên GitHub.** Lần đẩy tag từ phiên cloud bị proxy chặn (HTTP 403). Chủ dự án tự chạy trên máy mình:

  ```bash
  git tag -a v0.1.0 9838c65 -m "v0.1.0 — Vertical Slice"   # bỏ qua nếu tag đã có ở local
  git push origin v0.1.0
  ```

Không dùng `--force`. Repo không chứa token hay khóa API; nếu sau này cần, đặt trong biến môi trường và đừng commit.

## Bản chơi thử dạng artifact (claude.ai)

Game được đăng thành một artifact riêng tư trên claude.ai để chơi qua link. Môi trường đó khác bản chạy độc lập:

- **Model 3D:** artifact không phục vụ file `.glb` như file thường. 113 model được tải lên kho asset của artifact, mỗi model có một URL `/_blob/<id>`. Bản `assets/manifest.json` trên artifact trỏ tới các URL đó.
- **Đóng gói lại sau khi build:**
  - chạy `node scripts/artifact-bundle.mjs dist <uploads.json> .artifact-out/site`;
  - đăng thư mục `.artifact-out/site`;
  - nếu model đổi, tải model mới lên trước;
  - `uploads.json` là danh sách `{url, sha256}` lấy từ kết quả tải lên. Không commit file này.
- **Lưu game:** khung nhúng có thể chặn IndexedDB. Khi đó game chạy bằng bộ nhớ tạm, hiện cảnh báo, và người chơi dùng Xuất JSON rồi Dán JSON để giữ tiến trình.
- **Offline:** không có PWA hay service worker trong artifact.
- **WebGL:** máy không có WebGL thì màn hình tiêu đề bị lỗi và để trống, vì chưa có màn hình báo lỗi riêng. Nên thêm thông báo này (xem Vấn đề đã biết).

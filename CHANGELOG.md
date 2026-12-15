# Changelog

## Chưa phát hành — chạy được trong khung nhúng (artifact claude.ai)

Mục tiêu: game chạy được khi bị nhúng trong iframe sandbox (origin `null`), nơi IndexedDB, localStorage, service worker và tải file có thể bị chặn. Không thêm tính năng gameplay.

- `vite.config.ts`: `base: './'`, để bản build chạy được dưới bất kỳ đường dẫn nào.
- `src/platform/env.ts` (mới):
  - phát hiện khung nhúng;
  - truy cập localStorage và IndexedDB an toàn: trả `null` thay vì ném lỗi;
  - `exportText()` lưu file theo thứ tự ưu tiên: thẻ `<a download>` khi chạy độc lập → API `downloads` của trang chứa (nếu có) → clipboard.
- **Lưu game:** `ProbedBackend` thử IndexedDB một lần. Nếu bị từ chối, game chuyển sang bộ nhớ tạm và hiện cảnh báo rõ ràng ở màn hình tiêu đề: tiến trình mất khi tải lại trang, hãy dùng Xuất JSON.
- **Nhập bản lưu bằng cách dán JSON:** có ở màn hình tiêu đề ("Dán bản lưu") và trong Cài đặt ("Dán JSON…"). Khi không lưu file hay chép vào clipboard được, game hiện hộp văn bản để người chơi tự chép.
- **PWA:** không đăng ký service worker khi chạy trong khung nhúng. Cài đặt ghi rõ chế độ offline không khả dụng ở đó.
- **Loader:** chấp nhận `file` là URL tuyệt đối (`/_blob/…`, `https:`…), dùng cho kho asset của artifact.
- **HUD:** phím tắt bỏ qua khi đang gõ trong ô nhập liệu.
- `scripts/artifact-bundle.mjs` (mới): đóng gói bản build để đăng artifact. Script bỏ các file `.glb` và trỏ manifest tới URL `/_blob/` đã tải lên, ghép theo sha256.

Kiểm thử đã chạy:
- `tsc -b` sạch.
- `npm test` 36/36.
- `npm run assets:validate` 0 lỗi.
- Bản build lại trùng từng byte với bản đã đăng.
- Script thủ công trong iframe `sandbox="allow-scripts"` (Chromium + SwiftShader):
  - IndexedDB bị từ chối → hiện cảnh báo, chơi tiếp bằng bộ nhớ tạm;
  - vào được Thành Gió Bắc với model tải qua URL `/_blob/`: 48 lượt tải, không thiếu file;
  - dán JSON khôi phục bản lưu;
  - không có lỗi trang.

`npm run e2e` trên commit `cf58214` (Chromium headless + SwiftShader, 1180×820): **2/2 qua**, tổng 23,4 phút (vòng chơi 15,3 phút, boss 8,1 phút). Ảnh trong `screenshots/` được chụp từ lần chạy này và nén thành PNG bảng màu.

**Chưa kiểm chứng:** artifact trên Safari hay iPad thật.

## v0.1.0 — Vertical Slice (2026-12-15)

### Có gì

- **Pipeline tài nguyên:** 113 model GLB (CC0/CC-BY-4.0) được tối ưu bằng meshopt; manifest có sha256, giấy phép và ghi công; có `npm run assets:validate`.
- **Lõi gameplay:**
  - Chiến đấu theo lượt trên lưới 3×3 (tất định, event-sourced): nộ, tuyệt kỹ, 20 trạng thái, AI boss có pha.
  - 4 nghề, pet và Album, đội hình (5 trận pháp), Long Ấn, trang bị (cường hóa, ngọc, phù phép, set), nhiệm vụ, thành tựu.
  - Lưu dữ liệu: IndexedDB, 3 slot, bản sao lưu, migration, xuất/nhập JSON.
- **Đồ họa 3D:**
  - Thành Gió Bắc (khu SAFE) với chu kỳ ngày–đêm; Bình Nguyên Orc (khu COMBAT).
  - Cảnh trận đấu, hiệu ứng kỹ năng, số sát thương nổi.
  - Camera xoay 360° và zoom; joystick, chạm để đi, bàn phím; tìm đường A*.
- **Giao diện (React):**
  - Màn hình tiêu đề và slot lưu; tạo nhân vật có xem trước 3D.
  - HUD thế giới (minimap, theo dõi nhiệm vụ, tự tìm đường), HUD trận (×1/×2/×4, tự động/thủ công, bỏ qua, nhật ký), màn hình thắng/thua.
  - Hội thoại NPC và mọi bảng chức năng.
  - Asset Manager và Data Editor.
- **Âm thanh:** nhạc và hiệu ứng thủ tục bằng Web Audio.
- **PWA:** manifest, icon, service worker (chỉ ở bản build), tải sẵn tài nguyên để chơi offline.
- **Ngoài Tamer Saga cốt lõi:**
  - Phong ấn pet dư thành Ấn Thú.
  - Nông trại huấn luyện.
  - Đấu Trường luyện tập với đối thủ AI (ghi rõ không phải người chơi thật).
  - May thời trang thần thoại.

### Sửa lỗi đáng chú ý

- Chỉ số mặc định (chí mạng, chính xác, né, sát thương chí mạng) bị **cộng đôi** cho nhân vật và quái hoang. Ví dụ: chính xác hiển thị 190%, sát thương chí mạng 300%. Đã thêm `withDefaults()` và test hồi quy; Vertical Slice vẫn cân bằng với cả 4 nghề.
- Khung xem trước nhân vật bị lệch xuống dưới.
- Ảnh chân dung bị kéo giãn trong danh sách đội hình.
- Lồng `<button>` trong `<button>` ở Cửa hàng.
- Số sát thương và chữ trạng thái nổi lên liên tiếp ở cùng một chỗ bị đè lên nhau, nhất là ở tốc độ ×4. Nay chữ mới luôn xuất hiện ở dưới, còn các chữ đang bay được đẩy lên một bậc.
- Nhật ký trận ngừng tự cuộn sau 80 dòng, vì log bị cắt nên độ dài không đổi. Nay theo dõi id dòng cuối, và chỉ tự cuộn khi người chơi đang ở cuối danh sách. Test boss có kiểm tra hồi quy.
- Tự tìm đường: khi bước di chuyển của một khung hình dài hơn quãng còn lại tới điểm mốc, nhân vật được chốt vào điểm mốc. Trước đây có nguy cơ đi lố rồi dao động khi tốc độ cao hoặc FPS thấp.

### Kiểm thử đã chạy thật

| Lệnh | Kết quả | Môi trường |
|---|---|---|
| `npx tsc --noEmit -p .` | sạch | Node 22 |
| `npm test` | **36/36 xanh**, gồm Vertical Slice cho 4 nghề | Vitest 2.1.9, Node |
| `npm run assets:validate` | 113 tài nguyên, 15,6 MB, 0 lỗi | Node |
| `npx vite build` | thành công | Vite 5 |
| `npm run e2e` (`full-loop.spec.ts` + `boss.spec.ts`) | **2/2 qua** (26,7 phút: vòng chơi 17,5 phút, boss 9,1 phút) trên mã của bản phát hành | Chromium headless + SwiftShader, 1180×820 |
| PWA (script thủ công `tools/_tour_pwa*.mjs`, không commit) | service worker đăng ký được; tải lại khi offline vẫn vào màn hình tiêu đề; nút "Tải toàn bộ tài nguyên" lưu 114/114 file | `vite preview` + Chromium |

Bài E2E vòng chơi thao tác hoàn toàn qua UI và đã kiểm:
- tạo nhân vật; di chuyển bằng bàn phím, chạm mặt đất và joystick; xoay camera;
- nhận và trả nhiệm vụ qua hội thoại NPC; kéo thả pet vào đội hình;
- dịch chuyển sang khu COMBAT; chạm quái để vào trận; có tuyệt kỹ trong trận đầu; thắng và nhận thưởng;
- Album mở khóa; khiêu chiến, triệu hồi và nhận pet Sói Hoang;
- đổi trang bị; nâng kỹ năng; lưu, tải lại trang, tiếp tục với dữ liệu giữ nguyên;
- không có lỗi JavaScript nào trong suốt bài test.

Bài E2E trận boss:
- nhập bản lưu mẫu (`tests/e2e/fixtures/pre-boss.json`, tạo bằng logic game thật);
- tự tìm đường bằng mục nhiệm vụ và đánh các nhóm quái chặn đường;
- xem trọn trận boss Orc Đại Tướng (không bỏ qua) và thắng;
- kiểm tra nhật ký trận vẫn cuộn xuống cuối sau 80 dòng;
- về thành bằng nút HUD, trả nhiệm vụ, Long Ấn Hỏa mở khóa, tắt rồi bật lại qua UI;
- không có lỗi JavaScript.

Ghi chú về E2E: dưới SwiftShader, nhân vật ở Bình Nguyên Orc đi khoảng 0,7 đơn vị/giây (đo bằng script), trong khi tốc độ thiết kế là 6,5. Vì `dt` mỗi khung bị giới hạn ở 0,05 s, con số này cho thấy chỉ khoảng 2 khung hình/giây; đây là suy luận, không phải số FPS đo trực tiếp. Hàm `followTracker` chỉ báo lỗi khi nhân vật **đứng yên** quá 45 giây, thay vì dùng giới hạn thời gian cố định.

**Chưa kiểm chứng:** Safari, iPad thật, cài PWA trên iOS, FPS trên thiết bị đích. Số FPS đo được trong SwiftShader (khoảng 20 ở một số cảnh, khoảng 2 theo suy luận ở Bình Nguyên Orc) không đại diện cho iPad.

# Changelog

## Chưa phát hành — T-202: khu 3 Thung Lũng Thánh Quang chơi được (Claude)

- **Khu Thung Lũng Thánh Quang (Lv 26–35)** mở cho người chơi: `implemented: true`, vào khi đạt cấp 26 sau khi hoàn thành Q13.
  - **Bản đồ:** `VALLEY_LAYOUT` trong `src/world/layouts.ts`, dựng hoàn toàn từ asset CC0 đã có (không thêm model mới):
    - trại Thánh Kỵ Sĩ ở lối vào, Hồ Gương phía tây, ao nhỏ phía đông;
    - trại thợ mỏ và mỏ pha lê phía đông (giàn khai thác, đuốc, cụm đá thay cho pha lê vì chưa có model pha lê);
    - phế tích đền cổ phía tây bắc;
    - đường lát đá có cột đèn dẫn tới vòng đá của boss và Đền Thánh Quang (dùng `bld_church`);
    - hai vòng núi bao quanh, có chừa khoảng trống sau đền để đền không bị núi che.
  - **Quái:** 4 nhóm từ 3 loài: Tinh Linh Ánh Sáng, U Linh Hồ Gương (loài mới, model `mon_ghost` CC0 chưa từng dùng), Golem Pha Lê, và nhóm hỗn hợp ở phế tích.
  - **Boss Độc Giác Thú cấp 35** kèm Golem Pha Lê và Tinh Linh Ánh Sáng, chỉ khiêu chiến được sau khi nhận Q18:
    - kỹ năng riêng: Sừng Thánh, Xung Phong Thánh Quang (hàng ngang, 25% choáng), Hào Quang Thanh Tẩy (hồi máu và giải hiệu ứng cả phe), tuyệt kỹ Phán Quyết Lăng Kính (toàn đội, 30% câm lặng, VFX mới `prism`);
    - kịch bản boss: gọi 2 Tinh Linh Ánh Sáng ở 70% HP; thanh tẩy, lá chắn và cuồng nộ ở 35% HP;
    - **vẫn dùng model tạm:** ngựa chiến CC0 tô trắng, không có sừng (`placeholderModel: true`, T-309).
  - **NPC:** Seraphine (Thánh Kỵ Sĩ) và Hagen (Thợ Mỏ Pha Lê).
  - **Âm thanh:** nhạc nền thủ tục mới `valley` (điệu Mixolydian, nhịp chậm, không trống).
  - **Cảnh trận:** nền `crystal` ít cây, nhiều đá và núi gần.
- **Cân bằng lại các loài khu 3 theo D-015.** Dữ liệu cũ có HP gốc 1.300–2.200 (không có boss). Nay HP gốc 175–330, boss 1.500, tăng theo cấp; có bảng rơi đồ và nguyên liệu triệu hồi riêng. Golem Pha Lê dựng lá chắn cho cả phe, U Linh có tiếng than giảm công toàn đội, Tinh Linh có chớp sáng gây câm lặng.
- **Nhiệm vụ:**
  - chính Q14 Ánh Sáng Phương Bắc (cấp 26) → Q15 Thung Lũng Thánh Quang → Q16 U Linh Hồ Gương (vũ khí cấp 4) → Q17 Mỏ Pha Lê Thất Thủ (giáp, cấp 31) → Q18 Độc Giác Thú (mở Long Ấn Quang, danh hiệu "Người Thanh Tẩy Thánh Quang");
  - phụ "Pha Lê Cho Thợ Mỏ", hằng ngày "Tuần Tra Thung Lũng";
  - lời thoại cuối Q13 không còn nói khu 3 "chưa mở".
- **Vật phẩm:** vũ khí cấp 4 cho 4 nghề, Bộ Thánh Quang (4 món, cấp 26), 4 nguyên liệu mới. Nguyên liệu đang dùng lại biểu tượng chung (T-207 cho Antigravity).
- **Test:**
  - `tests/integration/playthrough.ts` có thêm `playForest`, `grindUntilReady`, `capturePet` để khu sau chơi nối tiếp khu trước;
  - `tests/integration/thung-lung-thanh-quang.test.ts` (mới): kiểm dữ liệu và bố cục, rồi chơi Q14 → Q18 bằng logic thật cho 4 nghề;
  - `tests/e2e/valley.spec.ts` (mới): chơi qua UI thật từ bản lưu `tests/e2e/fixtures/pre-unicorn.json` do test tích hợp sinh ra (`WRITE_E2E_FIXTURE=pre-unicorn`, D-016); ảnh `screenshots/25`, `27`, `28`, `29`.
- **Kết quả cân bằng trong test tích hợp** (đội hình `autoArrange`, chưa nâng kỹ năng — không phải dữ liệu người chơi thật):
  - cả 4 nghề vào thung lũng ở cấp 26, khoảng 32 trận trong thung lũng, không thua trận quái thường nào;
  - ở cấp 27, cả 4 nghề không thắng được boss (Chiến Sĩ, Pháp Sư, Xạ Thủ thua; Mục Sư hòa vì hết 30 hiệp);
  - ở cấp 31, cả 4 nghề thắng boss ngay lần đầu.

Kiểm thử đã chạy: `npm run typecheck` sạch; `npm test` 52/52; `npm run assets:validate` 0 lỗi (113 tài nguyên); `npm run build` thành công; `npm run e2e` 5/5 qua trong 31,9 phút (boss khu 1 6,5 phút, Rừng Hoa Linh 6,1 phút, vòng chơi đầy đủ 12,2 phút, Thung Lũng Thánh Quang 7,0 phút, không có WebGL). Chromium + SwiftShader — **chưa kiểm chứng trên Safari iPad thật**. Ảnh khu 1–2 không đổi nên không chụp lại vào repo.

## Chưa phát hành — T-206 & T-401 (Google Antigravity)

- **T-206 — Biểu tượng SVG riêng cho 4 nguyên liệu Rừng Hoa Linh:**
  - Vẽ 4 biểu tượng vector riêng trong `src/ui/icons.tsx`: `spore_dust` (Bột Bào Tử), `bee_stinger` (Ngòi Ong Phép), `thorn_vine` (Dây Gai Linh), `fairy_petal` (Cánh Hoa Tiên); cập nhật `src/data/items.ts`.
  - Thêm kiểm tra tự động trong `tests/data/data.test.ts` đảm bảo mọi `icon: "svg:..."` của vật phẩm đều được định nghĩa. Ảnh giao diện Túi đồ: `screenshots/33-forest-material-icons.png`.
- **T-401 — Màn hình báo lỗi khi không có WebGL & xử lý mất ngữ cảnh:**
  - Thêm `detectWebGL()`, `WebGLUnavailableError` và callback `onContextLost`/`onContextRestored` trong `src/rendering/engine.ts` (không tạo thêm ngữ cảnh WebGL phụ trên Safari).
  - Hiển thị màn hình báo lỗi tiếng Việt có hướng dẫn khắc phục (tăng tốc phần cứng, Safari iPad, tải lại trang) trong `src/ui/App.tsx`, `src/game/session.ts`, `src/main.tsx`, `src/dev/harness.ts`.
  - Hỗ trợ biến môi trường `CHROME_EXECUTABLE` trong `playwright.config.ts`.
  - Thêm `tests/unit/webgl.test.ts` (5 test) và `tests/e2e/webgl-fallback.spec.ts` (ảnh `screenshots/30-webgl-fallback.png`).
- **Đang chờ duyệt trên nhánh riêng (chưa merge `main` theo quy tắc duyệt đồ họa trong AGENTS.md):**
  - **T-402** (`feature/antigravity-t402-camera-occlusion`): `CameraOccluder` làm mờ mượt công trình/đèn/cây chắn giữa camera và nhân vật (hỗ trợ cả mesh tĩnh lẫn từng bản sao riêng lẻ của `InstancedMesh`), ảnh `screenshots/31-camera-occlusion-city.png`.
  - **T-502 đợt 1** (`feature/antigravity-t502-ipad-rendering-opt`): gộp draw call (`placements` + `scatter` + hồ sen + 16 cột đèn + 8 cột đấu trường), tắt đổ bóng núi/đồi đường chân trời, LOD actor 3 bậc theo mức đồ họa, loại bỏ cấp phát mỗi khung hình trong `SkyAndLight.apply()` và `WorldView.update()`, tỷ lệ hạt VFX theo mức đồ họa, thêm VFX Cáo Lửa & Mèo Robot theo concept (`screenshots/32-pet-vfx-farm.png`).

Kiểm thử đã chạy trên `main`:
- `npm run typecheck` sạch; `npm test` 47/47 qua; `npm run assets:validate` 0 lỗi; `npm run build` thành công.
- `npx playwright test tests/e2e/webgl-fallback.spec.ts` 1/1 qua (5,2 giây, Chromium + SwiftShader — không phải Safari/iPad).
- Chụp nghiệm thu `screenshots/30-webgl-fallback.png` và `screenshots/33-forest-material-icons.png` (đều đã nén PNG bảng màu theo D-013), 0 lỗi trang.

## Chưa phát hành — T-201: khu 2 Rừng Hoa Linh chơi được

- **Khu Rừng Hoa Linh (Lv 16–25)** mở cho người chơi: `implemented: true`, vào khi đạt cấp 16 sau Q7 như trước.
  - **Bản đồ:** `FOREST_LAYOUT` trong `src/world/layouts.ts`, dựng hoàn toàn từ asset CC0 đã có (không thêm model mới):
    - rừng rậm, đường đất nối các khu quái;
    - hồ sen và cối xay nước phía đông, ao nhỏ phía tây bắc;
    - phế tích cổ phía tây nam;
    - trại kiểm lâm giữa rừng;
    - vòng đá thiêng có đuốc ở phía bắc cho boss;
    - cổng về thành.
  - **Quái:** 4 nhóm (Nấm Tinh, Ong Phép, Cây Gai Ăn Thịt, nhóm hỗn hợp ở khoảng rừng đông bắc).
  - **Boss:** Hoa Tiên Tử cấp 25, kèm Cây Gai và Ong Phép, chỉ khiêu chiến được sau khi nhận Q13.
  - **NPC:** Elowen (Tư Tế) và Kael (Kiểm Lâm).
  - **Âm thanh:** nhạc nền thủ tục mới `forest` (điệu Lydian, nhịp chậm, không trống).
  - **Cảnh trận:** thêm cây lớn quanh sàn đấu khi `battleGround: 'forest'`.
- **Cân bằng lại 4 loài của khu.** Dữ liệu cũ (đánh dấu "Phase 3") có HP gốc 760–1.100 và boss 6.000, trong khi khu 1 là 150–300 và boss 650. Nay theo cùng công thức base + growth × (cấp − 1):
  - có bảng rơi đồ và nguyên liệu triệu hồi riêng;
  - Ong Phép có nội tại né tránh;
  - Cây Gai có phản sát thương (đã có, thêm mô tả).
  - Chưa ai có pet thuộc các loài này (khu bị khóa), nên không ảnh hưởng bản lưu cũ.
- **Boss Hoa Tiên Tử có bộ kỹ năng riêng:**
  - Cánh Hoa Phép: đánh hàng sau;
  - Dây Leo Trói Buộc: một cột, làm chậm, 20% choáng;
  - Hoa Nở Hồi Xuân: hồi máu toàn phe;
  - tuyệt kỹ Bão Phấn Hoa: đánh toàn bộ, có thể trúng độc. Hiệu ứng `pollen` mới trong `battle-view.ts`;
  - nội tại hồi 4% HP mỗi lượt;
  - script đổi pha (đã có): triệu hồi Nấm Tinh ở 75% HP, thanh tẩy và lá chắn ở 40%.
  - **Vẫn dùng model tạm** Vua Nấm (`placeholderModel`, T-309).
- **Nhiệm vụ:**
  - chuỗi chính Q9 Chuẩn Bị Lên Đường → Q10 Rừng Hoa Linh → Q11 Bầy Ong Phép → Q12 Gai Độc Trong Phế Tích → Q13 Hoa Tiên Tử Tha Hóa (mở Long Ấn Phong, danh hiệu "Người Giải Phóng Rừng Hoa");
  - nhiệm vụ phụ "Bào Tử Chữa Lành";
  - nhiệm vụ ngày "Tuần Tra Rừng Hoa Linh". Mục tiêu hạ quái lọc theo khu; tự tìm đường dùng `zone` của mục tiêu.
  - Lời thoại Q8 bỏ câu "đang được xây dựng — Phase 3".
- **Vật phẩm:**
  - 4 nguyên liệu: Bột Bào Tử, Ngòi Ong Phép, Dây Gai Linh, Cánh Hoa Tiên;
  - vũ khí cấp 3 cho Pháp Sư, Xạ Thủ, Mục Sư (Chiến Sĩ đã có Đại Kiếm Phá Quân nhưng trước đây chưa có nguồn rơi);
  - Bộ Hoa Linh (mũ, giáp, quần, giày; thưởng bộ 2 và 4 món).
- `zoneAccess`: câu báo khu bị khóa không còn nhắc "bản Vertical Slice".
- **Test:**
  - `tests/integration/playthrough.ts` tách kịch bản Phase 1 ra để dùng lại;
  - `tests/integration/rung-hoa-linh.test.ts` (mới) kiểm dữ liệu và bố cục khu, rồi chơi tiếp Q8→Q13 bằng logic thật cho cả 4 nghề: vào rừng, thu phục Nấm Tinh qua Album, nhận vũ khí cấp 3, đánh boss, lưu và tải;
  - kiểm thêm rằng ở cấp 16 thì thua boss;
  - `tests/e2e/forest.spec.ts` (mới) chơi qua UI thật, từ bản lưu `tests/e2e/fixtures/pre-fairy.json` do chính test tích hợp sinh ra (`WRITE_E2E_FIXTURE=1`).

Kiểm thử đã chạy:
- `npm run typecheck` sạch.
- `npm test` 41/41.
- `npm run assets:validate` 0 lỗi.
- `npm run build` thành công.
- `npm run e2e` 3/3 qua, tổng 33,1 phút (Chromium headless + SwiftShader, 1180×820):
  - boss khu 1: 8,6 phút;
  - Rừng Hoa Linh: 7,9 phút. Vào cảnh rừng, có 2 NPC và các nhóm quái; tự tìm đường tới vòng đá; thắng Hoa Tiên Tử ở hiệp 16; không có lỗi trang;
  - vòng chơi khu 1: 16,6 phút.
- Ảnh `screenshots/01`–`12` được chụp lại trong lần chạy này. Ảnh `20`, `22`, `23`, `24` là ảnh mới của khu 2. Tất cả đã nén thành PNG bảng màu.
- Chưa kiểm chứng trên Safari hay iPad thật.

Kết quả cân bằng từ test tích hợp (logic, không phải UI): cả 4 nghề vào rừng ở cấp 16, đánh khoảng 30 trận trong rừng, thắng boss cấp 25 ở lần thử đầu khi đạt cấp 21. Ba nghề thắng sát nút (mất 3–4 trong 4 pet); Mục Sư thắng dư sức, không mất pet nào. Đội hình test do `autoArrange` xếp, người chơi thật có thể khác.

## Chưa phát hành — T-001: hệ thống phát triển hai agent (Claude Code + Google Antigravity)

Chỉ sửa tài liệu và quy trình, không đổi mã game, dữ liệu, save hay asset.

- `AGENTS.md` viết lại thành nguồn quy tắc chung duy nhất:
  - bản đồ tài liệu, lệnh kiểm thử;
  - quy trình mỗi phiên: đầu phiên đọc HANDOVER → AI_TASK_BOARD → nhận việc; cuối phiên commit, push, cập nhật bảng và HANDOVER;
  - quy tắc nhánh `feature/claude-*`, `feature/antigravity-*`, `fix/*`, `integration/*`, worktree cho việc song song, điều kiện merge `main`;
  - phân công ưu tiên giữa hai agent, yêu cầu cố định của game, quy tắc trung thực và giấy phép.
- `CLAUDE.md` chỉ trỏ về AGENTS.md, kèm mẹo riêng cho Claude Code.
- `.agents/rules/dragon-knight.md` (mới): rule `trigger: always_on` cho Antigravity, tóm tắt và trỏ về AGENTS.md.
- Tài liệu mới trong `docs/`:
  - `AI_TASK_BOARD.md`: bảng nhiệm vụ T-001…T-502 lập từ trạng thái thật của repo;
  - `DECISIONS.md`: D-001…D-014;
  - `KNOWN_ISSUES.md`: chuyển từ HANDOVER sang;
  - `ART_DIRECTION.md`: định hướng đồ họa theo concept;
  - `ASSET_PIPELINE.md`: đổi tên từ `ASSET_OVERHAUL_3D.md`, bổ sung quy trình nhập model và hợp đồng tích hợp.
- `docs/concept/`: lưu 2 ảnh concept chính thức (WebP q90).
- HANDOVER.md gọn lại theo trạng thái hiện tại; README, ROADMAP (gắn ID T-xxx), ARCHITECTURE (thêm `platform/env`) được cập nhật.

Kiểm thử đã chạy:
- `npm run typecheck` sạch.
- `npm test` 36/36.
- Kiểm tra liên kết nội bộ trong các tài liệu Markdown: 0 liên kết hỏng.
- Không chạy E2E vì không đổi mã.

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

# Quy trình asset 3D

Tài liệu này mô tả cách lấy, tối ưu và tích hợp model GLB. Chuẩn hình ảnh nằm ở [ART_DIRECTION.md](ART_DIRECTION.md).

## 1. Nguồn và giấy phép

- **Giấy phép được dùng:** CC0-1.0 và CC-BY-4.0 (CC-BY phải có attribution), hoặc asset tự tạo. Giấy phép khác chỉ được dùng khi đã ghi quyết định vào [DECISIONS.md](DECISIONS.md).
- **Nguồn đã dùng:**
  - KayKit: nhân vật, công trình, thiên nhiên. Repo GitHub chính thức.
  - Quaternius: quái, động vật. Lấy qua bản sao trên GitHub.
  - vinish.dev: rồng, CC-BY.
  - Chi tiết từng file nằm trong [scripts/asset-sources.mjs](../scripts/asset-sources.mjs) và `assets/manifest.json`.
- **Giới hạn mạng của môi trường cloud (Claude Code):** chỉ truy cập được GitHub và các kho gói (npm, PyPI…). Các trang sau bị chặn: quaternius.com, itch.io, opengameart.org, Sketchfab, VRoid Hub. Agent chạy trên máy có mạng đầy đủ (Antigravity) có thể tải từ đó, nhưng vẫn phải ghi lại URL nguồn và sha256 của file gốc.

## 2. Nhập model vào game

1. Đặt gói nguồn dưới `VENDOR_ROOT` (mặc định `/home/user`).
2. Khai báo nguồn trong `scripts/asset-sources.mjs`: `id`, `category`, `src`, tác giả, gói, `sourceUrl`, giấy phép, `tags`. Với nhân vật dùng thư viện animation chung, thêm `stripAnimations` và `animLibrary`.
3. Chạy `VENDOR_ROOT=/home/user node scripts/import-assets.mjs --only <id>`. Script dùng gltf-transform để chạy lần lượt: dedup → prune → resample → weld → meshopt (`medium`), giữ ảnh WebP. Kết quả ghi ra `assets/<category>/<id>.glb` và mục tương ứng trong `assets/manifest.json` (sha256, số tam giác, animation, nguồn, giấy phép).
4. Chạy `npm run assets:validate`. Lệnh phải báo 0 lỗi.
5. Cập nhật [CREDITS.md](../CREDITS.md). Với asset CC-BY, attribution phải xuất hiện trong game.

**Lúc chạy game:**
- `src/assets/loader.ts` chỉ tải GLB khi cần (lazy), cache theo id và clone bằng `SkeletonUtils` cho từng thực thể.
- Trường `file` trong manifest có thể là URL tuyệt đối, ví dụ `/_blob/<id>` khi chạy dạng artifact (mục 5).

## 3. Ngân sách kỹ thuật

| Loại | Tam giác (LOD0) | Texture |
|---|---|---|
| Nhân vật | 12.000–20.000 | atlas 1024×1024, dùng chung material khi được |
| Thú cưỡi | 8.000–15.000 | 1024 |
| Pet | 4.000–8.000 | 512–1024 |

**Yêu cầu chung:**
- Có skeleton, skinning, UV và vật liệu PBR (metallic-roughness).
- Có LOD1/LOD2 khi model đặt nhiều lần trong cảnh. Hiện chưa có hệ thống LOD; việc này nằm trong task board.
- Hệ trục: +Y hướng lên, gốc tọa độ ở chân. Nhân vật được chuẩn hóa về `HERO_HEIGHT = 1.9` (`src/rendering/hero-model.ts`).
- Không trượt chân khi đi hoặc chạy (tốc độ animation phải khớp tốc độ di chuyển). Không xuyên vật thể nghiêm trọng.

## 4. Hợp đồng tích hợp model mới

Phần này lấy từ mã hiện tại. Model mới chỉ cần đáp ứng các mục dưới đây là tích hợp được.

**ID và dữ liệu:**
- **Save không chứa model ID.** Save chỉ lưu id nghề, loài và thú cưỡi, nên đổi model không phá save.
- **Nhân vật:** `src/data/classes.ts → models: { male, female }`, theo các nghề `warrior`, `mage`, `ranger`, `priest`. Đề xuất đặt id `hero_<nghề>_m` và `hero_<nghề>_f`.
- **Thú cưỡi:** `src/data/mounts.ts`. Sói `mount_wolf` hiện có `modelId: 'mon_wolf'`, đổi thành `'mount_wolf'`. Ngựa giữ `'mount_horse'`. Chỉnh thêm `scale`, `seatHeight` và `anims: { idle, move }`.
- **Pet:** `src/data/species.ts`. `fire_fox` đang dùng `pet_red_fox`, đổi thành `pet_fire_fox`. `robo_cat` đang dùng `pet_cat`, đổi thành `pet_robot_cat` và bỏ `placeholderModel`. Chiều cao hiển thị nằm trong bảng `HEIGHT` cùng file.

**Animation:**
- `src/rendering/actor.ts` ánh xạ vai trò `AnimRole` sang tên clip. Các vai trò hiện có: `idle`, `walk`, `run`, `attack`, `cast`, `hit`, `death`, `victory`, `mounted`, `block`, `interact`.
- Bảng ánh xạ của nhân vật nằm ở `classAnimMap()` trong `src/rendering/hero-model.ts`; hiện dùng tên clip của KayKit. Asset Manager có thể ghi đè `clipMap` cho từng model.
- Thiếu clip nào thì actor dùng hoạt ảnh thủ tục thay thế.
- Skill1, Skill2, Ultimate, MountedRun: cần thêm vai trò mới vào `AnimRole` và luồng trận (xem task board).

**Phụ kiện và socket:**
- **Hiện tại:** vũ khí và giáp là mesh có sẵn trong model KayKit, bật/tắt theo tên (`KAYKIT_ATTACH`, loadout, `COSTUMES` trong `hero-model.ts`).
- **Model mới:** hoặc đặt tên mesh theo quy ước mới và cập nhật `KAYKIT_ATTACH`, hoặc có bone socket `hand_r` và `hand_l` để gắn GLB vũ khí riêng.
- **Người cưỡi:** vị trí tính bằng `scale * seatHeight` (`src/rendering/world-view.ts`). Muốn dùng node `RiderSocket` thì phải thêm code; việc này chưa làm.

**Nghiệm thu:**
- Chạy `npm run typecheck`, `npm test`, `npm run assets:validate`, `npm run build`, `npm run e2e`.
- Chụp 4 góc (trước, sau, hông, 3/4) bằng renderer của game.
- Kiểm tra clipping, trượt chân, vị trí người cưỡi trên yên.

## 5. Khảo sát nguồn cho đợt nâng cấp theo concept (2026-12-15, Claude)

**Kết luận: chưa tìm được nguồn đạt chuẩn trong môi trường cloud.** Chưa model nào được thay.

| Nguồn truy cập được | Giấy phép | Đánh giá (render bằng Three.js) |
|---|---|---|
| Dawn to Dusk: Anime Female Mage, Anime Female Adventurer ×2 (bản sao `a2315758011/game-assets`) | CC0 theo bản sao; chưa đối chiếu trang gốc | Bản Mage hiện trắng toàn thân, không thấy texture. Bản Adventurer có mặt kém, trang phục hở, không phải giáp fantasy. Chỉ có nữ. |
| pixiv `VRM1_Constraint_Twist_Sample` (repo `pixiv/three-vrm`) | VRM Public License 1.0 | Mặt anime đẹp, khoảng 36k tam giác, nhưng mặc áo phông và quần short. Chỉ 1 nhân vật. |
| LBG Royal Fantasy / Cyber Fantasy (VRM) | CC0 theo manifest bản sao | Bản sao chỉ có manifest, không có model. File gốc nằm trên itch.io. |
| Quaternius Animal Pack (sói, ngựa, cáo, mèo) | CC0 | Đây là model đang dùng: 490–690 tam giác, low-poly. |

**Dựng bằng script Blender:** `bpy` 4.5.3 chạy được, nhưng ghép khối bằng script không đạt chuẩn concept (giáp nhiều lớp, tóc và mặt anime, lông, đuôi lửa, panel cơ khí). Đây là việc của nghệ sĩ 3D hoặc của agent có công cụ dựng hình thật.

**Pipeline đề xuất cho đợt nâng cấp:**
1. **Nhân vật:**
   - Thân nền: Quaternius Universal Base Characters (CC0, nam/nữ, khoảng 13k tam giác).
   - Trang phục: Quaternius Modular Character Outfits – Fantasy (CC0).
   - Animation: Universal Animation Library (CC0; có bản sao trên GitHub mirror ở trên).
   - Nhược điểm: mặt theo phong cách stylized phương Tây. Muốn đúng concept anime thì phải chỉnh lại đầu, tóc và texture mặt trong Blender, hoặc dùng VRoid Studio để tạo đầu anime rồi ghép lên.
2. **Thú cưỡi và pet:**
   - Thân nền: model động vật CC0 có rig.
   - Phần thêm: giáp, yên và lông dựng như mesh thật (sculpt hoặc retopo), texture vẽ trên UV.
   - Hiệu ứng: lửa của cáo và lõi năng lượng của mèo robot làm bằng shader hoặc VFX runtime trong `src/rendering/fx.ts`.
3. **Kết quả cuối:** xuất GLB, thêm vào `asset-sources.mjs` và `import-assets.mjs`, rồi nghiệm thu theo mục 4.

**Model còn thiếu cho khu 3 Thung Lũng Thánh Quang (T-202, 2026-12-16):**
- **Độc Giác Thú (boss):** chưa có kỳ lân CC0/CC-BY trong các nguồn truy cập được. Tạm dùng `mount_horse` (Quaternius, CC0) tô trắng, `placeholderModel: true`, **không có sừng**. Không ghép sừng bằng khối primitive (D-009). Cần model kỳ lân có rig (Idle/Walk/Run/Attack/Death) hoặc sừng dựng thật gắn vào ngựa trong Blender (T-309).
- **Golem Pha Lê:** đang mượn `mon_goleling` (sinh vật có cánh) tô xanh. Cần model golem pha lê (T-309).
- **Pha lê trang trí:** chưa có prop pha lê CC0/CC-BY. Mỏ pha lê và nền trận `crystal` đang dùng cụm `rock_a`/`rock_e`. Khi có prop pha lê, thay trong `VALLEY_LAYOUT` (`src/world/layouts.ts`) và `buildArena()` (`src/rendering/battle-view.ts`).
- **U Linh Hồ Gương** dùng `mon_ghost` (Quaternius, CC0) đúng chủ đề, không phải model tạm.

## 6. Đăng bản chơi thử dạng artifact (claude.ai)

Artifact không phục vụ file `.glb` như file thường:
1. Tải model lên kho asset của artifact, mỗi file nhận một URL `/_blob/<id>`.
2. Chạy `node scripts/artifact-bundle.mjs dist <uploads.json> .artifact-out/site`. `uploads.json` là danh sách `{url, sha256}`; không commit file này. Script ghép theo sha256.
3. Đăng thư mục `.artifact-out/site`.

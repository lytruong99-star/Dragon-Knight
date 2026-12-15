# Nâng cấp 3D nhân vật, thú cưỡi và pet

Yêu cầu: thay ngoại hình 4 nghề (cả nam và nữ), 2 thú cưỡi và 2 pet theo hai bảng concept 3D chính thức (Kiếm Sĩ/Chiến Sĩ, Pháp Sư, Xạ Thủ, Mục Sư; Sói Chiến, Ngựa Chiến; Cáo Lửa, Mèo Robot).

## Trạng thái (2026-12-15)

**Chưa có asset nào trong 8 asset đạt chất lượng concept. Không file GLB nào được thêm hay thay trong game.**

| Asset đề xuất | Đang dùng trong game | Trạng thái |
|---|---|---|
| `hero_warrior` (nam/nữ) | `char_knight` (KayKit, chibi) | Chưa đạt: không có model nền hợp lệ |
| `hero_mage` (nam/nữ) | `char_mage` (KayKit, chibi) | Chưa đạt: không có model nền hợp lệ |
| `hero_archer` (nam/nữ) | `char_rogue_hooded` / `char_rogue` (KayKit) | Chưa đạt: không có model nền hợp lệ |
| `hero_priest` (nam/nữ) | `char_mage` (dùng chung với Pháp Sư) | Chưa đạt: không có model nền hợp lệ |
| `mount_wolf` | `mon_wolf` (Quaternius, 622 tam giác, chỉ có Idle/Walking) | Chưa đạt |
| `mount_horse` | `mount_horse` (Quaternius, 690 tam giác) | Chưa đạt |
| `pet_fire_fox` | `pet_red_fox` (Quaternius, 490 tam giác, 1 clip) | Chưa đạt |
| `pet_robot_cat` | `pet_cat` tô màu (`placeholderModel`) | Chưa đạt |

## Vì sao chưa làm được

### Đã có và chạy được
- Blender 4.5.3 không giao diện (`bpy` cho Python 3.11) cài và chạy được trong môi trường cloud.
- glTF, meshopt và renderer Three.js của game đều sẵn sàng.

### Nguồn model nền: những gì đã kiểm tra
Môi trường cloud chỉ cho truy cập GitHub và các kho gói (npm, PyPI…). Các trang chứa model CC0 phù hợp đều bị proxy chặn: quaternius.com, itch.io, opengameart.org, Sketchfab, VRoid Hub.

| Nguồn truy cập được | Giấy phép | Kết quả đánh giá (render bằng Three.js) |
|---|---|---|
| Dawn to Dusk Games: Anime Female Mage, Anime Female Adventurer ×2 (bản sao trên GitHub `a2315758011/game-assets`) | CC0 (theo bản sao; chưa đối chiếu trang gốc trên itch.io) | Trong lần render thử, bản Mage hiện trắng toàn thân, không thấy texture. Bản Adventurer có mặt chất lượng thấp, trang phục hở, không phải giáp hay áo choàng fantasy. Chỉ có nữ. |
| pixiv `VRM1_Constraint_Twist_Sample` (repo `pixiv/three-vrm`) | VRM Public License 1.0: cho sửa và phân phối lại, dùng thương mại; cấm dùng phản xã hội | Mặt anime đẹp, khoảng 36k tam giác, nhưng mặc áo phông và quần short, tỷ lệ khoảng 7 đầu. Chỉ có 1 nhân vật nữ. |
| LBG Royal Fantasy Pack 03 / Cyber Fantasy Pack 1 (VRM fantasy) | CC0 (theo manifest bản sao) | Bản sao chỉ có manifest và ảnh xem trước, **không có file model**. File gốc nằm trên itch.io, môi trường này không truy cập được. |
| Quaternius Animal Pack (sói, ngựa, cáo, mèo) | CC0 | Đây chính là model đang dùng. Low-poly flat-shade, 490–690 tam giác, ít clip. |

### Dựng từ đầu bằng script Blender
Concept yêu cầu:
- giáp nhiều lớp có hoa văn, áo choàng, mũ phù thủy, tóc anime, khuôn mặt anime;
- thú có giáp và lông, cáo có đuôi lửa, mèo robot có panel cơ khí.

Mức này cần nghệ sĩ 3D làm sculpt, retopology, UV và vẽ texture cho từng asset. Dựng bằng script chỉ cho ra khối hình học ghép, đúng loại kết quả mà yêu cầu đã cấm ("khối cầu, hộp, trụ ghép sơ sài"). Vì vậy không đưa vào game bất kỳ bản hạ chuẩn nào.

## Hướng mở khóa (cần chủ dự án quyết định)

1. **Mở thêm host mạng cho môi trường cloud.** Ví dụ quaternius.com, itch.io, opengameart.org.
   - Nhân vật: lấy **Quaternius Universal Base Characters** + **Modular Character Outfits – Fantasy** + **Universal Animation Library** (đều CC0). Bộ này có nam/nữ, khoảng 13k tam giác, trang phục fantasy nhiều lớp, cùng một skeleton với thư viện animation. Mặt theo phong cách stylized phương Tây, **không phải anime**, nên sẽ lệch concept ở khuôn mặt.
   - Mặt anime: có thể lấy thêm các mẫu VRoid CC0 trên OpenGameArt hoặc bộ "式神 COLLECTION" (CC0), nhưng trang phục của chúng không phải fantasy.
2. **Chủ dự án tự tạo nhân vật trong VRoid Studio** (miễn phí, Windows/Mac) bám theo concept, rồi xuất VRM. Từ đó agent làm phần còn lại:
   - giảm tam giác xuống 12–20k và tạo LOD;
   - gộp texture về atlas 1024;
   - retarget animation từ Universal Animation Library (CC0, đã có bản sao trên GitHub);
   - gắn vũ khí, tạo socket, tích hợp vào game và kiểm thử.

   Giới hạn: giáp kim loại phức tạp khó làm trong VRoid.
3. **Đặt nghệ sĩ 3D hoặc mua model có giấy phép thương mại.** Việc này phát sinh chi phí, nên agent không tự làm.
4. **Dịch vụ tạo model 3D bằng AI** (API trả phí): cần chủ dự án đồng ý chi phí và kiểm tra điều khoản giấy phép đầu ra.

## Hợp đồng tích hợp (cho người làm asset)

Phần này lấy từ mã hiện tại. Khi có model đạt chuẩn, chỉ cần đáp ứng các mục dưới đây.

### ID và dữ liệu
- **Bản lưu không chứa model ID.** Save chỉ lưu id nghề, loài và thú cưỡi, nên đổi model không phá save.
- **Nhân vật:** `src/data/classes.ts → models: { male, female }`, theo nghề `warrior`, `mage`, `ranger`, `priest`. Thêm `hero_*_m` / `hero_*_f` vào manifest rồi đổi các id này. Có thể giữ tên file `hero_warrior.glb`… và dùng biến thể giới tính trong cùng file, nhưng khi đó phải thêm code chọn mesh.
- **Thú cưỡi:** `src/data/mounts.ts`. Sói `mount_wolf` hiện có `modelId: 'mon_wolf'`; đổi thành `'mount_wolf'`. Ngựa giữ `modelId: 'mount_horse'`. Chỉnh `scale`, `seatHeight` và `anims: { idle, move }`.
- **Pet:** `src/data/species.ts`. Loài `fire_fox` dùng `modelId: 'pet_red_fox'`, đổi thành `'pet_fire_fox'`. Loài `robo_cat` dùng `modelId: 'pet_cat'`, đổi thành `'pet_robot_cat'` và bỏ `placeholderModel`. Chiều cao hiển thị nằm trong bảng `HEIGHT` (cùng file, khoảng dòng 18).

### Animation
`src/rendering/actor.ts` ánh xạ vai trò sang tên clip; Asset Manager có thể ghi đè (`clipMap`). Các vai trò:
- `idle`, `walk`, `run`, `attack`, `cast`, `hit`, `death`, `victory`, `mounted`, `block`, `interact`.

Bảng ánh xạ của nhân vật nằm ở `classAnimMap()` trong `src/rendering/hero-model.ts`; hiện dùng tên clip của KayKit. Danh sách animation yêu cầu chiếu sang vai trò như sau:
- Idle → `idle`, Walk → `walk`, Run → `run`;
- Attack → `attack`, Cast → `cast`;
- Skill1/Skill2/Ultimate: cần thêm vai trò mới trong `AnimRole` và trong luồng trận;
- Hit → `hit`, Death → `death`;
- MountedIdle/MountedRun: hiện chỉ có `mounted`;
- Celebrate → `victory`.

Thiếu clip nào thì actor dùng hoạt ảnh thủ tục thay thế.

### Phụ kiện và socket
- **Vũ khí và giáp hiện tại** là mesh có sẵn trong model KayKit, bật/tắt theo tên (`KAYKIT_ATTACH` trong `hero-model.ts`), kể cả trang bị theo loadout và trang phục thần thoại (`COSTUMES`). Model mới cần:
  - đặt tên mesh vũ khí theo quy ước mới và cập nhật `KAYKIT_ATTACH` / loadout; **hoặc**
  - có bone/socket tay (`hand_r`, `hand_l`) để gắn GLB vũ khí riêng.
- **Thú cưỡi:** vị trí người cưỡi hiện tính bằng `scale * seatHeight` (`src/rendering/world-view.ts`, dòng 551). Nếu model có node `RiderSocket`, cần thêm code đọc node này; việc đó chưa làm.

### Kỹ thuật
- **Định dạng:** glTF 2.0 / GLB, nén qua `scripts/import-assets.mjs` (meshopt, WebP), khai báo nguồn trong `scripts/asset-sources.mjs`, có `sha256` và giấy phép trong `assets/manifest.json`, ghi công trong `CREDITS.md`.
- **Tọa độ và tỷ lệ:** +Y hướng lên, gốc tọa độ ở chân. Nhân vật được chuẩn hóa về `HERO_HEIGHT = 1.9` đơn vị game.
- **Ngân sách:** nhân vật 12–20k tam giác, thú cưỡi 8–15k, pet 4–8k; texture atlas 1024.
- **Kiểm thử:**
  - `npm run typecheck`, `npm test`, `npm run assets:validate`, `npm run build`, `npm run e2e`;
  - render 4 góc (trước, sau, hông, 3/4) bằng renderer của game;
  - kiểm tra clipping, trượt chân, vị trí người cưỡi trên yên.

# Kiến trúc

## Nguyên tắc

1. **Logic game không phụ thuộc vào render.** Các thư mục `src/core`, `src/data`, `src/combat` và các module gameplay (`pets`, `album`, `formation`, `quests`…) không import Three.js hay React. Nhờ vậy chúng chạy được trong Vitest (Node) và sau này có thể chạy trên máy chủ (multiplayer, chống gian lận).
2. **Dữ liệu là nguồn sự thật.** Nghề, kỹ năng, loài, vật phẩm, nhiệm vụ, khu vực, NPC, thú cưỡi và Long Ấn đều nằm trong `src/data/*.ts`. Khi khởi động, dữ liệu được kiểm tra bằng zod (`src/data/schema.ts` → `buildDb`). Data Editor ghi đè dữ liệu nhưng phải qua cùng bước kiểm tra này.
3. **Trận đấu là event-sourced và tất định.** `Battle` (`src/combat/engine.ts`) nhận một `BattleSetup` cùng seed RNG (mulberry32) và trả ra danh sách sự kiện. `BattleView` chỉ phát lại các sự kiện đó thành hoạt cảnh. Nút "Bỏ qua" chạy engine tới cuối, nên kết quả luôn giống hệt khi xem hết hoạt cảnh.
4. **Save là một object JSON thuần (`SaveData`).** Mọi hành động gameplay đều là hàm `(save, …) => string | null`: trả về `null` nếu thành công, hoặc chuỗi lỗi tiếng Việt nếu thất bại. Các hàm này không có side-effect nào khác ngoài việc sửa `save`.

## Các lớp

```
src/
  core/         rng (mulberry32, có state), stats (StatBlock, withDefaults, addStats), bonus, events
  data/         dữ liệu + schema zod + DB (Map tra cứu) + overrides-store (Data Editor)
  combat/       types, engine (Battle: lượt theo tốc độ, nộ, trạng thái, AI), builder (save → BattleSetup)
  bosses/       kịch bản boss (pha, triệu hồi, hồi máu theo ngưỡng HP)
  characters/   hero: chỉ số tổng, trang bị, kỹ năng
  pets/ album/ formation/ emblems/ equipment/ inventory/ progression/ quests/
  world/        zones (SAFE/COMBAT, quyền vào khu, kiểm tra trước trận), layouts (bố cục cảnh), nav (lưới A*)
  persistence/  schema SaveData + SaveManager (IndexedDB / Memory backend, slot, bản sao lưu, migrate, export/import)
  game/         rewards (áp kết quả trận), actions (cửa hàng/lò rèn/kho/pet/nông trại/thời trang),
                arena (đấu trường AI), session (GameSession — điều phối toàn bộ phía client)
  assets/       manifest, loader GLTF + meshopt, cache, override từ Asset Manager (IndexedDB "tllv-assets")
  rendering/    engine (WebGLRenderer, vòng lặp, chất lượng đồ họa), world-view, battle-view, preview-view,
                actor (model + AnimationMixer + thư viện animation dùng chung), camera, sky, ground (terrain + mask),
                fx (hạt, cột sáng, vòng xung kích), overlay (bảng tên DOM), thumbnails (ảnh 3D thu nhỏ)
  audio/        AudioManager: nhạc nền thủ tục (sequencer + reverb) và 27 hiệu ứng âm thanh, tổng hợp bằng Web Audio
  platform/     pwa (đăng ký service worker, tải sẵn tài nguyên để chơi offline),
                env (phát hiện khung nhúng sandbox, truy cập storage an toàn, exportText)
  ui/           React: App, screens (Title, Create, Loading, Result, NpcDialog…), hud (World/Battle, Minimap, Joystick),
                panels (tất cả bảng), common.tsx (Panel, Btn, ItemSlot…), icons.tsx (biểu tượng SVG tự vẽ), styles.css
  dev/          harness cho cảnh thử nghiệm
```

## Luồng runtime

```
main.tsx ─▶ applyStoredDataOverrides() ─▶ boot() ─▶ <App/>
<App/> giữ một <canvas> cố định ─▶ session.attach(stage, canvas) ─▶ Engine (một WebGLRenderer duy nhất)
React đọc state qua useSyncExternalStore(session.subscribe, session.getVersion); session.bump() để vẽ lại

Thế giới:   session.enterZone() ─▶ WorldView.load() (tải xong mới gắn vào engine) ─▶ engine.setView(world)
Vào trận:   world.setActive(false) (giữ nguyên cảnh, tắt input) ─▶ BattleView ─▶ engine.swapView(battle)
Hết trận:   Battle.winner ─▶ applyBattleResult(save, …) ─▶ ResultScreen ─▶ dispose battle ─▶ swapView(world)
Mọi thay đổi: session.afterChange() ─▶ kiểm tra thành tựu + nhiệm vụ sẵn sàng ─▶ refreshWorld() ─▶ scheduleSave()
```

- **Một renderer cho toàn game.** iOS Safari giới hạn số WebGL context, nên game chỉ dùng một context. Ảnh thu nhỏ (`thumbnails.ts`) và khung xem trước của Asset Manager dùng một renderer nhỏ riêng, tạo khi cần và không render liên tục.
- **SAFE/COMBAT.** `canStartBattle(zoneId, kind)` từ chối trận hoang dã hoặc boss trong khu SAFE. WorldView của khu SAFE không tạo quái. Đấu Trường và khiêu chiến Album là trận dàn dựng, được phép ở khu SAFE: không cho EXP, không rơi đồ, và thưởng Đấu Trường có giới hạn mỗi ngày.
- **Âm thanh** chỉ mở khóa sau thao tác đầu tiên của người dùng (yêu cầu của iOS).

## Dữ liệu và tài nguyên

- `assets/manifest.json`: mỗi model có id, file, nguồn, tác giả, giấy phép, ghi công, sha256, số tam giác và danh sách animation. Kiểm tra bằng `npm run assets:validate`.
- Model nhân vật dùng chung thư viện animation (`animLibrary`) của rig KayKit. Model quái dùng animation đi kèm.
- `scripts/import-assets.mjs` là pipeline nhập model (gltf-transform: dedup, prune, resample, weld, meshopt). Pipeline này cần các gói nguồn đặt ở `VENDOR_ROOT`.
- Asset Manager ghi đè scale, xoay, độ cao, hoặc thay hẳn file GLB. Override lưu ở `localStorage['tllv.assetOverrides.v1']`, file GLB tải lên lưu trong IndexedDB `tllv-assets`. Override được xuất/nhập dưới dạng JSON.

## Lưu dữ liệu

- IndexedDB `tllv-saves`: 3 slot. Mỗi lần ghi, bản cũ được giữ lại làm backup trước khi ghi đè.
- `schemaVersion` cùng `migrate()` đảm bảo save cũ vẫn nạp được. Các trường tùy chọn mới (`arena`, `trackedQuest`) không cần migration.
- RNG của phiên chơi lưu vào `save.rngSeed`, nên tải lại trang không thể "quay lại" kết quả ngẫu nhiên.

## Hướng tới multiplayer (chưa triển khai)

- Logic thuần và tất định (engine, rewards, actions) có thể chạy ở máy chủ để xác thực.
- `GameSession` là ranh giới client. Nên thêm một lớp `Transport` để gửi hành động lên máy chủ thay vì sửa `save` cục bộ.
- Hiện **không có** mã mạng, không có người chơi giả và không có máy chủ giả.

## Kiểm thử

- `tests/unit`, `tests/data`, `tests/integration` chạy bằng Vitest (Node, fake-indexeddb).
- `tests/integration/vertical-slice.test.ts` chơi toàn bộ Phase 1 cho cả 4 nghề bằng logic thật.
- `tests/e2e/*.spec.ts` chạy bằng Playwright, thao tác qua UI. Test chỉ **đọc** state qua `window.__session` để kiểm chứng, không dùng nó để gian lận tiến trình. Ngoại lệ: `engageMonster` có thể gọi `world.goTo()` để đến gần quái (tương đương chạm mặt đất).

# Bảng nhiệm vụ chung (Claude Code ⇄ Antigravity)

Quy trình nhận việc và bàn giao nằm trong [AGENTS.md](../AGENTS.md).

**Trạng thái:** `TODO` chưa ai nhận · `DOING` đang làm (không sửa phạm vi file của việc này) · `REVIEW` chờ duyệt hoặc merge · `DONE` đã vào `main` · `BLOCKED` vướng (ghi lý do).

**Nhóm ID:** T-0xx quy trình · T-1xx hệ thống gameplay · T-2xx bản đồ/khu · T-3xx model 3D · T-4xx UI/camera/cảm ứng · T-5xx hiệu năng/thiết bị.

Phạm vi file chỉ là dự kiến. Muốn sửa ngoài phạm vi thì ghi thêm vào dòng của nhiệm vụ.

| ID | Việc | Ưu tiên agent | Agent | Nhánh | Phạm vi file dự kiến | Trạng thái | Commit / ghi chú |
|---|---|---|---|---|---|---|---|
| T-001 | Thiết lập phát triển hai agent: tài liệu chung, rules Antigravity, quy trình Git, lưu concept | Claude | Claude | `feature/claude-t001-dual-agent-setup` | `AGENTS.md`, `CLAUDE.md`, `HANDOVER.md`, `ROADMAP.md`, `README.md`, `ARCHITECTURE.md`, `.agents/rules/`, `docs/*` | DONE | `f1add0f`, merge vào `main` ở `f44a7b7` |
| T-002 | Đẩy tag `v0.1.0` lên GitHub | Chủ dự án | — | — | — | BLOCKED | Proxy cloud chặn đẩy tag (403). Lệnh nằm trong HANDOVER. Nhánh `release/v0.1.0` = `9838c65` |
| T-101 | Thêm vai trò animation `skill1`, `skill2`, `ultimate`, `mountedRun` vào `AnimRole` và luồng trận (dùng clip riêng khi model có, nếu không thì quay về `cast`/`attack`) | Claude | — | — | `src/rendering/actor.ts`, `hero-model.ts`, `battle-view.ts`, `src/combat/types.ts` | TODO | Chuẩn bị cho model mới (T-301…) |
| T-102 | Điều kiện triệu hồi bằng Long Ấn cho loài cấp cao (theo REFERENCE_RESEARCH A4) | Claude | — | — | `src/album/`, `src/data/species.ts`, `src/data/emblems.ts`, test | TODO | |
| T-103 | Hỗ trợ node `RiderSocket` trong model thú cưỡi (khi không có thì dùng `seatHeight`) | Claude | — | — | `src/rendering/world-view.ts`, `src/data/mounts.ts`, `schema.ts` | TODO | |
| T-104 | Phong ấn nâng cao: nhiều ô Ấn Thú theo cấp pet (REFERENCE_RESEARCH A9) | Claude | — | — | `src/pets/`, `src/data/config.ts`, save migration nếu cần | TODO | |
| T-201 | Mở khóa khu 2 **Rừng Hoa Linh**: nhóm quái, bố cục rừng từ asset có sẵn, nhiệm vụ chính, boss Hoa Tiên Tử, test | Claude | Claude | `feature/claude-t201-rung-hoa-linh` | `src/data/{zones,quests,npcs,species,items,skills}.ts`, `src/world/layouts.ts`, `src/audio/audio.ts`, `src/rendering/battle-view.ts`, `tests/` | DONE | `2b6ed2f`, đã merge vào `main`. Xem CHANGELOG. Boss vẫn dùng model tạm (T-309) |
| T-202 | Khu 3 Thung Lũng Thánh Quang (boss Độc Giác Thú) | Claude + Antigravity | — | — | như T-201 | BLOCKED | Chưa có model kỳ lân CC0/CC-BY. Phần dữ liệu và bố cục có thể làm trước theo mẫu T-201 |
| T-203 | Khu 4 Sa Mạc Vĩnh Hằng (boss Xác Ướp Vương) | Claude + Antigravity | — | — | như T-201 | TODO | Boss đang dùng model tạm |
| T-204 | Khu 5 Đền Thờ Xà Nữ (boss Medusa) | Claude + Antigravity | — | — | như T-201 | TODO | Boss đang dùng model tạm |
| T-205 | Khu 6 Long Vực Hắc Ám (boss Bahamut) | Claude + Antigravity | — | — | như T-201 | TODO | Đã có model rồng CC-BY |
| T-206 | Biểu tượng SVG riêng cho 4 nguyên liệu Rừng Hoa Linh (đang dùng lại gel/fang/horn/feather) | Antigravity | Antigravity | `feature/antigravity-t206-forest-material-icons` | `src/ui/icons.tsx`, `src/data/items.ts`, `tests/data/data.test.ts` | DONE | `2a1cf02`, đã merge vào `main`; ảnh `screenshots/33-forest-material-icons.png` |
| T-301 | Model Chiến Sĩ nam và nữ theo concept | Antigravity | — | — | `assets/characters/`, `scripts/asset-sources.mjs`, `src/data/classes.ts` | TODO | Xem ASSET_PIPELINE mục 4–5. Quaternius Standard miễn phí chỉ có Peasant/Ranger (không có giáp tấm/pháp sư/mục sư, mặt phương Tây); cần nghệ sĩ 3D hoặc Blender/VRoid ngoài sandbox |
| T-302 | Model Pháp Sư nam và nữ theo concept | Antigravity | — | — | như T-301 | TODO | |
| T-303 | Model Xạ Thủ nam và nữ theo concept | Antigravity | — | — | như T-301 | TODO | |
| T-304 | Model Mục Sư nam và nữ theo concept (hiện dùng chung với Pháp Sư) | Antigravity | — | — | như T-301 | TODO | |
| T-305 | Model Sói Chiến (thú cưỡi, có giáp) | Antigravity | — | — | `assets/mounts/`, `src/data/mounts.ts` | TODO | Đổi `modelId` từ `mon_wolf` sang `mount_wolf` |
| T-306 | Model Chiến Mã | Antigravity | — | — | `assets/mounts/`, `src/data/mounts.ts` | TODO | |
| T-307 | Model Cáo Lửa (pet, VFX lửa ở đuôi và tai) | Antigravity | — | — | `assets/pets/`, `src/data/species.ts`, `src/rendering/fx.ts` | TODO | Phần VFX lửa đuôi/tai đã có sẵn trên nhánh T-502 (`9a72de4`); phần model 3D mới chờ T-307 |
| T-308 | Model Mèo Robot (pet, mắt và lõi phát sáng) | Antigravity | — | — | `assets/pets/`, `src/data/species.ts` | TODO | Phần VFX mắt/lõi xanh dương đã có sẵn trên nhánh T-502 (`9a72de4`); phần model 3D mới + bỏ `placeholderModel` chờ T-308 |
| T-309 | Thay model tạm của boss và loài: flower_fairy, crystal_golem, desert_spider, mummy_king, medusa | Antigravity | — | — | `assets/`, `src/data/species.ts` | TODO | |
| T-310 | Model cho 3 thú cưỡi chưa mở bán: tiger, snowbear, holy_dragon | Antigravity | — | — | `assets/mounts/`, `src/data/mounts.ts` | TODO | |
| T-401 | Màn hình báo lỗi khi không có WebGL (thay cho màn hình tối) | Antigravity | Antigravity | `feature/antigravity-t401-webgl-fallback` | `src/main.tsx`, `src/ui/App.tsx`, `src/ui/styles.css`, `src/rendering/engine.ts`, `src/game/session.ts`, `src/dev/harness.ts`, `tests/` | DONE | `a46fcb7`, đã merge vào `main`; E2E `webgl-fallback.spec.ts` qua + ảnh `screenshots/30-webgl-fallback.png` |
| T-402 | Làm mờ vật che giữa camera và nhân vật | Antigravity | Antigravity | `feature/antigravity-t402-camera-occlusion` | `src/rendering/camera.ts`, `src/rendering/world-view.ts`, `tests/unit/camera-occlusion.test.ts`, `screenshots/31-camera-occlusion-city.png` | REVIEW | `977b02a`: `CameraOccluder` cho mesh tĩnh & từng bản sao `InstancedMesh`; ảnh trực tiếp trong Thành Gió Bắc, chờ chủ dự án duyệt trước khi merge `main` |
| T-501 | Đo trên iPad Air M3 Safari thật: FPS, bộ nhớ, thời gian tải, cảm ứng, PWA | Chủ dự án hoặc agent có thiết bị | — | — | `CHANGELOG.md`, `docs/KNOWN_ISSUES.md` | TODO | Không công bố số đo khi chưa đo |
| T-502 | LOD, gộp draw call, nén texture KTX2 | Antigravity | Antigravity | `feature/antigravity-t502-ipad-rendering-opt` | `src/rendering/{instancing,props,sky,fx,hero-model,world-view}.ts`, `tests/unit/rendering-opt.test.ts`, `screenshots/32-pet-vfx-farm.png` | REVIEW | `9a72de4` (đợt 1, chờ duyệt): Thành Gió Bắc 205→180 draw calls (171→124 geometries), Rừng Hoa Linh 147→111 draw calls (−24,5%), 327k→291k tris; LOD actor 3 bậc, zero-GC update, FX theo mức đồ họa + VFX Cáo Lửa & Mèo Robot. Đợt 2 (KTX2) cần `toktx` |
| T-311 | Kiểm tra kết nối Hugging Face và chuẩn bị tạo GLB từ concept | Antigravity | Antigravity | `feature/antigravity-t311-hf-asset-factory` | `scripts/hf_asset_probe.py`, `scripts/hf_generate_glb.py`, `scripts/blender_process_hero.py`, `docs/HF_ASSET_FACTORY.md`, `docs/DECISIONS.md`, `scripts/asset-sources.mjs`, `scripts/validate-manifest.mjs`, `assets/characters/hero_warrior_m.glb`, `assets/manifest.json`, `CREDITS.md`, `src/ui/screens/Credits.tsx`, `src/dev/harness.ts`, `src/main.tsx`, `screenshots/34..39` | REVIEW | `cb46205`: sinh thử thành công anonymous qua `suvadityamuk/trellis2-cuda` (`TRELLIS.2-4B` MIT) → `hero_warrior_m.glb` (833 KB, 15.989 tris, 23 xương, 11 clip, WebP 1024); D-017; `typecheck` sạch, `47/47` test qua, `assets:validate` OK, `build` OK, ảnh `34..39`. **Chưa thay `char_knight`**, chờ chủ dự án duyệt |

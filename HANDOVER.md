# Bàn giao

Đây là trạng thái mới nhất cho agent hoặc người tiếp theo (Claude Code, Google Antigravity…).
- Quy tắc chung: [AGENTS.md](AGENTS.md).
- Việc cần làm: [docs/AI_TASK_BOARD.md](docs/AI_TASK_BOARD.md).
- Lỗi và giới hạn: [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md).

Agent nào kết thúc phiên thì sửa mục **Phiên gần nhất** và **Việc tiếp theo**. Đừng viết thêm nhật ký dài vào đây; lịch sử thay đổi ghi trong [CHANGELOG.md](CHANGELOG.md).

## Trạng thái hiện tại

- **Chơi được:**
  - tạo nhân vật (4 nghề, chọn giới tính) → Thành Gió Bắc (khu an toàn) → Bình Nguyên Orc (khu chiến đấu 1, boss Orc Đại Tướng) → **Rừng Hoa Linh (khu chiến đấu 2, Lv 16–25, boss Hoa Tiên Tử)**;
  - pet, thú cưỡi, trang bị, nhiệm vụ Q1–Q13, lưu và tải.
- **Khu chiến đấu 3–6** đã có dữ liệu loài và script boss nhưng chưa có bản đồ (T-202…T-205). Chỉ số loài của các khu này còn lệch thang và phải cân bằng lại (xem KNOWN_ISSUES, D-015).
- **Đồ họa:**
  - nhân vật đang dùng model chibi KayKit CC0 tạm thời; model nữ dùng chung với nam, Mục Sư dùng chung với Pháp Sư;
  - boss Hoa Tiên Tử mượn model Vua Nấm;
  - các model theo concept (T-301…T-309) chưa có. Xem [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md) và [docs/ASSET_PIPELINE.md](docs/ASSET_PIPELINE.md).
- **Chưa kiểm chứng:** Safari và iPad thật, PWA trên iOS, FPS trên thiết bị đích (T-501).

## Phiên gần nhất

**Google Antigravity: hoàn tất thử nghiệm T-311 (REVIEW — chờ chủ dự án duyệt ảnh chụp) trên nhánh `feature/antigravity-t311-hf-asset-factory`; trước đó hoàn tất T-206 (DONE), T-401 (DONE), T-402 (REVIEW), T-502 đợt 1 (REVIEW).**

- **T-311 (tiếp quản từ ChatGPT `2b23d65`, commit `cb46205`):**
  - mở rộng `scripts/hf_asset_probe.py` và thêm `scripts/hf_generate_glb.py` tự phát hiện workflow Gradio + ghi metadata provenance;
  - thử anonymous `microsoft/TRELLIS.2`, `cpuai/TRELLIS-2`, `trellis-community/TRELLIS` đều chạm hạn mức ZeroGPU ẩn danh; chạy thành công **anonymous 1 lần gọi** qua `suvadityamuk/trellis2-cuda` (`microsoft/TRELLIS.2-4B` MIT + port CUDA C++ Apache-2.0);
  - cài Blender 4.0.2 + viết `scripts/blender_process_hero.py`: cô lập cụm mesh đầy đủ tay khỏi artifact wrap `posY`, chuẩn hóa `1.85m`, decimate `52.818 → 15.989` tris, dựng `23` xương tương thích KayKit (có `handslot.l/r`), skinning + cách ly gót giày/áo choàng, retarget & bake `11` clip Chiến Sĩ từ `anim_kaykit_rig_medium.glb`;
  - thêm **D-017** (`docs/DECISIONS.md`) cho phép `MIT` có attribution bắt buộc, cập nhật `validate-manifest.mjs`, `asset-sources.mjs`, `CREDITS.md`, `src/ui/screens/Credits.tsx`, nhập `assets/characters/hero_warrior_m.glb` (`853.088` bytes, meshopt + `2× 1024×1024 WebP`);
  - thêm `runPreviewHarness` (`/?harness=preview`) và `?model=` trong `src/dev/harness.ts` & `src/main.tsx`; chụp và nén palette PNG (D-013) từ renderer thật của game: `screenshots/34-t311-warrior-front.png` … `39-t311-warrior-world.png` (`0` lỗi console/page);
  - **chưa thay `char_knight` trong `src/data/classes.ts`** (giữ an toàn cho game; xem đánh giá trung thực mặt/gáy/áo choàng ở [docs/HF_ASSET_FACTORY.md](docs/HF_ASSET_FACTORY.md));
  - **kiểm thử trên nhánh `feature/antigravity-t311-hf-asset-factory`:** `npm run typecheck` sạch; `npm test` `47/47` qua; `npm run assets:validate` `0` lỗi (`114` tài nguyên, `16,4 MB`); `npm run build` thành công.
- **T-206**, nhánh `feature/antigravity-t206-forest-material-icons` (`2a1cf02`), đã merge `--no-ff` vào `main`:
  - vẽ 4 biểu tượng SVG riêng cho nguyên liệu Rừng Hoa Linh (`spore_dust`, `bee_stinger`, `thorn_vine`, `fairy_petal`) trong `src/ui/icons.tsx` và gắn vào `src/data/items.ts`;
  - thêm test tự động trong `tests/data/data.test.ts` kiểm tra mọi `svg:` trong dữ liệu vật phẩm đều có định nghĩa tương ứng; ảnh nghiệm thu `screenshots/33-forest-material-icons.png`.
- **T-401**, nhánh `feature/antigravity-t401-webgl-fallback` (`a46fcb7`), đã merge `--no-ff` vào `main`:
  - thêm `detectWebGL()`, `WebGLUnavailableError` và callback `onContextLost`/`onContextRestored` trong `src/rendering/engine.ts`;
  - hiển thị màn hình báo lỗi tiếng Việt có hướng dẫn khắc phục (Safari iPad / tăng tốc phần cứng / nút tải lại) trong `src/ui/App.tsx`, `src/game/session.ts`, `src/main.tsx`, `src/dev/harness.ts`;
  - thêm `tests/unit/webgl.test.ts` (5 test) và `tests/e2e/webgl-fallback.spec.ts` (qua trong 5,2 giây, ảnh `screenshots/30-webgl-fallback.png`); hỗ trợ `CHROME_EXECUTABLE` trong `playwright.config.ts`.
- **T-402 (REVIEW — chờ chủ dự án duyệt đồ họa trước khi merge `main`)**, nhánh `feature/antigravity-t402-camera-occlusion` (`977b02a`):
  - thêm `CameraOccluder` trong `src/rendering/camera.ts` và tích hợp vào `WorldView`: làm mờ mượt nhà cửa, tường, cột đèn, cổng, cây chắn giữa camera và nhân vật (cả mesh tĩnh lẫn từng bản sao riêng lẻ của `InstancedMesh` mà không làm mờ các cây/nhà khác);
  - loại bỏ cấp phát `Vector3` mỗi khung hình trong `FollowCamera.update()`;
  - `tests/unit/camera-occlusion.test.ts` (2/2 qua), ảnh chụp trực tiếp trong Thành Gió Bắc: `screenshots/31-camera-occlusion-city.png`.
- **T-502 đợt 1 (REVIEW — chờ chủ dự án duyệt đồ họa trước khi merge `main`)**, nhánh `feature/antigravity-t502-ipad-rendering-opt` (`9a72de4`):
  - gộp draw call toàn cảnh (`placements` + `scatter` + hồ sen gộp 1 `InstancedMesh`/asset, gộp 16 cột đèn thành 3 `InstancedMesh` qua `lampPosts()`, gộp 8 cột đấu trường thành 1 `InstancedMesh`, tắt `castShadow` cho núi/đồi đường chân trời và lá sen);
  - LOD khoảng cách 3 bậc cho NPC/decor/quái theo mức đồ họa, loại bỏ cấp phát mỗi khung hình trong `SkyAndLight.apply()` và `WorldView.update()`, giải phóng geometry/material đạo cụ thủ tục trong `WorldView.dispose()`, tỷ lệ hạt VFX theo mức đồ họa (`setFxQuality`);
  - thêm VFX theo concept cho Cáo Lửa (lửa đuôi + chóp tai) và Mèo Robot (mắt + lõi năng lượng xanh dương + hạt quay) neo theo `Box3` thật của model (`screenshots/32-pet-vfx-farm.png`);
  - **Đo trực tiếp trên `/?harness=world` (Chromium + SwiftShader, mức High — KHÔNG công bố làm FPS iPad):**
    - Thành Gió Bắc: `drawCalls` 205 → 180 (−12,2%), `geometries` 171 → 124 (−27,5%);
    - Rừng Hoa Linh: `drawCalls` 147 → 111 (−24,5%), `triangles` 327.205 → 290.823 (−11,1%), `geometries` 93 → 82, `textures` 149 → 109 (−26,8%);
  - `tests/unit/rendering-opt.test.ts` (4/4 qua). Đợt 2 (nén texture KTX2) cần công cụ `toktx` chưa cài trong môi trường này.
- **Kết quả kiểm thử trên `main`:** `npm run typecheck` sạch; `npm test` 47/47 qua; `npm run assets:validate` 0 lỗi; `npm run build` thành công; `npx playwright test tests/e2e/webgl-fallback.spec.ts` 1/1 qua; ảnh chụp giao diện Túi đồ `screenshots/33-forest-material-icons.png` 0 lỗi trang. (Lưu ý: chạy `forest.spec.ts` trong cùng lệnh bị quá giới hạn 10 phút sau khi đã tới trận boss Hoa Tiên Tử; toàn bộ bộ E2E cũ chưa chạy lại trọn vẹn ở phiên này.)
- **Chưa làm:**
  - model 3D nhân vật, thú cưỡi, pet theo concept (T-301…T-310): khảo sát thêm xác nhận gói Quaternius Modular Fantasy miễn phí chỉ có Peasant/Ranger (không có giáp tấm/pháp sư/mục sư và mặt phong cách phương Tây), môi trường VM không có Blender/công cụ dựng model thủ công nên giữ nguyên quy tắc D-009 (không ghép primitive);
  - đợt 2 của T-502 (nén KTX2).

## Việc tiếp theo

1. **Chủ dự án (T-311 — ưu tiên duyệt đồ họa):**
   - xem 6 ảnh nghiệm thu của model thử nghiệm `hero_warrior_m` tại `screenshots/34-t311-warrior-front.png` … `39-t311-warrior-world.png` và đánh giá chi tiết trong [docs/HF_ASSET_FACTORY.md](docs/HF_ASSET_FACTORY.md);
   - nếu muốn cải thiện chất lượng mặt anime/tóc gáy và thử `microsoft/TRELLIS.2` bản chính chủ hoặc multi-view cho T-301…T-310: cung cấp secret `HF_TOKEN` (tài khoản miễn phí) trực tiếp trong môi trường chạy;
   - duyệt nhánh `feature/antigravity-t402-camera-occlusion` (`screenshots/31-camera-occlusion-city.png`) và `feature/antigravity-t502-ipad-rendering-opt` (`screenshots/32-pet-vfx-farm.png`) để merge vào `main` (merge T-402 trước rồi rebase/merge T-502);
   - T-002 (đẩy tag `v0.1.0`) và T-501 (đo trên iPad Air M3 Safari thật).
2. **Claude Code:**
   - **T-101** (thêm `skill1`, `skill2`, `ultimate`, `mountedRun` vào `AnimRole`), **T-103** (`RiderSocket` cho thú cưỡi), hoặc **T-203 / T-205** (khu 4 Sa Mạc Vĩnh Hằng / khu 6 Long Vực Hắc Ám, cân bằng lại chỉ số loài theo D-015 trước);
   - `char_knight` và toàn bộ gameplay trên `main` chưa bị thay thế bởi `hero_warrior_m` (nhánh T-311 đang ở `REVIEW`); tránh sửa `src/rendering/camera.ts` và phần `load()`/`update()` của `src/rendering/world-view.ts` trong khi T-402 và T-502 đang chờ duyệt.

## Bắt đầu nhanh

```bash
npm install && npm run dev
npm run typecheck && npm test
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
| Thêm hoặc đổi model 3D | `scripts/asset-sources.mjs` → `node scripts/import-assets.mjs` → `src/data/*.ts` (xem docs/ASSET_PIPELINE.md) |
| Animation, gắn vũ khí, trang phục | `src/rendering/hero-model.ts` (`classAnimMap`, `KAYKIT_ATTACH`, `COSTUMES`), `actor.ts` |
| Ánh sáng, môi trường, hiệu ứng | `src/rendering/engine.ts`, `world-view.ts`, `fx.ts` |
| Thêm bảng UI | `src/ui/panels/*.tsx`, đăng ký trong `PanelHost.tsx` và `PanelId` (`src/game/session.ts`) |
| Thêm hành động người chơi | hàm thuần trong `src/game/actions.ts`, gọi qua `session.act(...)`, viết test trong `tests/unit/actions.test.ts` |
| Đổi cấu trúc save | `src/persistence/schema.ts` + `migrate()` trong `src/persistence/save.ts`, kèm test |
| Âm thanh | `src/audio/audio.ts` (`audio.sfx(name)`, `audio.music(theme)`) |

## GitHub

- **Remote:** `origin` là `https://github.com/lytruong99-star/Dragon-Knight` (repo riêng tư).
- **Nhánh:**

  | Nhánh | Trạng thái |
  |---|---|
  | `main` | nhánh ổn định |
  | `release/v0.1.0` | trỏ tới `9838c65` |
  | `feature/3d-character-overhaul` | báo cáo khảo sát asset, đã gộp vào T-001 |
  | `feature/claude-t001-dual-agent-setup` | T-001, đã merge vào `main` |
  | `feature/claude-t201-rung-hoa-linh` | T-201, đã merge vào `main` |
  | `feature/antigravity-t206-forest-material-icons` | T-206, đã merge vào `main` |
  | `feature/antigravity-t401-webgl-fallback` | T-401, đã merge vào `main` |
  | `feature/antigravity-t402-camera-occlusion` | T-402, **REVIEW** (chờ duyệt ảnh chụp) |
  | `feature/antigravity-t502-ipad-rendering-opt` | T-502 đợt 1, **REVIEW** (chờ duyệt ảnh chụp) |
  | `feature/antigravity-t311-hf-asset-factory` | T-311 (`cb46205`), **REVIEW** (đã sinh `hero_warrior_m.glb` + ảnh `34..39`, chưa thay `char_knight`) |

- **Tag `v0.1.0` chưa có trên GitHub (T-002).** Proxy của phiên cloud chặn đẩy tag. Chủ dự án tự chạy trên máy mình:

  ```bash
  git tag -a v0.1.0 9838c65 -m "v0.1.0 — Vertical Slice"   # bỏ qua nếu tag đã có ở local
  git push origin v0.1.0
  ```

Không dùng `--force`. Repo không chứa token hay khóa API; nếu sau này cần, đặt trong biến môi trường và đừng commit.

## Quy trình phát hành

1. Chạy `npm run typecheck`, `npm test`, `npm run assets:validate`, `npm run build`, `npm run e2e`.
2. Cập nhật `CHANGELOG.md` và `version` trong `package.json`.
3. Merge vào `main` theo AGENTS.md, rồi gắn tag `vX.Y.Z`.

## Bản chơi thử dạng artifact (claude.ai)

- **Link:** https://claude.ai/artifact/GwZWAxtiTM7H3e3xBi5jiP (riêng tư, của chủ dự án). Môi trường này khác bản chạy độc lập.
- **Model:** artifact không phục vụ file `.glb` như file thường. Các model được tải lên kho asset của artifact, mỗi model có URL `/_blob/<id>`, và manifest trỏ tới các URL đó.
- **Đóng gói lại sau khi build:**
  - chạy `node scripts/artifact-bundle.mjs dist <uploads.json> .artifact-out/site`;
  - đăng thư mục `.artifact-out/site`;
  - nếu model đổi, tải model mới lên trước;
  - `uploads.json` là danh sách `{url, sha256}` lấy từ kết quả tải lên. Không commit file này.
- **Lưu game:** IndexedDB có thể bị chặn. Khi đó game chạy bằng bộ nhớ tạm và người chơi dùng Xuất JSON và Dán JSON để giữ tiến trình. Không có PWA.

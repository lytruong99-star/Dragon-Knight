# Bàn giao

Đây là trạng thái mới nhất cho agent hoặc người tiếp theo (Claude Code, Google Antigravity…).
- Quy tắc chung: [AGENTS.md](AGENTS.md).
- Việc cần làm: [docs/AI_TASK_BOARD.md](docs/AI_TASK_BOARD.md).
- Lỗi và giới hạn: [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md).

Agent nào kết thúc phiên thì sửa mục **Phiên gần nhất** và **Việc tiếp theo**. Đừng viết thêm nhật ký dài vào đây; lịch sử thay đổi ghi trong [CHANGELOG.md](CHANGELOG.md).

## Trạng thái hiện tại

- **Chơi được:**
  - tạo nhân vật (4 nghề, chọn giới tính) → Thành Gió Bắc (khu an toàn) → Bình Nguyên Orc (khu chiến đấu 1, boss Orc Đại Tướng) → Rừng Hoa Linh (khu 2, Lv 16–25, boss Hoa Tiên Tử) → **Thung Lũng Thánh Quang (khu 3, Lv 26–35, boss Độc Giác Thú)**;
  - pet, thú cưỡi, trang bị, nhiệm vụ Q1–Q18, lưu và tải.
- **Khu chiến đấu 4–6** đã có dữ liệu loài và script boss nhưng chưa có bản đồ (T-203…T-205). Chỉ số loài của các khu này còn lệch thang và phải cân bằng lại (xem KNOWN_ISSUES, D-015).
- **Đồ họa:**
  - nhân vật đang dùng model chibi KayKit CC0 tạm thời; model nữ dùng chung với nam, Mục Sư dùng chung với Pháp Sư;
  - boss Hoa Tiên Tử mượn model Vua Nấm; boss Độc Giác Thú mượn model ngựa chiến tô trắng (không có sừng); Golem Pha Lê mượn model Goleling tô xanh; chưa có prop pha lê;
  - các model theo concept (T-301…T-309) chưa có. Xem [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md) và [docs/ASSET_PIPELINE.md](docs/ASSET_PIPELINE.md).
- **Chưa kiểm chứng:** Safari và iPad thật, PWA trên iOS, FPS trên thiết bị đích (T-501).

## Phiên gần nhất

**Claude Code (2026-12-16): T-202 khu 3 Thung Lũng Thánh Quang.** Chi tiết trong [CHANGELOG.md](CHANGELOG.md).

- Đầu phiên đã kéo `main` (`114ed25`, gồm T-206 và T-401 của Antigravity). Không sửa file nào trong phạm vi T-402/T-502/T-311 đang chờ duyệt (`camera.ts`, `world-view.ts`, `hero-model.ts`, `fx.ts`, `dev/harness.ts`…).
- Nhánh `feature/claude-t202-thung-lung-thanh-quang`:
  - bố cục `VALLEY_LAYOUT`, 4 nhóm quái, boss Độc Giác Thú (model tạm), NPC Seraphine và Hagen, nhiệm vụ Q14–Q18 + phụ + hằng ngày, nhạc `valley`, nền trận `crystal`, VFX `prism`;
  - cân bằng lại loài khu 3 theo D-015, thêm loài U Linh Hồ Gương (`mon_ghost` CC0);
  - vũ khí cấp 4, Bộ Thánh Quang, 4 nguyên liệu mới;
  - test tích hợp chơi nối tiếp từ khu 2 cho 4 nghề; E2E `valley.spec.ts`.
- **Kiểm thử:** typecheck sạch; `npm test` 52/52; `assets:validate` 0 lỗi; build OK; toàn bộ `npm run e2e` 5/5 qua trong 31,9 phút (boss khu 1, Rừng Hoa Linh, vòng chơi đầy đủ, Thung Lũng Thánh Quang, màn hình không có WebGL). Tất cả trên Chromium + SwiftShader, **không phải Safari/iPad**. Đã merge vào `main`.

## Việc tiếp theo

1. **Chủ dự án:**
   - duyệt ảnh chụp và merge các nhánh đồ họa của Antigravity đang `REVIEW`: `feature/antigravity-t402-camera-occlusion` (`screenshots/31-camera-occlusion-city.png`) và `feature/antigravity-t502-ipad-rendering-opt` (`screenshots/32-pet-vfx-farm.png`). Hai nhánh cùng sửa `src/rendering/world-view.ts`, nên merge T-402 trước rồi rebase/merge T-502;
   - xem ảnh khu 3 (`screenshots/25`, `27`, `28`, `29`) và quyết định có chấp nhận boss Độc Giác Thú dùng model ngựa tạm trong lúc chờ model kỳ lân không;
   - T-002 (đẩy tag `v0.1.0`) và T-501 (đo trên iPad Air M3 Safari thật);
   - quyết định nguồn model 3D cho T-301…T-310 (nghệ sĩ 3D / Blender + VRoid ngoài môi trường cloud).
2. **Claude Code:**
   - **T-203** (khu 4 Sa Mạc Vĩnh Hằng) theo đúng mẫu T-201/T-202: cân bằng lại loài theo D-015 trước, chơi nối tiếp bằng `playthrough.ts` (thêm `playValley` từ test khu 3);
   - hoặc T-101 / T-103 / T-104 khi T-402, T-502 đã merge (để tránh sửa chồng `world-view.ts`, `hero-model.ts`).
3. **Antigravity (phiên sau):**
   - T-207: biểu tượng SVG riêng cho 4 nguyên liệu khu 3 (mẫu T-206);
   - sau khi T-402 và T-502 được duyệt, hợp nhất sạch vào `main` và chạy trọn bộ `npm run e2e` (nay gồm cả `valley.spec.ts`);
   - T-309 (kỳ lân, golem pha lê, prop pha lê…) và T-301…T-310 khi có nguồn model đạt chuẩn; T-502 đợt 2 (KTX2) khi có `toktx`.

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

- **Remote:** `origin` là `https://github.com/lytruong99-star/Dragon-Knight` (đã chuyển sang công khai để bật GitHub Pages).
- **Link chơi trực tiếp (GitHub Pages):** https://lytruong99-star.github.io/Dragon-Knight/ (deploy tự động từ `main` qua `.github/workflows/deploy-pages.yml`).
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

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

**ChatGPT — T-311 (BLOCKED), trên nhánh `feature/antigravity-t311-hf-asset-factory`.** Đã thêm `scripts/hf_asset_probe.py` (80f6a7d) và [docs/HF_ASSET_FACTORY.md](docs/HF_ASSET_FACTORY.md) (223a978). Chưa chạy script trong workspace, chưa xác thực token, chưa sinh GLB, chưa thay gameplay hoặc asset. Main không đổi. Antigravity thử probe anonymous trước, hoặc dùng HF_TOKEN mới từ secret; tuyệt đối không dùng token đã lộ.


**Claude Code: T-001 (DONE) và T-201 (DONE).**

- **T-001**, nhánh `feature/claude-t001-dual-agent-setup`, đã merge vào `main` ở `f44a7b7`:
  - AGENTS.md là nguồn quy tắc chung;
  - CLAUDE.md và `.agents/rules/dragon-knight.md` trỏ về AGENTS.md;
  - tài liệu `docs/`: AI_TASK_BOARD, DECISIONS, KNOWN_ISSUES, ART_DIRECTION, ASSET_PIPELINE;
  - ảnh concept trong `docs/concept/`.
- **T-201**, nhánh `feature/claude-t201-rung-hoa-linh` (`2b6ed2f`), đã merge vào `main`: khu Rừng Hoa Linh chơi được. Chi tiết trong CHANGELOG mục T-201.
  - **Dữ liệu:** zones, layouts, quests, npcs, species, items, skills, nhạc `forest`, VFX `pollen`.
  - **Test logic:** `tests/integration/rung-hoa-linh.test.ts` chơi Q8→Q13 cho cả 4 nghề.
  - **Test giao diện:** `tests/e2e/forest.spec.ts` (ảnh `screenshots/20`, `22`, `23`, `24`; ảnh 21 chỉ có khi gặp quái dọc đường).
  - **Kết quả kiểm thử:** typecheck sạch; `npm test` 41/41; `assets:validate` 0 lỗi; `npm run build` thành công; `npm run e2e` 3/3 qua trong 33,1 phút (boss khu 1: 8,6 phút; Rừng Hoa Linh: 7,9 phút; vòng chơi khu 1: 16,6 phút). E2E chạy trên Chromium + SwiftShader, không phải Safari hay iPad.
- **Chưa làm:**
  - model 3D theo concept;
  - biểu tượng riêng cho nguyên liệu khu 2 (T-206).

## Việc tiếp theo

**T-311:** Antigravity đọc [HF_ASSET_FACTORY.md](docs/HF_ASSET_FACTORY.md), chạy probe, kiểm tra quota miễn phí và thử T-301 từ concept. Dừng nếu hết quota hoặc mạng chặn. Không merge khi chưa nghiệm thu.


1. **Antigravity: T-301…T-308**, model nhân vật, thú cưỡi và pet theo concept, làm theo [docs/ASSET_PIPELINE.md](docs/ASSET_PIPELINE.md) mục 4 và 5.
   - Bắt đầu với T-301 (Chiến Sĩ). Nó kiểm chứng toàn bộ đường ống: model nền có giấy phép → Blender → GLB → `asset-sources.mjs` → `import-assets.mjs` → `classes.ts`.
   - Nghiệm thu bằng ảnh chụp 4 góc từ game đang chạy.
   - Song song có thể làm T-309 (model nàng tiên cho Hoa Tiên Tử: đổi `modelId` và bỏ `placeholderModel` trong `species.ts`) và T-206 (biểu tượng nguyên liệu).
2. **Claude: T-203 hoặc T-205**, khu tiếp theo theo mẫu T-201:
   - layout từ asset có sẵn, nhóm quái, nhiệm vụ, test tích hợp nối tiếp `playthrough.ts`;
   - cân bằng lại chỉ số loài theo D-015 trước;
   - T-202 còn bị chặn vì thiếu model kỳ lân.
3. **Chủ dự án:** T-002 (đẩy tag) và T-501 (đo trên iPad thật).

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

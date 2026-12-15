# Bàn giao

Đây là trạng thái mới nhất cho agent hoặc người tiếp theo (Claude Code, Google Antigravity…).
- Quy tắc chung: [AGENTS.md](AGENTS.md).
- Việc cần làm: [docs/AI_TASK_BOARD.md](docs/AI_TASK_BOARD.md).
- Lỗi và giới hạn: [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md).

Agent nào kết thúc phiên thì sửa mục **Phiên gần nhất** và **Việc tiếp theo**. Đừng viết thêm nhật ký dài vào đây; lịch sử thay đổi ghi trong [CHANGELOG.md](CHANGELOG.md).

## Trạng thái hiện tại

- **Phase 1 (Vertical Slice, v0.1.0) chơi được từ đầu đến cuối:**
  - tạo nhân vật (4 nghề, chọn giới tính) → Thành Gió Bắc (khu an toàn) → Bình Nguyên Orc (khu chiến đấu 1, có boss);
  - pet, thú cưỡi, trang bị, nhiệm vụ, lưu và tải.
- **Khu chiến đấu 2–6** đã có dữ liệu loài và script boss, nhưng chưa có bản đồ chơi được (T-201…T-205).
- **Đồ họa nhân vật** đang dùng model chibi KayKit CC0 tạm thời. Model nữ dùng chung với nam, Mục Sư dùng chung model với Pháp Sư. Các model theo concept (T-301…T-308) chưa có. Xem [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md) và [docs/ASSET_PIPELINE.md](docs/ASSET_PIPELINE.md).
- **Kiểm thử đã chạy thật** (commit `cf58214` / `13e2f0d`, ghi trong CHANGELOG):
  - typecheck sạch;
  - `npm test` 36/36;
  - `assets:validate` 0 lỗi;
  - E2E 2/2 trên Chromium + SwiftShader.
- **Chưa kiểm chứng:** Safari và iPad thật, PWA trên iOS, FPS trên thiết bị đích (T-501).

## Phiên gần nhất

**Claude Code, nhánh `feature/claude-t001-dual-agent-setup`: T-001, thiết lập hệ thống phát triển hai agent.**
- **Đã làm:**
  - AGENTS.md: quy trình phiên, Git, phân công, quy tắc bắt buộc.
  - CLAUDE.md: chỉ trỏ về AGENTS.md, kèm mẹo riêng cho Claude.
  - `.agents/rules/dragon-knight.md`: rule `always_on` cho Antigravity.
  - Các tài liệu chuyên đề trong `docs/`: AI_TASK_BOARD, DECISIONS, KNOWN_ISSUES, ART_DIRECTION, ASSET_PIPELINE (đổi tên từ ASSET_OVERHAUL_3D).
  - Lưu ảnh concept vào `docs/concept/`.
- **Kiểm thử:** xem CHANGELOG mục T-001. Phiên này chỉ sửa tài liệu, không đổi mã game.
- **Chưa làm:** model 3D theo concept. Phiên trước đã kết luận môi trường cloud không đủ điều kiện; báo cáo nằm trong ASSET_PIPELINE mục 5.

## Việc tiếp theo

1. **Antigravity: T-301…T-308**, model nhân vật, thú cưỡi và pet theo concept, làm theo [docs/ASSET_PIPELINE.md](docs/ASSET_PIPELINE.md) mục 4 và 5.
   - Bắt đầu với T-301 (Chiến Sĩ). Nó kiểm chứng toàn bộ đường ống: model nền có giấy phép → Blender → GLB → `asset-sources.mjs` → `import-assets.mjs` → `classes.ts`.
   - Nghiệm thu bằng ảnh chụp 4 góc từ game đang chạy.
2. **Claude: T-201, khu Rừng Hoa Linh**, làm trên nhánh `feature/claude-t201-rung-hoa-linh`.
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
  | `feature/claude-t001-dual-agent-setup` | thiết lập hai agent |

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

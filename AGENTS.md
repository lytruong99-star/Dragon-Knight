# AGENTS.md — quy tắc bắt buộc cho mọi AI agent

Dự án được phát triển bởi hai agent: **Claude Code** và **Google Antigravity**. Codex hay agent khác cũng theo đúng file này.

**GitHub (`origin`, repo `lytruong99-star/Dragon-Knight`) là nguồn sự thật duy nhất.** Không dựa vào bộ nhớ hay lịch sử hội thoại riêng của agent. Mọi quyết định, quy chuẩn, tiến độ và việc dở dang phải được ghi vào repo.

## Bản đồ tài liệu

| File | Dùng để |
|---|---|
| [HANDOVER.md](HANDOVER.md) | Trạng thái mới nhất: nhánh, commit, việc đang làm, bước tiếp theo. **Đọc đầu tiên.** |
| [docs/AI_TASK_BOARD.md](docs/AI_TASK_BOARD.md) | Bảng nhiệm vụ chung: ID, agent phụ trách, nhánh, phạm vi file, trạng thái. |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Các lớp, module, luồng dữ liệu. |
| [GAME_DESIGN.md](GAME_DESIGN.md) | Gameplay và cơ chế chính thức. |
| [ROADMAP.md](ROADMAP.md) / [CHANGELOG.md](CHANGELOG.md) | Lộ trình / lịch sử thay đổi. |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Các quyết định kỹ thuật đã chốt. Muốn đổi thì thêm quyết định mới, không sửa âm thầm. |
| [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) | Lỗi đã biết và các giới hạn. |
| [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md) | Chuẩn đồ họa; concept nằm trong `docs/concept/`. |
| [docs/ASSET_PIPELINE.md](docs/ASSET_PIPELINE.md) | Nguồn, giấy phép, nhập và tối ưu model, hợp đồng tích hợp model. |
| [README.md](README.md), [CREDITS.md](CREDITS.md), [docs/REFERENCE_RESEARCH.md](docs/REFERENCE_RESEARCH.md) | Tổng quan, ghi công, nghiên cứu game gốc. |

## Lệnh

```bash
npm install
npm run dev               # máy chủ dev http://localhost:5173
npm run typecheck         # tsc -b (phải sạch)
npm test                  # vitest (phải xanh trước khi commit)
npm run assets:validate   # bắt buộc khi thêm hoặc sửa model trong assets/
npm run build             # tsc + vite build
npm run e2e               # Playwright (khoảng 25 phút trên SwiftShader; nên chạy nền)
```

## Quy trình mỗi phiên làm việc

**Bắt đầu phiên:**
1. Chạy `git status`. Nếu có thay đổi chưa commit mà không phải của mình: **không xóa, không reset**. Ghi vào HANDOVER rồi hỏi chủ dự án.
2. `git fetch origin`, xem các nhánh `feature/*`, `fix/*` mới và commit mới trên `main`.
3. Đọc lần lượt HANDOVER.md → docs/AI_TASK_BOARD.md → file này.
4. Chọn một nhiệm vụ trên bảng có trạng thái `TODO` và chưa ai nhận. Nhiệm vụ đang `DOING` của agent khác thì **không** đụng vào phạm vi file của nó.
5. Nhận việc: sửa dòng nhiệm vụ trên bảng (agent, nhánh, `DOING`), commit dòng đó trước, rồi làm tiếp trên nhánh của nhiệm vụ.

**Kết thúc nhiệm vụ hoặc phiên** (bắt buộc, kể cả khi làm dở):
1. Commit các thay đổi hợp lệ. Không commit file tạm, token hay dữ liệu cá nhân.
2. Push nhánh lên GitHub.
3. Cập nhật docs/AI_TASK_BOARD.md: trạng thái, commit liên quan, kết quả test.
4. Cập nhật HANDOVER.md: đã xong gì, chưa xong gì, test nào đã chạy và kết quả, commit, **việc tiếp theo có thể làm ngay**.
5. Thay đổi kiến trúc hay quy chuẩn: thêm vào docs/DECISIONS.md. Lỗi chưa sửa: ghi vào docs/KNOWN_ISSUES.md.

Agent tiếp quản phải bắt đầu được ngay mà không cần chủ dự án giải thích lại.

## Git

**Nhánh:**

| Nhánh | Ý nghĩa |
|---|---|
| `main` | Bản ổn định. Chỉ merge vào khi đã qua typecheck, test, build và (nếu đụng gameplay hoặc UI) E2E. |
| `feature/claude-<id>-<tên>` | Việc Claude đang làm. |
| `feature/antigravity-<id>-<tên>` | Việc Antigravity đang làm. |
| `fix/<id>-<tên>` | Sửa lỗi. |
| `integration/<tên>` | Thử hợp nhất nhiều nhánh trước khi vào `main`. |

**Quy tắc:**
- **Cấm:** force push, xóa nhánh của agent khác, ghi đè thay đổi chưa commit, `git reset --hard` hoặc `git checkout -- .` làm mất dữ liệu.
- **Làm song song:** mỗi agent dùng workspace hoặc `git worktree` riêng, ví dụ `git worktree add ../dk-<id> -b feature/claude-<id>-<tên> origin/main`. Hai agent không bao giờ sửa trong cùng một working tree.
- **Trước khi merge vào `main`:**
  1. `git fetch`, rồi merge `origin/main` vào nhánh của mình và tự giải quyết xung đột.
  2. Chạy lại toàn bộ test.
  3. Merge bằng `--no-ff` để giữ lịch sử.
- **Đồ họa** (model, ánh sáng, material) phải có ảnh chụp từ game đang chạy và được chủ dự án duyệt trước khi vào `main`.
- **Commit message** viết tiếng Việt, theo dạng `feat(...)`, `fix(...)`, `docs(...)`, `test(...)`, kèm ID nhiệm vụ nếu có, ví dụ `feat(world): T-201 ...`.

## Phân công ưu tiên (không độc quyền)

| Agent | Ưu tiên |
|---|---|
| Claude Code | kiến trúc, combat engine, kỹ năng, AI quái/boss, pet, thú cưỡi, trang bị, nhiệm vụ, cấp độ, kinh tế, save và migration, cân bằng, test logic |
| Antigravity | model 3D, môi trường và bản đồ, texture, material, ánh sáng, animation, VFX, camera, UI/UX, cảm ứng, tối ưu rendering |

Cả hai agent đều phải tiếp quản được toàn bộ codebase. Không bắt buộc hai agent chạy cùng lúc; quy trình trên dùng được cho cả làm luân phiên lẫn song song.

## Yêu cầu cố định về game

- **Thể loại:** RPG 3D offline, lấy cảm hứng tinh thần từ Hiệp Sĩ Rồng / Tamer Saga.
- **Thế giới:** 1 thành chính an toàn (không có quái) + 6 bản đồ chiến đấu; mỗi bản đồ có boss và các nhóm quái riêng.
- **Nghề và giới tính:** 4 nghề (Chiến Sĩ, Pháp Sư, Xạ Thủ, Mục Sư), chọn được giới tính.
- **Chiến đấu:** pet chiến đấu, thú cưỡi, chiến thuật theo lượt.
- **Điều khiển:** camera 3D xoay 360°, cảm ứng thân thiện với iPad.
- **Công nghệ:** TypeScript, React, Three.js (WebGL2), Vite, GLB và hệ thống lưu hiện có. **Không chuyển sang Unity hay Unreal.** Không viết lại từ đầu khi kiến trúc hiện tại vẫn đáp ứng.

## Quy tắc bắt buộc

1. **Trung thực.**
   - Không ghi là đã chạy test, đã tải asset hay đã kiểm chứng trên Safari/iPad nếu thực tế chưa làm.
   - Không công bố số FPS chưa đo trực tiếp trên thiết bị đó.
   - E2E hiện chạy trên Chromium + SwiftShader, **không phải** Safari iPad.
   - Nghiệm thu đồ họa bằng ảnh chụp hoặc video từ game đang chạy, không dùng ảnh AI hay ảnh concept thay thế.
   - Không báo hoàn thành khi chưa có sản phẩm thật và kết quả test.
2. **Không giả lập online.**
   - Không thêm người chơi giả, máy chủ giả hay danh sách bạn bè giả.
   - Tính năng cần server phải ghi rõ "cần máy chủ".
3. **Giấy phép.**
   - Chỉ dùng asset CC0 hoặc CC-BY-4.0, hoặc asset tự tạo. Muốn dùng giấy phép khác (ví dụ VRM Public License) thì phải ghi quyết định vào DECISIONS trước.
   - Ghi nguồn, tác giả, giấy phép và attribution vào `assets/manifest.json`, rồi chạy `npm run assets:validate`.
   - Không dùng asset, tên riêng, văn bản hay âm thanh của Tamer Saga/PopPace.
   - **Không ghép các khối hình học thô (primitive) rồi coi là model hoàn chỉnh.** Không dùng model voxel hay stickman làm đồ họa chính thức.
4. **Bảo mật và chi phí.**
   - Không commit token, API key hay thông tin đăng nhập.
   - Không dùng API trả phí, không mua tài nguyên, không tích hợp thanh toán thật.
5. **Dữ liệu người chơi.**
   - Thay đổi `SaveData` phải tăng `SAVE_SCHEMA_VERSION` (`src/persistence/schema.ts`) và thêm bước `migrate()` trong `src/persistence/save.ts`.
   - Thêm test chuyển đổi save cũ. Không bao giờ làm mất save cũ.
   - Save không lưu model ID, nên đổi model không cần migration.

## Quy ước mã

- **Phân lớp.**
  - `src/core`, `src/data`, `src/combat` và các module gameplay **không** import `three`, `react` hay DOM.
  - Hành động gameplay có dạng `(save, …) => string | null`. Chuỗi trả về là lỗi tiếng Việt hiển thị cho người chơi.
- **Thay đổi state từ UI phải đi qua `session`** (`src/game/session.ts`): `session.act(fn, okMsg)` hoặc một method của session. Sau khi sửa save thủ công, gọi `session.afterChange()`.
- **Số liệu cân bằng nằm trong `src/data/`**, không viết cứng trong UI hay render. Mọi dữ liệu phải qua schema zod.
- **Văn bản hiển thị bằng tiếng Việt có dấu.** Tên định danh trong mã dùng tiếng Anh.
- **Hiệu năng iPad.**
  - Chỉ dùng một WebGLRenderer chính.
  - Giải phóng geometry, material và texture khi rời cảnh (`dispose`).
  - Tránh tạo object trong vòng lặp `update`.
- **Thêm khu mới:**
  1. Dữ liệu và nhóm quái trong `src/data/zones.ts`.
  2. Bố cục trong `src/world/layouts.ts`.
  3. Loài trong `species.ts` (model phải có trong manifest).
  4. Nhiệm vụ trong `quests.ts`.
  5. Đặt `implemented: true`.
  6. Thêm test trong `tests/integration`.
- **Thêm model:** xem [docs/ASSET_PIPELINE.md](docs/ASSET_PIPELINE.md).

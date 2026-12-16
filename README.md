# Tàn Lửa Long Vực

RPG chiến thuật **theo lượt** 3D, chơi trên trình duyệt và hoàn toàn offline. Đây là dự án fan-made, kế nhiệm tinh thần *Tamer Saga* (PopPace, đóng cửa năm 2017): chiêu mộ quái vật làm pet, xếp đội hình trên lưới 3×3, tự động đánh theo lượt và dùng tuyệt kỹ khi đầy nộ. Dự án **không liên kết** với PopPace. Mã nguồn, cốt truyện, tên gọi, số liệu, nhạc và hiệu ứng đều là sáng tác mới; mô hình 3D lấy từ các gói có giấy phép CC0 hoặc CC-BY-4.0 (xem [CREDITS.md](CREDITS.md)).

- Công nghệ: TypeScript, React 18, Three.js (WebGL2), mô hình GLB nén meshopt, IndexedDB, Web Audio, Vite, Vitest, Playwright, PWA.
- Thiết bị mục tiêu: iPad Air (M3) chạy Safari, màn hình ngang. **Chưa kiểm chứng trên Safari hay iPad thật** — mục [Kiểm thử](#kiểm-thử) giải thích lý do.

## Trạng thái hiện tại: v0.1.0 (Vertical Slice) + khu 2 Rừng Hoa Linh + khu 3 Thung Lũng Thánh Quang (chưa phát hành)

| Phần | Trạng thái |
|---|---|
| Thành Gió Bắc (khu SAFE) | Chơi được: lâu đài, quảng trường có đài phun nước, Nhà Triệu Hồi, Học Viện, Lò Rèn, chợ, kho, chuồng ngựa, nông trại pet, hội, tiệm thời trang, đấu trường, cổng dịch chuyển, 17 NPC, chu kỳ ngày–đêm |
| Bình Nguyên Orc (Lv 1–15, COMBAT) | Chơi được: 4 loại nhóm quái, boss Orc Đại Tướng (đổi pha, có thời gian hồi sinh) |
| Rừng Hoa Linh (Lv 16–25, COMBAT) | Chơi được: rừng rậm, hồ sen, phế tích, vòng đá thiêng; 4 nhóm quái, 2 NPC, chuỗi nhiệm vụ Q9–Q13, boss Hoa Tiên Tử (triệu hồi, trói chân, hồi phục). Boss **vẫn dùng model tạm** (Vua Nấm) cho tới khi có model nàng tiên (T-309) |
| Thung Lũng Thánh Quang (Lv 26–35, COMBAT) | Chơi được: thung lũng giữa núi, Hồ Gương, mỏ pha lê, phế tích đền cổ, Đền Thánh Quang; 4 nhóm quái (3 loài), 2 NPC, chuỗi nhiệm vụ Q14–Q18, boss Độc Giác Thú (húc phá hàng, hồi phục và giải hiệu ứng, câm lặng). Boss **vẫn dùng model tạm** (ngựa CC0 tô trắng, không có sừng) và mỏ pha lê dùng đá thay pha lê, cho tới khi có model phù hợp (T-309) |
| 3 khu còn lại (Sa Mạc Vĩnh Hằng → Long Vực Hắc Ám) | **Chưa chơi được.** Mới có dữ liệu khu và boss trên Bản đồ Thế giới, hiện ở trạng thái khóa. Đây là Phase 3 trong [ROADMAP.md](ROADMAP.md) |
| Chiến đấu | Lưới 3×3, nhân vật + tối đa 4 pet, 5 đội hình, nộ và tuyệt kỹ, 15+ hiệu ứng trạng thái, AI boss. Tốc độ ×1/×2/×4, tự động hoặc thủ công, bỏ qua hoạt cảnh, nhật ký trận, số sát thương nổi |
| Pet | Album (gặp → đánh bại → khiêu chiến → triệu hồi có đếm giờ → nhận pet), tư chất, kỹ năng, Ấn Thú, phong ấn pet dư thành Ấn Thú, huấn luyện ở nông trại |
| Trang bị | 10 ô + thời trang; 6 phẩm chất; cường hóa +15 (thất bại không mất cấp); khảm ngọc; phù phép; set đồ. Thời trang thần thoại đổi ngoại hình model |
| Khác | 4 nghề × 2 giới tính, 5 Long Ấn, thú cưỡi, 28 nhiệm vụ (18 chính, 7 phụ, 3 hằng ngày), thành tựu, danh hiệu, cửa hàng, kho |
| Online | **Không có.** Không có máy chủ và không có người chơi khác. Hội và PvP được ghi rõ là "cần máy chủ". Đấu Trường chỉ đấu với đội quái do AI điều khiển |

## Chạy dự án

```bash
npm install
npm run dev          # http://localhost:5173  (mở trên iPad bằng IP máy tính, cùng mạng LAN)
npm run build        # tsc + vite build → dist/
npm run preview      # chạy bản build (service worker / PWA chỉ hoạt động ở đây)
```

Công cụ cho nhà phát triển:
- Asset Manager và Data Editor: vào Cài đặt → "Asset Manager & Data Editor".
- Cảnh thử riêng: `/?harness=battle` (trận đấu) và `/?harness=world&zone=binh_nguyen_orc` (thế giới; đổi `zone=rung_hoa_linh` để xem khu 2).

## Điều khiển

| | Cảm ứng (iPad) | Bàn phím / chuột |
|---|---|---|
| Di chuyển | Joystick góc trái, hoặc chạm mặt đất (tự tìm đường) | WASD / phím mũi tên, nhấp mặt đất |
| Camera | Kéo 1 ngón để xoay 360°, chụm 2 ngón để zoom, nút Camera để đặt lại | Kéo chuột, con lăn, Q xoay, Home đặt lại |
| Tương tác | Chạm NPC / quái / cổng, hoặc nút Tương tác | E |
| Bảng | Thanh menu dưới cùng | C nhân vật · B túi · P pet · U album · F đội hình · K kỹ năng · L Long Ấn · H thú cưỡi · M bản đồ · J nhiệm vụ · R cưỡi · Esc đóng |
| Trận đấu | Nút tốc độ, Tự động, Bỏ qua, Nhật ký | 1 / 2 / 4 đổi tốc độ, A bật/tắt tự động |

## Lưu dữ liệu

- Có 3 slot lưu trong IndexedDB. Game tự lưu sau mỗi thay đổi quan trọng, định kỳ 30 giây, khi ẩn tab và khi đóng trang.
- Mỗi lần ghi đều giữ một bản sao lưu; màn hình tiêu đề có nút "Khôi phục bản sao lưu".
- Có thể xuất/nhập file JSON (Cài đặt, hoặc màn hình tiêu đề).
- Save có `schemaVersion` và bộ chuyển đổi tự động khi nạp bản lưu cũ (`src/persistence/save.ts`).
- Nếu trình duyệt chặn IndexedDB, game chuyển sang lưu trong bộ nhớ và hiện cảnh báo rõ ràng.

## Kiểm thử

```bash
npm test                 # Vitest: chiến đấu, save/migration, dữ liệu, WebGL, điều hướng, hành động, Vertical Slice, Rừng Hoa Linh và Thung Lũng Thánh Quang cho 4 nghề
npm run assets:validate  # kiểm tra assets/manifest.json: file, sha256, header GLB, giấy phép, ghi công
npm run e2e              # Playwright (Chromium + SwiftShader): vòng chơi qua UI thật + trận boss khu 1 + boss khu 2 + boss khu 3 + màn hình không có WebGL
npx vite-node scripts/make-e2e-fixture.ts   # tạo lại bản lưu mẫu cho E2E trận boss khu 1
WRITE_E2E_FIXTURE=pre-fairy npx vitest run tests/integration/rung-hoa-linh.test.ts -t warrior            # bản lưu mẫu cho E2E khu 2
WRITE_E2E_FIXTURE=pre-unicorn npx vitest run tests/integration/thung-lung-thanh-quang.test.ts -t warrior # bản lưu mẫu cho E2E khu 3
```

Kết quả đã chạy thật ở phiên bản này nằm trong [CHANGELOG.md](CHANGELOG.md).

**Giới hạn của kiểm thử:**
- E2E chạy trên Chromium headless với WebGL giả lập bằng phần mềm (SwiftShader), không phải Safari và không phải iPad.
- Số FPS hiển thị trong Cài đặt là số đo thực trên thiết bị đang chạy. Trong môi trường SwiftShader, một số cảnh đo được khoảng 20 FPS. Ở Bình Nguyên Orc chậm hơn nhiều, khoảng 2 FPS (ước tính từ tốc độ di chuyển, xem CHANGELOG). Các con số này **không đại diện** cho iPad.
- Chưa có số đo nào trên iPad Air M3.

Ảnh chụp màn hình của lần chạy E2E nằm trong [`screenshots/`](screenshots).

## Tài liệu

- [ARCHITECTURE.md](ARCHITECTURE.md): kiến trúc, các lớp, luồng dữ liệu.
- [GAME_DESIGN.md](GAME_DESIGN.md): thiết kế gameplay và số liệu.
- [AGENTS.md](AGENTS.md): quy tắc chung cho mọi agent (Claude Code, Google Antigravity…), quy trình Git và phân công. [CLAUDE.md](CLAUDE.md) và [.agents/rules/](.agents/rules/) trỏ về đây.
- [HANDOVER.md](HANDOVER.md): trạng thái mới nhất và việc tiếp theo.
- [docs/AI_TASK_BOARD.md](docs/AI_TASK_BOARD.md): bảng nhiệm vụ chung, có ID, agent, nhánh và trạng thái.
- [docs/DECISIONS.md](docs/DECISIONS.md), [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md): quyết định kỹ thuật, lỗi và giới hạn đã biết.
- [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md), [docs/ASSET_PIPELINE.md](docs/ASSET_PIPELINE.md): định hướng đồ họa theo concept (`docs/concept/`), đường ống nhập model.
- [ROADMAP.md](ROADMAP.md), [CHANGELOG.md](CHANGELOG.md), [CREDITS.md](CREDITS.md).
- [docs/REFERENCE_RESEARCH.md](docs/REFERENCE_RESEARCH.md): thông tin đã kiểm chứng về Tamer Saga, tách bạch với phần tự thiết kế.

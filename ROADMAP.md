# Lộ trình

Ký hiệu: ✅ xong và đã kiểm thử · 🟡 làm một phần · ⬜ chưa làm. Mã `T-xxx` là ID trên [docs/AI_TASK_BOARD.md](docs/AI_TASK_BOARD.md); trạng thái chi tiết xem ở đó.

## Phase 1: Vertical Slice (v0.1.0) ✅

Vòng chơi đầy đủ đã chạy được:
- Tạo nhân vật → Thành Gió Bắc → nhận nhiệm vụ → Bình Nguyên Orc → đánh trận → thu phục pet → đánh boss → về thành → nâng cấp.
- Toàn bộ giao diện chính, lưu và tải dữ liệu, PWA, Asset Manager, Data Editor.

Kiểm thử:
- Vitest chạy logic thật cho cả 4 nghề.
- Playwright E2E thao tác qua UI, trên Chromium + SwiftShader.

## Phase 2: Mở rộng thế giới (khu 2–3)

- 🟡 Rừng Hoa Linh (Lv 16–25, T-201): đã chơi được với cảnh, 4 nhóm quái, nhiệm vụ Q9–Q13, nhiệm vụ phụ và hằng ngày, boss Hoa Tiên Tử, Bộ Hoa Linh và vũ khí cấp 3. Còn thiếu model nàng tiên có giấy phép phù hợp cho boss (T-309).
- 🟡 Thung Lũng Thánh Quang (Lv 26–35, T-202): đã chơi được với cảnh, 4 nhóm quái, nhiệm vụ Q14–Q18, nhiệm vụ phụ và hằng ngày, boss Độc Giác Thú, Bộ Thánh Quang và vũ khí cấp 4. **Chưa có model kỳ lân và pha lê CC0/CC-BY**: boss tạm dùng ngựa tô trắng (T-309).
- 🟡 Nhiệm vụ chính và hằng ngày theo khu: đã có cho Rừng Hoa Linh (Q9–Q13) và Thung Lũng Thánh Quang (Q14–Q18), còn các khu 4–6.
- ⬜ Điều kiện triệu hồi bằng Long Ấn/emblem cho loài cấp cao (giống mô tả Album của game gốc, xem REFERENCE_RESEARCH A4) (T-102).

## Phase 3: Hoàn thiện 7 khu

- ⬜ Sa Mạc Vĩnh Hằng (Xác Ướp Vương), Đền Thờ Xà Nữ (Medusa), Long Vực Hắc Ám (Bahamut, đã có model rồng CC-BY) (T-203…T-205).
- 🟡 Long Ấn: đã có dữ liệu và hiệu ứng của cả 5 ấn; mới mở khóa được ấn đầu tiên qua nhiệm vụ.
- 🟡 Thú cưỡi: có 9 thú trong dữ liệu, 3 thú bị đánh dấu "chưa mở bán" vì thiếu model (T-310).
- ⬜ Model 4 nghề nam/nữ, Sói Chiến, Chiến Mã, Cáo Lửa, Mèo Robot theo concept (T-301…T-308, xem docs/ART_DIRECTION.md). Hiện model nữ dùng chung model nam. Chỉ dùng model có giấy phép phù hợp.
- ⬜ Phong ấn nâng cao, nhiều ô Ấn Thú theo cấp pet (xem REFERENCE_RESEARCH A9) (T-104).

## Phase 4: Chiều sâu và chất lượng

- ⬜ **Kiểm thử trên iPad Air M3 Safari thật (T-501):** đo FPS, bộ nhớ, thời gian tải, cử chỉ cảm ứng, PWA "Thêm vào Màn hình chính". Đây là việc ưu tiên cao nhất khi có thiết bị.
- ⬜ LOD và gộp draw call cho khu đông vật thể; nén texture KTX2 (Basis) (T-502).
- ⬜ Nhạc theo từng khu, có thể thay bằng file nhạc có giấy phép.
- ⬜ Thêm thành tựu, danh hiệu có chỉ số, sự kiện theo mùa (offline).
- ⬜ Cân bằng theo dữ liệu chơi thật.

## Phase 5: Trực tuyến (cần backend thật)

Chưa có gì được triển khai. Không giả lập người chơi online.
- ⬜ Máy chủ xác thực: chạy `src/combat`, `src/game/rewards.ts` và `src/game/actions.ts` phía server.
- ⬜ Tài khoản, đồng bộ save lên đám mây.
- ⬜ Hội, chat, PvP đấu trường thật, bảng xếp hạng.
- ⬜ Thêm lớp `Transport` trong `GameSession` để gửi hành động lên server (xem ARCHITECTURE).

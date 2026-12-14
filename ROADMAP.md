# Lộ trình

Ký hiệu: ✅ xong và đã kiểm thử · 🟡 làm một phần · ⬜ chưa làm.

## Phase 1: Vertical Slice (v0.1.0) ✅

Vòng chơi đầy đủ đã chạy được:
- Tạo nhân vật → Thành Gió Bắc → nhận nhiệm vụ → Bình Nguyên Orc → đánh trận → thu phục pet → đánh boss → về thành → nâng cấp.
- Toàn bộ giao diện chính, lưu và tải dữ liệu, PWA, Asset Manager, Data Editor.

Kiểm thử:
- Vitest chạy logic thật cho cả 4 nghề.
- Playwright E2E thao tác qua UI, trên Chromium + SwiftShader.

## Phase 2: Mở rộng thế giới (khu 2–3)

- ⬜ Rừng Hoa Linh (Lv 16–25): cảnh, 4 nhóm quái, boss Hoa Tiên Tử. Hiện boss đang dùng model tạm tô màu; cần model nàng tiên có giấy phép phù hợp.
- ⬜ Thung Lũng Thánh Quang (Lv 26–35): boss Độc Giác Thú. **Chưa có model kỳ lân CC0/CC-BY**; cần tìm nguồn hoặc tự dựng.
- ⬜ Nhiệm vụ chính Q8 trở đi cho các khu mới; nhiệm vụ hằng ngày theo khu.
- ⬜ Điều kiện triệu hồi bằng Long Ấn/emblem cho loài cấp cao (giống mô tả Album của game gốc, xem REFERENCE_RESEARCH A4).

## Phase 3: Hoàn thiện 7 khu

- ⬜ Sa Mạc Vĩnh Hằng (Xác Ướp Vương), Đền Thờ Xà Nữ (Medusa), Long Vực Hắc Ám (Bahamut, đã có model rồng CC-BY).
- 🟡 Long Ấn: đã có dữ liệu và hiệu ứng của cả 5 ấn; mới mở khóa được ấn đầu tiên qua nhiệm vụ.
- 🟡 Thú cưỡi: có 9 thú trong dữ liệu, 3 thú bị đánh dấu "chưa mở bán" vì thiếu model.
- ⬜ Model nữ riêng cho Chiến Sĩ, Pháp Sư, Mục Sư (hiện dùng chung model nam). Chỉ dùng model có giấy phép phù hợp.
- ⬜ Phong ấn nâng cao, nhiều ô Ấn Thú theo cấp pet (xem REFERENCE_RESEARCH A9).

## Phase 4: Chiều sâu và chất lượng

- ⬜ **Kiểm thử trên iPad Air M3 Safari thật:** đo FPS, bộ nhớ, thời gian tải, cử chỉ cảm ứng, PWA "Thêm vào Màn hình chính". Đây là việc ưu tiên cao nhất khi có thiết bị.
- ⬜ LOD và gộp draw call cho khu đông vật thể; nén texture KTX2 (Basis).
- ⬜ Nhạc theo từng khu, có thể thay bằng file nhạc có giấy phép.
- ⬜ Thêm thành tựu, danh hiệu có chỉ số, sự kiện theo mùa (offline).
- ⬜ Cân bằng theo dữ liệu chơi thật.

## Phase 5: Trực tuyến (cần backend thật)

Chưa có gì được triển khai. Không giả lập người chơi online.
- ⬜ Máy chủ xác thực: chạy `src/combat`, `src/game/rewards.ts` và `src/game/actions.ts` phía server.
- ⬜ Tài khoản, đồng bộ save lên đám mây.
- ⬜ Hội, chat, PvP đấu trường thật, bảng xếp hạng.
- ⬜ Thêm lớp `Transport` trong `GameSession` để gửi hành động lên server (xem ARCHITECTURE).

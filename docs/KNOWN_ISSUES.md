# Lỗi đã biết và giới hạn

Sửa xong mục nào thì xóa mục đó và ghi vào CHANGELOG. Mục có ID nhiệm vụ đã nằm trên [AI_TASK_BOARD.md](AI_TASK_BOARD.md).

## Chưa kiểm chứng
- Chưa chạy trên **Safari / iPad Air M3 thật**: chưa đo FPS, bộ nhớ, thời gian tải, cử chỉ cảm ứng, cài PWA trên iOS (T-501).
- Mọi số FPS đo trong SwiftShader (khoảng 2–20) **không** đại diện cho thiết bị thật.

## Đồ họa
- Nhân vật, thú cưỡi và pet chưa đạt concept (xem ART_DIRECTION; T-301…T-308).
- Nhân vật nữ của Chiến Sĩ, Pháp Sư và Mục Sư dùng chung model nam (T-301…T-304).
- 7 loài dùng model tạm tô màu (`placeholderModel: true`): robo_cat, flower_fairy, crystal_golem, unicorn, desert_spider, mummy_king, medusa (T-309). Bốn loài trong số đó đang xuất hiện trong khu chơi được: Mèo Robot (pet ở Thành Gió Bắc), Hoa Tiên Tử (boss Rừng Hoa Linh, mượn model Vua Nấm), Golem Pha Lê (Thung Lũng Thánh Quang, mượn model Goleling có cánh, tô xanh) và Độc Giác Thú (boss Thung Lũng Thánh Quang, mượn model ngựa chiến tô trắng, **không có sừng**).
- Chưa có model pha lê CC0/CC-BY: mỏ pha lê ở Thung Lũng Thánh Quang và nền trận `crystal` dùng cụm đá thay pha lê.
- 4 nguyên liệu Thung Lũng Thánh Quang (`mat_light_mote`, `mat_wraith_essence`, `mat_crystal_shard`, `mat_unicorn_horn`) đang dùng lại biểu tượng chung `crystal`/`gel`/`ore`/`horn` (T-207).
- 3 thú cưỡi bị đánh dấu "chưa mở bán" vì chưa có model: tiger, snowbear, holy_dragon (T-310).
- Khi xoay camera trong thành, cột đèn hoặc mái nhà gần camera có thể che nhân vật; chưa có cơ chế làm mờ vật che (T-402).
- Chưa có LOD, chưa gộp draw call, chưa nén texture KTX2 (T-502).

## Kỹ thuật
- Trong khung nhúng (artifact claude.ai), IndexedDB có thể bị chặn. Khi đó tiến trình chỉ giữ trong phiên chơi; người chơi phải dùng Xuất/Dán JSON.
- `scripts/import-assets.mjs` cần các gói nguồn đặt ở `VENDOR_ROOT`; các gói này không có trong repo. GLB đã tối ưu thì có trong `assets/`.
- E2E chạy khoảng 25 phút trên SwiftShader, nên chạy nền và không đưa vào CI nhanh.
- Tag `v0.1.0` chưa có trên GitHub vì proxy của môi trường cloud chặn đẩy tag. Nhánh `release/v0.1.0` trỏ đúng commit `9838c65` (T-002).

## Cân bằng

- Chỉ số các loài khu 4–6 (dữ liệu "Phase 3" trong `src/data/species.ts`) còn lệch thang: HP gốc của quái thường 2.100–3.800 và boss 16.000–120.000, trong khi quái khu 1–3 có HP gốc 150–330 và boss 650–1.500 (rồi tăng theo cấp). Phải cân bằng lại theo D-015 khi làm T-203…T-205; nếu không, quái sẽ mạnh vô lý. Khu 3 đã cân bằng lại ở T-202.
- Cân bằng khu 2 và khu 3 mới được kiểm bằng đội hình `autoArrange` trong test, chưa có dữ liệu người chơi thật. Trong test, các trận quái thường ở khu 2–3 đều thắng (0 trận thua); độ khó nằm ở boss.
- Đội có Mục Sư gần như không mất máu trước Độc Giác Thú nhưng gây ít sát thương: ở cấp 27 trận kết thúc **hòa** vì hết số hiệp tối đa, ở cấp 31 thắng ở hiệp 28/30. Người chơi Mục Sư thiếu sát thương có thể gặp hòa nhiều lần.
- Trong kịch bản test, nhân vật để dư 19–21 điểm kỹ năng vì test không nâng kỹ năng (ngoài 1 lần ở Phase 1). Người chơi thật nâng kỹ năng nên có thể mạnh hơn kịch bản test, tức boss khu 2 có thể dễ hơn số liệu trong CHANGELOG.

## Thiết kế, cố ý giới hạn
- Đấu Trường chỉ đấu với AI. Hội chỉ hiện thông báo "cần máy chủ". Không có tính năng online nào (D-008).
- Khu 4–6 mới có dữ liệu, chưa chơi được (T-203…T-205). Khu 2 Rừng Hoa Linh (T-201) và khu 3 Thung Lũng Thánh Quang (T-202) đã chơi được.

# Lỗi đã biết và giới hạn

Sửa xong mục nào thì xóa mục đó và ghi vào CHANGELOG. Mục có ID nhiệm vụ đã nằm trên [AI_TASK_BOARD.md](AI_TASK_BOARD.md).

## Chưa kiểm chứng
- Chưa chạy trên **Safari / iPad Air M3 thật**: chưa đo FPS, bộ nhớ, thời gian tải, cử chỉ cảm ứng, cài PWA trên iOS (T-501).
- Mọi số FPS đo trong SwiftShader (khoảng 2–20) **không** đại diện cho thiết bị thật.

## Đồ họa
- Nhân vật, thú cưỡi và pet chưa đạt concept (xem ART_DIRECTION; T-301…T-308).
- Nhân vật nữ của Chiến Sĩ, Pháp Sư và Mục Sư dùng chung model nam (T-301…T-304).
- 6 loài dùng model tạm tô màu (`placeholderModel: true`): robo_cat, flower_fairy, crystal_golem, desert_spider, mummy_king, medusa (T-309). Hai loài trong số đó đang xuất hiện trong khu chơi được: Mèo Robot (pet ở Thành Gió Bắc) và Hoa Tiên Tử (boss Rừng Hoa Linh, đang mượn model Vua Nấm).
- 3 thú cưỡi bị đánh dấu "chưa mở bán" vì chưa có model: tiger, snowbear, holy_dragon (T-310).
- Khi xoay camera trong thành, cột đèn hoặc mái nhà gần camera có thể che nhân vật; chưa có cơ chế làm mờ vật che (T-402).
- Chưa có LOD, chưa gộp draw call, chưa nén texture KTX2 (T-502).

## Kỹ thuật
- **Không có WebGL** (tắt tăng tốc phần cứng, trình duyệt quá cũ): `WebGLRenderer` ném lỗi ở màn hình tiêu đề và chỉ còn màn hình tối, không có thông báo (T-401).
- Trong khung nhúng (artifact claude.ai), IndexedDB có thể bị chặn. Khi đó tiến trình chỉ giữ trong phiên chơi; người chơi phải dùng Xuất/Dán JSON.
- `scripts/import-assets.mjs` cần các gói nguồn đặt ở `VENDOR_ROOT`; các gói này không có trong repo. GLB đã tối ưu thì có trong `assets/`.
- E2E chạy khoảng 25 phút trên SwiftShader, nên chạy nền và không đưa vào CI nhanh.
- Tag `v0.1.0` chưa có trên GitHub vì proxy của môi trường cloud chặn đẩy tag. Nhánh `release/v0.1.0` trỏ đúng commit `9838c65` (T-002).

## Cân bằng

- Chỉ số các loài khu 3–6 (dữ liệu "Phase 3" trong `src/data/species.ts`) còn lệch thang: HP gốc của quái thường 1.300–3.800 và boss 16.000–120.000, trong khi quái khu 1–2 có HP gốc 150–300 và boss 650–900 (rồi tăng theo cấp). Phải cân bằng lại theo D-015 khi làm T-202…T-205; nếu không, quái sẽ mạnh vô lý.
- Cân bằng khu 2 mới được kiểm bằng đội hình `autoArrange` trong test, chưa có dữ liệu người chơi thật.
- Trong kịch bản test, nhân vật để dư 19–21 điểm kỹ năng vì test không nâng kỹ năng (ngoài 1 lần ở Phase 1). Người chơi thật nâng kỹ năng nên có thể mạnh hơn kịch bản test, tức boss khu 2 có thể dễ hơn số liệu trong CHANGELOG.

## Thiết kế, cố ý giới hạn
- Đấu Trường chỉ đấu với AI. Hội chỉ hiện thông báo "cần máy chủ". Không có tính năng online nào (D-008).
- Khu 3–6 mới có dữ liệu, chưa chơi được (T-202…T-205). Khu 2 Rừng Hoa Linh đã chơi được (T-201).
- Nguyên liệu mới của Rừng Hoa Linh dùng lại biểu tượng SVG có sẵn (gel, fang, horn, feather), nên có thể trùng hình với nguyên liệu khu 1.

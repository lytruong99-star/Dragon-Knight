# Chỉ đạo nghệ thuật

## Chuẩn mục tiêu

Concept chính thức (do chủ dự án cung cấp, chỉ dùng làm tài liệu thiết kế, **không** phải asset của game):
- [docs/concept/characters-mounts-pets-overview.webp](concept/characters-mounts-pets-overview.webp): 4 nghề, 2 thú cưỡi, 2 pet, kèm thông số tham khảo.
- [docs/concept/classes-turnaround.webp](concept/classes-turnaround.webp): mỗi nghề vẽ từ trước, hông và sau, kèm vũ khí, thú cưỡi và pet gợi ý.

**Phong cách:**
- Premium stylized anime fantasy 3D, tinh thần MMORPG châu Âu trung cổ.
- Tỷ lệ khoảng 5–6 đầu, mặt anime 3D.
- Trang phục nhiều lớp, silhouette rõ.
- Smooth shading, cạnh có bevel, vật liệu PBR có chiều sâu (kim loại, vải, da); chuyển động tự nhiên.

## Nhận diện từng mục (theo concept)

| Mục | Màu chủ đạo | Đặc điểm nhận diện |
|---|---|---|
| Chiến Sĩ | đỏ thẫm, đen, bạc, viền vàng | giáp tấm nhiều lớp, áo choàng đỏ có hình rồng, kiếm lớn lưỡi phát sáng đỏ |
| Pháp Sư | tím, trắng ngà, vàng | mũ phù thủy hoặc tóc dài, áo choàng nhiều tầng, quyền trượng pha lê tím |
| Xạ Thủ | xanh rêu hoặc vàng-đen, nâu da | áo choàng có mũ, giáp da nhẹ, cung hoặc nỏ, ống tên |
| Mục Sư | trắng, vàng kim, xanh nhạt | áo choàng trắng viền vàng, quyền trượng hình mặt trời |
| Sói Chiến | xám bạc, giáp thép, vân phát sáng xanh băng | giáp vai, giáp ngực, mắt sáng |
| Ngựa Chiến | trắng, áo giáp vải xanh lam viền vàng | yên, dây cương, giáp mặt |
| Cáo Lửa | cam đỏ, hoa văn vàng | đuôi và tai lửa (VFX), lông có vân |
| Mèo Robot | trắng, xám bạc, xanh dương phát sáng | đầu có kính mặt, khớp cơ khí, lõi năng lượng, đuôi đốt |

**Kích thước tham khảo (đơn vị game ≈ mét):** nhân vật 1,75–1,85; sói 1,2–1,4 (tới vai); ngựa 1,5–1,7 (tới vai); cáo lửa 0,6–0,8; mèo robot 0,3–0,4.

## Hiện trạng (v0.1.x)

Đồ họa đang dùng tạm:
- **Nhân vật:** KayKit Adventurers, phong cách chibi khoảng 2,5 đầu.
- **Môi trường:** KayKit và Quaternius.

Toàn bộ là CC0, đồng nhất với nhau nhưng **chưa đạt** concept. Việc thay thế được theo dõi trên [AI_TASK_BOARD.md](AI_TASK_BOARD.md) (nhóm T-3xx). Khảo sát nguồn và pipeline đề xuất nằm ở [ASSET_PIPELINE.md](ASSET_PIPELINE.md) mục 5.

## Quy tắc

- Model phải là mesh 3D thật, không dùng sprite hay billboard thay cho nhân vật.
- **Không ghép primitive** (khối cầu, hộp, trụ) rồi coi là model hoàn chỉnh.
- Không đưa model dưới chuẩn vào `main` chỉ để "có cái mới". Hạ chuẩn tạm thời phải ghi rõ trong KNOWN_ISSUES.
- Hiệu ứng (lửa, phát sáng, aura) làm bằng shader hoặc hạt trong `src/rendering/fx.ts`. Không vẽ sẵn vào texture tĩnh.
- Đổi thế giới sang phong cách anime cao cấp có thể khiến môi trường low-poly hiện tại lệch tông. Khi thay nhân vật, phải xem lại ánh sáng, tone màu và môi trường cùng lúc.
- **Nghiệm thu:**
  - ảnh chụp hoặc video quay từ game đang chạy: thế giới, trận đấu, xem trước nhân vật, Album, khi cưỡi thú;
  - mỗi model chụp 4 góc;
  - không dùng ảnh concept hay ảnh AI thay cho ảnh nghiệm thu.

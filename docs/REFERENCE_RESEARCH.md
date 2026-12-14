# Nghiên cứu tham khảo: Tamer Saga

Tài liệu này tách bạch ba loại thông tin:
- **(A) Thông tin về Tamer Saga đã có nguồn.**
- **(B) Thông tin lấy từ yêu cầu của chủ dự án**, chưa đối chiếu được với nguồn độc lập.
- **(C) Thiết kế riêng của dự án.**

Giới hạn khi nghiên cứu:
- Môi trường phát triển chặn truy cập trực tiếp tới hầu hết website ngoài, nên **chưa mở được trang nguồn nào**.
- Mọi mục (A) dựa trên **phần tóm tắt kết quả của công cụ tìm kiếm web** (tìm kiếm ngày 2026-12-14 và trong các phiên trước).
- Các nguồn chủ yếu từ 2012–2013, khi game còn hoạt động. Chi tiết có thể đã thay đổi trong các bản cập nhật sau.
- Người tiếp quản nên mở trực tiếp các liên kết dưới đây (hoặc bản lưu trên web.archive.org) để xác nhận.

## (A) Đã có nguồn (mức độ: tóm tắt từ kết quả tìm kiếm, chưa đọc toàn văn)

| # | Thông tin | Nguồn |
|---|---|---|
| A1 | Tamer Saga là MMORPG phong cách anime chạy trên trình duyệt, do PopPace phát hành, đóng cửa ngày 31/05/2017 | [mmogames.com — Tamer Saga](https://www.mmogames.com/game/tamer-saga) |
| A2 | Có 4 nghề: Warrior, Mage, Priest, Ranger. Ví dụ phép chính: Mage có *Wind Storm*, Priest có *Dawn Light* | [IndieDB — class intro](https://www.indiedb.com/games/tamer-saga/tutorials/class-intro) |
| A3 | Người chơi chiêu mộ quái vật, kể cả BOSS, sau khi đã đánh bại chúng, để chiến đấu cùng mình | [mmogames.com](https://www.mmogames.com/game/tamer-saga) |
| A4 | Album: có thể khiêu chiến bất kỳ sinh vật nào trong Album và triệu hồi làm pet nếu thắng khiêu chiến **và có emblem cần thiết**. Emblem cấp cao hơn cho phép triệu hồi sinh vật mạnh hơn | [PopPace — Newbie Guide](http://ts.poppace.com/newbieguide/) |
| A5 | Các đội hình (formation) có bonus và ô chiến đấu khác nhau | [PopPace — Newbie Guide](http://ts.poppace.com/newbieguide/) |
| A6 | Một hướng dẫn của người chơi (2012) liệt kê 5 đội hình, trong đó *Cross* tăng công và thủ, *Line* tăng thủ và **nộ cơ bản** | [GbSb TechBlog — Warrior Fast Leveling and Formation Guide](http://gb-sb.blogspot.com/2012/10/tamer-saga-warrior-fast-leveling-and.html) |
| A7 | Tối đa 4 pet cùng chiến đấu với nhân vật | [Gamer's Grid — Leveling Tips (2013)](http://gamersgrid.blogspot.com/2013/03/tamer-saga-guide-leveling-tips.html) |
| A8 | Một bài đánh giá ghi có 5 đội hình trong hệ thống bố trí pet | [Web Game 360 — Review (2013)](https://freewebgame360.blogspot.com/2013/05/tamer-saga-review.html) |
| A9 | Pet Sigil: biến pet dư thành ấn (sigil) để tăng chỉ số pet. Có cách phong ấn cơ bản và nâng cao (nâng cao cho ấn mạnh hơn). Ô ấn mở theo cấp pet, không mang 2 ấn cùng loại. Một hướng dẫn năm 2013 ghép chủng tộc với chỉ số, ví dụ Humanoid → HP/Thủ, Beast → Chí mạng/Tốc độ | [PopPace — Features](http://ts.poppace.com/features/0330/589.html), [Gamer's Grid — Sigil Guide](http://gamersgrid.blogspot.com/2013/03/tamer-saga-sigil-guide.html) |
| A10 | Phép của pet tự mạnh lên khi pet lên cấp; phép Rank 1 mở ở cấp 20 của pet | Kết quả tìm kiếm tổng hợp từ các nguồn A9 (chưa xác định đoạn cụ thể) |
| A11 | Có hệ thống "Epic Crusade" (thông cáo báo chí) | [Gamasutra press release](http://gamasutra.com/view/pressreleases/188393/Tamer_Saga_Epic_Crusade_System_Released.php) |

**Không tìm thấy nguồn** cho các nội dung sau: cơ chế nộ (rage) với ngưỡng cụ thể, tuyệt kỹ của nhân vật hoặc pet, bộ đếm thời gian triệu hồi, lưới 3×3, và tên các vùng đất trong game gốc.

## (B) Từ yêu cầu của chủ dự án (chưa đối chiếu nguồn độc lập)

- Chiến đấu tự động theo lượt trên lưới 3×3, gồm nhân vật cùng tối đa 4 pet. Riêng phần "tối đa 4 pet" khớp với A7.
- Nộ và tuyệt kỹ (prompt gợi ý ngưỡng 75/125 theo nghề), tốc độ ×1/×2/×4.
- Luồng Album: gặp → đánh bại → khiêu chiến → đếm giờ triệu hồi → nhận pet. Luồng này khớp phần lớn với A4, chỉ khác phần đếm giờ.
- 5 Long Ấn, thú cưỡi, 10 ô trang bị, 6 phẩm chất, thời trang thần thoại, cấp tối đa 60.
- Danh sách 7 khu và các boss (Orc Đại Tướng, Hoa Tiên Tử, Độc Giác Thú, Xác Ướp Vương, Medusa, Bahamut) là **thiết kế thế giới của chủ dự án**, không phải bản đồ của game gốc.

## (C) Thiết kế riêng của dự án

Phần này gồm toàn bộ mã nguồn, cốt truyện, tên NPC/kỹ năng/đội hình/vật phẩm và mọi số liệu cân bằng.

| Thành phần | Thiết kế riêng |
|---|---|
| Đội hình | Tên trận pháp Việt hóa, mỗi trận có 6 ô hợp lệ và trận nhãn ★ (không sao chép tên Cross/Line…) |
| Công thức chiến đấu | Sát thương, giảm sát thương theo cấp, chính xác/né, đỡ đòn, 20 trạng thái |
| Album | Có thời gian triệu hồi và Bùa Triệu Hồi Tốc. Bản này **chưa** dùng điều kiện "cần emblem" như A4; có thể thêm sau (ghi trong ROADMAP) |
| Phong ấn pet | Lấy cảm hứng từ A9, nhưng đơn giản hơn: 1 cách phong ấn, 1 ô ấn mỗi pet, bảng chủng tộc → ấn và chi phí do dự án tự đặt |
| Long Ấn | 5 nguyên tố, mỗi ấn có nhược điểm và hiệu ứng cho cả đội |
| Lò rèn | Thất bại khi cường hóa không làm giảm cấp hay vỡ đồ |
| Đấu Trường | Chỉ đấu với AI, giới hạn thưởng mỗi ngày |
| Âm thanh | Nhạc và hiệu ứng âm thanh tổng hợp thủ tục |
| Giao diện | Giao diện và biểu tượng SVG tự vẽ |

Tài nguyên 3D lấy từ bên thứ ba, có giấy phép CC0 hoặc CC-BY-4.0; xem [CREDITS.md](../CREDITS.md). Dự án không dùng bất kỳ hình ảnh, âm thanh, mã nguồn hay văn bản nào của Tamer Saga hay PopPace.

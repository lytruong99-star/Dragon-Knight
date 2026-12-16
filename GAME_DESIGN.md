# Thiết kế game — Tàn Lửa Long Vực

> Các số liệu trong tài liệu này lấy trực tiếp từ `src/data/*.ts` tại v0.1.0. Có thể chỉnh bằng Game Data Editor.
> Phần nào lấy cảm hứng từ Tamer Saga và phần nào là thiết kế riêng được ghi ở [docs/REFERENCE_RESEARCH.md](docs/REFERENCE_RESEARCH.md).

## Vòng lặp chính

Thành phố (an toàn: nhận nhiệm vụ, mua bán, nâng cấp, triệu hồi)
→ Cổng dịch chuyển → khu chiến đấu
→ chạm quái để vào trận theo lượt
→ thắng: nhận EXP, vàng, nguyên liệu; loài quái được ghi vào Album
→ khiêu chiến bản sao trong Album
→ triệu hồi (tốn vàng, nguyên liệu và thời gian)
→ có pet mới
→ xếp đội hình
→ đánh boss
→ về thành nâng cấp.

## Nhân vật

| Nghề | Vai trò | Vũ khí | Nộ để dùng tuyệt kỹ |
|---|---|---|---|
| Chiến Sĩ | Tank, cận chiến | Kiếm & khiên | 75 |
| Pháp Sư | Sát thương phép diện rộng | Pháp trượng | 125 |
| Xạ Thủ | Sát thương vật lý tầm xa, khống chế | Cung | 75 |
| Mục Sư | Hồi phục, hỗ trợ | Quyền trượng | 125 |

- Có 2 giới tính và 8 màu áo choàng × 6 sắc giáp. Hiện chỉ Xạ Thủ có model nữ riêng; ba nghề còn lại dùng chung model, vì chưa có model nữ đủ giấy phép. Xem ROADMAP.
- Mỗi nghề có 1 đòn thường, 2 kỹ năng chủ động (mở ở cấp 1 và 3), 1 tuyệt kỹ và 1 nội tại.
- Mỗi cấp nhận 1 điểm kỹ năng. Cấp kỹ năng không vượt quá cấp nhân vật. Chi phí nâng: `40 × cấp²` vàng.
- Cấp tối đa là 60. EXP để lên cấp kế: `60 + 45 × L^1.65`.
- Số pet được ra trận tăng theo cấp: Lv 1 → 1 pet, Lv 4 → 2, Lv 9 → 3, Lv 13 → 4.

## Chiến đấu

- **Lưới 3×3 mỗi bên.** Ô = `làn × 3 + độ sâu`, độ sâu 0 là tiền tuyến. Đơn vị ở tiền tuyến chịu đòn cận chiến trước.
- **Thứ tự hành động theo tốc độ.** Mỗi hiệp, mọi đơn vị còn sống hành động một lần. Trận kết thúc sau tối đa 30 hiệp; nếu hết 30 hiệp mà chưa phân thắng bại thì phe tấn công thua.
- **Nộ:** đòn thường +25, kỹ năng +15, bị đánh +10, hạ gục +10, tối đa 200. Đủ ngưỡng thì AI ưu tiên tuyệt kỹ (với tuyệt kỹ hồi máu, AI chỉ dùng khi có đồng đội bị thương). Khi dùng tuyệt kỹ, màn hình hiện dải băng giới thiệu.
- **Công thức sát thương:**
  - giảm sát thương = `thủ / (thủ + 100 + 8 × cấp kẻ tấn công)`
  - dao động ±8%
  - chí mạng nhân thêm `critDmg %`
  - đỡ đòn (chỉ với đòn vật lý) giảm 50%
  - tỉ lệ trúng = `chính xác − né` (né chỉ tính 50% với đòn phép), tối thiểu 30%.
- **Hiệu ứng trạng thái (20 loại):** độc, bỏng, đóng băng, choáng, chậm, câm lặng, hóa đá, nguyền (giảm hồi máu), giảm thủ, giảm công, tăng công, tăng thủ, tái sinh, lá chắn, phản đòn…
- **Đội hình:** 5 trận pháp, mỗi trận có 6 ô hợp lệ, 1 "trận nhãn" ★ và bonus cho cả đội.

  | Trận pháp | Mở ở cấp | Bonus chính |
  |---|---|---|
  | Thiết Bích | 1 | Thủ |
  | Phong Thỉ | 4 | Công vật lý (trận nhãn: chí mạng) |
  | Hạc Dực | 8 | Tốc độ |
  | Ngư Lân | 12 | Công phép, hồi phục |
  | Thiên La | 18 | Chí mạng, né tránh |

- **Boss:** có kịch bản riêng (`src/bosses/scripts.ts`), đổi pha theo ngưỡng HP và hiện banner khi đổi pha. Boss hồi sinh sau một khoảng thời gian chờ. Orc Đại Tướng (kỹ năng Trọng Chùy, Phá Giáp, Hiệu Lệnh Chiến, tuyệt kỹ Địa Chấn Cuồng Nộ) gọi quân tiếp viện ở 60% HP và cuồng nộ ở 50% HP (công +30%, tốc độ +20%).
- **Điều khiển trận:** tốc độ ×1/×2/×4; chế độ tự động hoặc thủ công (chọn kỹ năng, rồi chọn mục tiêu với đòn đơn, hàng, cột hoặc vùng); bỏ qua hoạt cảnh (kết quả giống hệt); nhật ký trận; camera xoay và zoom.
- **Thua trận** không mất đồ hay EXP. Màn hình kết quả gợi ý cách mạnh lên.

## Pet

- **Luồng Album:**
  1. Gặp quái → ghi "Đã gặp".
  2. Đánh bại → "Đã đánh bại".
  3. Khiêu chiến bản sao trong Album (cấp cố định theo loài) → "Có thể triệu hồi".
  4. Triệu hồi: tốn vàng, nguyên liệu và thời gian chờ thực (30–60 giây ở khu 1; dùng Bùa Triệu Hồi Tốc để rút ngắn 50%).
  5. Nhận pet.
- **Tư chất:** 5 chỉ số tư chất được roll khi nhận pet, dải theo phẩm chất. Hệ số trưởng thành 0,92–1,18. Pet khế ước mạnh hơn quái hoang cùng loài (×1,25 HP/công/thủ).
- **Phẩm chất:** Thường, Tốt, Hiếm, Sử Thi, Truyền Thuyết, Thần Thoại (hệ số 0,92 → 1,45).
- **Kỹ năng pet:** nâng bằng vàng. Cấp kỹ năng không vượt quá cấp pet.
- **Ấn Thú:** gắn 1 ấn cho mỗi pet. Có ấn mua ở cửa hàng, hoặc **phong ấn** pet dư thành ấn theo chủng tộc:

  | Chủng tộc | Ấn Thú | Chỉ số |
  |---|---|---|
  | Dã Thú | Nanh Sói | chí mạng, tốc độ |
  | Tinh Linh | Nhầy Lục | HP, thủ phép |
  | Nhân Hình | Thiết Bì | thủ, đỡ đòn |
  | Ác Ma, Long Tộc | Liệt Hỏa | công phép, chí mạng |

  Chi phí phong ấn: `40 + 10 × cấp pet` vàng.
- **Nông trại:** 2 chuồng huấn luyện cho pet không ở trong đội hình. Gói ngắn 10 phút, gói dài 60 phút; EXP nhận được tỉ lệ với cấp nhân vật.
- Có thể đổi tên và phóng thích pet (phải giữ lại ít nhất 1 pet).

## Trang bị

- **10 ô:** vũ khí, mũ, áo, găng, giày, quần, dây chuyền, nhẫn, phụ kiện, áo choàng; thêm 1 ô thời trang.
- **Cường hóa** đến +15. Tỉ lệ thành công 100% → 15%. Thất bại chỉ mất vàng và đá, **không giảm cấp, không vỡ đồ**.
- **Khảm ngọc:** đỏ, lục, lam, vàng; mỗi trang bị chỉ khảm 1 viên mỗi loại. Tháo ngọc tốn 50 vàng.
- **Phù phép:** 1 cuộn + 150 vàng, roll 1 chỉ số phụ.
- **Bộ đồ (set):** bonus khi mặc 2/4 món.
- **Thời trang thần thoại:** mỗi nghề có 1 bộ, may ở tiệm Thời Trang (cấp 12, sừng Orc Đại Tướng + nguyên liệu). Mặc vào sẽ **đổi model 3D** (màu, phụ kiện, hào quang); có thể ẩn hoặc hiện.

## Long Ấn

Có 5 Long Ấn: Hỏa, Thủy, Phong, Thổ, Quang. Mỗi ấn cho % chỉ số, kèm một nhược điểm và một hiệu ứng cho cả đội (ví dụ: chí mạng gây bỏng, tăng hồi máu, aura né, lá chắn đầu trận). Ấn mở bằng nhiệm vụ hoặc cấp độ, nâng tối đa cấp 10 bằng tinh hoa rồng cộng vàng. Mỗi lúc chỉ kích hoạt được 1 ấn.

## Thú cưỡi

Ngựa Chiến (cấp 5, mở qua nhiệm vụ chuồng ngựa), sói, rồng lửa… Thú cưỡi tăng tốc chạy và cộng chỉ số nhỏ. Thú nào chưa có model 3D đủ giấy phép thì đánh dấu "chưa mở bán" thay vì dùng model giả.

## Thế giới

| Khu | Loại | Cấp | Boss | Trạng thái |
|---|---|---|---|---|
| Thành Gió Bắc | SAFE | — | — | Chơi được |
| Bình Nguyên Orc | COMBAT | 1–15 | Orc Đại Tướng | Chơi được |
| Rừng Hoa Linh | COMBAT | 16–25 | Hoa Tiên Tử (model tạm) | Chơi được |
| Thung Lũng Thánh Quang | COMBAT | 26–35 | Độc Giác Thú (model tạm) | Chơi được |
| Sa Mạc Vĩnh Hằng | COMBAT | 36–45 | Xác Ướp Vương | Chưa có cảnh |
| Đền Thờ Xà Nữ | COMBAT | 46–55 | Medusa | Chưa có cảnh |
| Long Vực Hắc Ám | COMBAT | 56–60 | Bahamut | Chưa có cảnh |

- Di chuyển giữa các khu qua Bản đồ Thế giới (nút Dịch chuyển) hoặc cổng trong cảnh.
- Mở khu mới bằng nhiệm vụ chính.
- Sau trận và sau khi dịch chuyển có vài giây miễn chiến để quái không lao vào liên tục.

## Nhiệm vụ

- **Chuỗi chính:** Q1 Tiếng Gọi Long Ấn → Q2 Đội Hình Đầu Tiên → Q3 Ra Khỏi Thành → Q4 Khế Ước Đầu Tiên → Q5 Goblin → Q6 Doanh Trại Orc → Q7 Orc Đại Tướng (mở Long Ấn Hỏa và Rừng Hoa Linh) → Q8 Khải Hoàn → Q9 Chuẩn Bị Lên Đường (cấp 16) → Q10 Rừng Hoa Linh → Q11 Bầy Ong Phép (vũ khí cấp 3) → Q12 Gai Độc Trong Phế Tích (giáp Bộ Hoa Linh, cấp 21) → Q13 Hoa Tiên Tử Tha Hóa (mở Long Ấn Phong) → Q14 Ánh Sáng Phương Bắc (cấp 26) → Q15 Thung Lũng Thánh Quang → Q16 U Linh Hồ Gương (vũ khí cấp 4) → Q17 Mỏ Pha Lê Thất Thủ (giáp Bộ Thánh Quang, cấp 31) → Q18 Độc Giác Thú (mở Long Ấn Quang).
- **Nhiệm vụ phụ:** lò rèn, cường hóa, học viện, nông trại, chuồng ngựa, bào tử chữa lành (Rừng Hoa Linh), pha lê cho thợ mỏ (Thung Lũng Thánh Quang).
- **Nhiệm vụ hằng ngày:** săn 10 quái (Bình Nguyên Orc), tuần tra 10 quái trong Rừng Hoa Linh (sau Q12), tuần tra 10 quái trong Thung Lũng Thánh Quang (sau Q16).
- **Loại mục tiêu:** nói chuyện, vào khu, hạ quái, thu thập, đánh boss, đạt cấp, khiêu chiến, triệu hồi, xếp đội hình, cường hóa, nâng kỹ năng.
- **Tự tìm đường:** chạm vào nhiệm vụ để đi tới NPC hoặc mục tiêu, kể cả khi mục tiêu ở khu khác (đi qua cổng).

## Kinh tế (không pay-to-win, không có tiền thật)

- **Nguồn vàng:** trận đánh, nhiệm vụ, bán đồ (30% giá), Đấu Trường (tối đa 10 trận có thưởng mỗi ngày).
- **Chi tiêu vàng:** triệu hồi, cường hóa, kỹ năng, thú cưỡi, may đồ, phong ấn, huấn luyện.
- Không có cửa hàng tiền thật và không tích hợp thanh toán.

import type { QuestDef } from './schema';

type Q = Omit<QuestDef, 'levelReq' | 'prereq' | 'rewards'> & { levelReq?: number; prereq?: string[]; rewards: Partial<QuestDef['rewards']> };
const q = (x: Q): QuestDef =>
  ({ levelReq: 1, prereq: [], ...x, rewards: { exp: 0, gold: 0, items: [], unlocks: [], ...x.rewards } }) as QuestDef;

/** "{class}" trong itemId phần thưởng được thay bằng mã nghề của người chơi (war/mage/rng/pri). */
export const QUESTS: QuestDef[] = [
  // ======================= Nhiệm vụ chính — Vertical Slice =======================
  q({
    id: 'q_main_01', name: 'Tiếng Gọi Long Ấn', type: 'main', giver: 'npc_captain', turnIn: 'npc_summoner',
    desc: 'Đội trưởng Aldric muốn ngươi gặp Pháp Sư Triệu Hồi Lyra ở Nhà Triệu Hồi để nhận người bạn đồng hành đầu tiên.',
    objectives: [{ type: 'talk', target: 'npc_summoner', count: 1, label: 'Gặp Pháp Sư Triệu Hồi Lyra' }],
    rewards: { exp: 80, gold: 100, pet: 'fire_fox' },
    dialog: {
      start: ['Hiệp sĩ trẻ! Ma lực của hắc long Bahamut đang xâm thực khắp các vùng đất.', 'Chỉ những người có thể lập khế ước với sinh vật huyền thoại mới chống lại được hắn.', 'Hãy đến Nhà Triệu Hồi ở phía tây quảng trường, gặp Pháp Sư Lyra.'],
      progress: 'Nhà Triệu Hồi nằm phía tây quảng trường, mái chuông xanh.',
      complete: ['Long Ấn Hỏa đã cảm ứng với ngươi... Đây là Cáo Lửa, nó sẽ theo ngươi chiến đấu.', 'Pet chiến đấu bên cạnh ngươi trong đội hình 3×3. Hãy chăm sóc nó thật tốt.'],
    },
  }),
  q({
    id: 'q_main_02', name: 'Đội Hình Đầu Tiên', type: 'main', giver: 'npc_summoner', turnIn: 'npc_summoner', prereq: ['q_main_01'],
    desc: 'Mở Đội Hình, đặt Cáo Lửa và bản thân vào các ô chiến thuật rồi lưu lại.',
    objectives: [{ type: 'formation', count: 1, label: 'Lưu đội hình có ít nhất 1 pet' }],
    rewards: { exp: 60, gold: 60, items: [{ itemId: 'eq_helm_1', qty: 1 }] },
    dialog: {
      start: ['Trong trận chiến, vị trí quyết định tất cả.', 'Tiền tuyến hứng đòn, hậu tuyến an toàn hơn. Mở bảng Đội Hình và sắp xếp nhé.'],
      progress: 'Nhấn nút Đội Hình ở thanh menu dưới.',
      complete: ['Tốt lắm. Mũ da này sẽ bảo vệ ngươi phần nào. Nhớ mặc vào ở bảng Nhân Vật.'],
    },
  }),
  q({
    id: 'q_main_03', name: 'Ra Khỏi Thành', type: 'main', giver: 'npc_captain', turnIn: 'npc_scout', prereq: ['q_main_02'],
    desc: 'Dùng Cổng Dịch Chuyển ở nam quảng trường để tới Bình Nguyên Orc, tiêu diệt Slime Rêu và gặp trinh sát Wren.',
    objectives: [
      { type: 'enterZone', target: 'binh_nguyen_orc', count: 1, label: 'Dịch chuyển tới Bình Nguyên Orc' },
      { type: 'kill', target: 'slime_moss', count: 3, label: 'Tiêu diệt Slime Rêu' },
    ],
    rewards: { exp: 160, gold: 120, items: [{ itemId: 'eq_armor_1', qty: 1 }] },
    dialog: {
      start: ['Bình Nguyên Orc từng là đồng cỏ yên bình. Giờ quái vật tràn ngập.', 'Đến Cổng Dịch Chuyển phía nam, tiêu diệt vài Slime để làm quen chiến đấu, rồi gặp trinh sát Wren.'],
      progress: 'Chạm vào quái vật trên bản đồ để bắt đầu trận đánh.',
      complete: ['Ngươi chiến đấu khá đấy! Ta là Wren, trinh sát vùng này.'],
    },
  }),
  q({
    id: 'q_main_04', name: 'Khế Ước Đầu Tiên', type: 'main', giver: 'npc_scout', turnIn: 'npc_scout', prereq: ['q_main_03'],
    desc: 'Đánh bại Sói Hoang, khiêu chiến bản sao trong Album để mở khóa triệu hồi, rồi triệu hồi một pet mới.',
    objectives: [
      { type: 'kill', target: 'wolf_wild', count: 2, label: 'Đánh bại Sói Hoang' },
      { type: 'challenge', count: 1, label: 'Thắng 1 trận khiêu chiến trong Album' },
      { type: 'summon', count: 1, label: 'Triệu hồi 1 pet từ Album' },
    ],
    rewards: { exp: 320, gold: 200, items: [{ itemId: 'con_summon_charm', qty: 2 }, { itemId: 'eq_boots_1', qty: 1 }] },
    dialog: {
      start: ['Mỗi quái vật bị đánh bại sẽ được ghi vào Album Quái Vật.', 'Thắng bản sao của nó trong Album, ngươi sẽ có quyền triệu hồi bằng vàng và nguyên liệu.', 'Hãy thử với bầy Sói Hoang ở rìa rừng phía tây.'],
      progress: 'Mở Album → chọn quái đã mở → Khiêu Chiến → Triệu Hồi.',
      complete: ['Một khế ước mới! Đội của ngươi đang mạnh lên.'],
    },
  }),
  q({
    id: 'q_main_05', name: 'Lũ Goblin Bộ Lạc', type: 'main', giver: 'npc_scout', turnIn: 'npc_guard', prereq: ['q_main_04'], levelReq: 4,
    desc: 'Goblin bộ lạc chặn đường tới tiền đồn. Tiêu diệt chúng và báo cáo với lính gác Doran.',
    objectives: [{ type: 'kill', target: 'goblin_tribal', count: 4, label: 'Tiêu diệt Goblin Bộ Lạc' }, { type: 'level', count: 6, label: 'Đạt cấp 6' }],
    rewards: { exp: 450, gold: 260, items: [{ itemId: 'eq_gloves_2', qty: 1 }, { itemId: 'mat_enhance_stone', qty: 3 }] },
    dialog: {
      start: ['Goblin tẩm độc lên giáo. Mục sư hoặc pet hồi máu sẽ giúp ích nhiều.', 'Dọn đường tới tiền đồn phía bắc, Doran đang chờ.'],
      progress: 'Goblin tụ tập ở giữa bình nguyên.',
      complete: ['Wren gửi ngươi đến à? Tốt, ta cần người như ngươi.'],
    },
  }),
  q({
    id: 'q_main_06', name: 'Doanh Trại Orc', type: 'main', giver: 'npc_guard', turnIn: 'npc_guard', prereq: ['q_main_05'], levelReq: 8,
    desc: 'Tấn công các Chiến Binh Orc quanh doanh trại và thu thập Quặng Sắt Orc.',
    objectives: [{ type: 'kill', target: 'orc_warrior', count: 4, label: 'Đánh bại Chiến Binh Orc' }, { type: 'collect', target: 'mat_orc_iron', count: 3, label: 'Thu thập Quặng Sắt Orc' }, { type: 'level', count: 10, label: 'Đạt cấp 10' }],
    rewards: { exp: 800, gold: 420, items: [{ itemId: 'eq_weapon_{class}_2', qty: 1 }, { itemId: 'eq_cloak_1', qty: 1 }] },
    dialog: {
      start: ['Orc là đối thủ khó nhằn — chúng khiêu khích và chịu đòn rất tốt.', 'Đánh bại chúng và mang quặng sắt về đây, ta sẽ trang bị cho ngươi vũ khí tốt hơn.'],
      progress: 'Doanh trại Orc nằm ở phía đông bắc, nơi có cờ đỏ.',
      complete: ['Vũ khí này do thợ rèn Gió Bắc chế tác. Ngươi đã sẵn sàng đối mặt Đại Tướng.'],
    },
  }),
  q({
    id: 'q_main_07', name: 'Orc Đại Tướng', type: 'main', giver: 'npc_guard', turnIn: 'npc_captain', prereq: ['q_main_06'], levelReq: 11,
    desc: 'Đánh bại Orc Đại Tướng tại trung tâm doanh trại. Cẩn thận: hắn nổi Cuồng Nộ khi HP dưới 50% và gọi tiếp viện.',
    objectives: [{ type: 'defeatBoss', target: 'orc_warlord', count: 1, label: 'Đánh bại Orc Đại Tướng' }],
    rewards: { exp: 1500, gold: 1000, items: [{ itemId: 'mat_dragon_essence', qty: 3 }, { itemId: 'gem_emerald', qty: 1 }], unlocks: ['emblem_fire', 'zone:rung_hoa_linh'], title: 'Kẻ Diệt Orc' },
    dialog: {
      start: ['Đại Tướng Orc đóng ở trung tâm doanh trại, phía sau tháp canh đỏ.', 'Khi bị dồn ép hắn sẽ Cuồng Nộ. Hãy chuẩn bị đội hình phòng thủ và hồi phục.'],
      progress: 'Tiếp cận Orc Đại Tướng ở trung tâm doanh trại để khiêu chiến.',
      complete: ['Ngươi đã đánh bại Orc Đại Tướng! Cả Gió Bắc sẽ ca ngợi tên ngươi.', 'Long Ấn Hỏa đã thức tỉnh trong ngươi. Hãy đến bái kiến Quốc Vương.'],
    },
  }),
  q({
    id: 'q_main_08', name: 'Khải Hoàn', type: 'main', giver: 'npc_captain', turnIn: 'npc_king', prereq: ['q_main_07'],
    desc: 'Bái kiến Quốc Vương Edmund III tại lâu đài hoàng gia.',
    objectives: [{ type: 'talk', target: 'npc_king', count: 1, label: 'Bái kiến Quốc Vương' }],
    rewards: { exp: 600, gold: 800, items: [{ itemId: 'mat_enchant_scroll', qty: 2 }, { itemId: 'con_exp_book', qty: 3 }] },
    dialog: {
      start: ['Quốc Vương đang chờ ngươi ở lâu đài phía bắc.'],
      progress: 'Lâu đài hoàng gia ở cuối đại lộ phía bắc.',
      complete: ['Hiệp sĩ của Long Ấn... Bahamut sẽ không dừng lại ở Bình Nguyên.', 'Rừng Hoa Linh là vùng đất tiếp theo. Hãy rèn luyện, nâng cấp trang bị và đội hình trước khi lên đường.'],
    },
  }),
  // ======================= Nhiệm vụ chính — Rừng Hoa Linh (khu 2) =======================
  q({
    id: 'q_main_09', name: 'Chuẩn Bị Lên Đường', type: 'main', giver: 'npc_king', turnIn: 'npc_gatekeeper', prereq: ['q_main_08'],
    desc: 'Rừng Hoa Linh nguy hiểm hơn Bình Nguyên nhiều. Tiếp tục dẹp tàn quân Orc để rèn luyện, đạt cấp 16 rồi gặp Người Giữ Cổng Sylas.',
    objectives: [{ type: 'kill', target: 'orc_warrior', count: 6, label: 'Đánh bại Chiến Binh Orc' }, { type: 'level', count: 16, label: 'Đạt cấp 16' }],
    rewards: { exp: 1200, gold: 600, items: [{ itemId: 'con_exp_book', qty: 3 }, { itemId: 'mat_enhance_stone', qty: 4 }] },
    dialog: {
      start: ['Tàn quân Orc vẫn còn lảng vảng quanh doanh trại.', 'Dọn sạch chúng để rèn luyện. Khi đạt cấp 16, Sylas sẽ mở cổng tới Rừng Hoa Linh cho ngươi.'],
      progress: 'Chiến Binh Orc ở doanh trại phía đông bắc Bình Nguyên.',
      complete: ['Ta cảm nhận được Long Ấn của ngươi đã mạnh lên. Cổng tới Rừng Hoa Linh đã sẵn sàng.'],
    },
  }),
  q({
    id: 'q_main_10', name: 'Rừng Hoa Linh', type: 'main', giver: 'npc_gatekeeper', turnIn: 'npc_druid', prereq: ['q_main_09'], levelReq: 16,
    desc: 'Dịch chuyển tới Rừng Hoa Linh, xua đuổi Nấm Tinh bị tha hóa rồi gặp Tư Tế Elowen ở bìa rừng.',
    objectives: [
      { type: 'enterZone', target: 'rung_hoa_linh', count: 1, label: 'Dịch chuyển tới Rừng Hoa Linh' },
      { type: 'kill', target: 'shroom_sprite', count: 4, label: 'Đánh bại Nấm Tinh' },
    ],
    rewards: { exp: 1000, gold: 450, items: [{ itemId: 'eq_helm_3', qty: 1 }] },
    dialog: {
      start: ['Rừng Hoa Linh từng là nơi tinh linh ca hát. Giờ ma lực của Bahamut đã thấm vào rễ cây.', 'Hãy qua cổng, xua đuổi lũ Nấm Tinh rồi tìm Tư Tế Elowen ở bìa rừng.'],
      progress: 'Nấm Tinh mọc thành bầy ở phía tây, gần lối vào rừng.',
      complete: ['Ngươi là hiệp sĩ của Long Ấn? Ta là Elowen, người canh giữ khu rừng này.', 'Vòng hoa này được kết từ cây Thế Giới — nó sẽ che chở cho ngươi.'],
    },
  }),
  q({
    id: 'q_main_11', name: 'Bầy Ong Phép', type: 'main', giver: 'npc_druid', turnIn: 'npc_druid', prereq: ['q_main_10'], levelReq: 16,
    desc: 'Đàn Ong Phép đang cướp mật ma lực bên hồ sen phía đông. Đánh bại chúng và mang ngòi ong về cho Elowen.',
    objectives: [
      { type: 'kill', target: 'arcane_bee', count: 5, label: 'Đánh bại Ong Phép' },
      { type: 'collect', target: 'mat_bee_stinger', count: 3, label: 'Thu thập Ngòi Ong Phép' },
    ],
    rewards: { exp: 1800, gold: 700, items: [{ itemId: 'eq_weapon_{class}_3', qty: 1 }, { itemId: 'eq_boots_3', qty: 1 }] },
    dialog: {
      start: ['Ong Phép bay rất nhanh và nhắm vào người đứng sau.', 'Hãy che chắn hàng sau, hoặc đặt pet chịu đòn ở tiền tuyến.'],
      progress: 'Ong Phép bay quanh hồ sen phía đông.',
      complete: ['Ngòi ong chứa ma lực tinh khiết. Ta đã dùng nó để thức tỉnh vũ khí này cho ngươi.'],
    },
  }),
  q({
    id: 'q_main_12', name: 'Gai Độc Trong Phế Tích', type: 'main', giver: 'npc_druid', turnIn: 'npc_ranger', prereq: ['q_main_11'], levelReq: 18,
    desc: 'Cây Gai Ăn Thịt chiếm phế tích cổ phía tây nam. Tiêu diệt chúng, đạt cấp 21 và báo cho kiểm lâm Kael ở trại giữa rừng.',
    objectives: [
      { type: 'kill', target: 'man_eater', count: 6, label: 'Đánh bại Cây Gai Ăn Thịt' },
      { type: 'level', count: 21, label: 'Đạt cấp 21' },
    ],
    rewards: { exp: 2600, gold: 1000, items: [{ itemId: 'eq_armor_3', qty: 1 }, { itemId: 'eq_legs_3', qty: 1 }, { itemId: 'mat_enchant_scroll', qty: 2 }] },
    dialog: {
      start: ['Gai của chúng phản lại mọi đòn cận chiến. Pháp thuật và cung tên sẽ an toàn hơn.', 'Kael đang giữ trại ở giữa rừng, hãy báo tin cho anh ấy.'],
      progress: 'Phế tích cổ nằm ở phía tây nam khu rừng.',
      complete: ['Ngươi dọn được phế tích rồi sao? Giỏi lắm. Ta là Kael.', 'Bộ giáp vỏ cây này nhẹ mà bền — mặc vào trước khi đi tiếp.'],
    },
  }),
  q({
    id: 'q_main_13', name: 'Hoa Tiên Tử Tha Hóa', type: 'main', giver: 'npc_ranger', turnIn: 'npc_druid', prereq: ['q_main_12'], levelReq: 21,
    desc: 'Giải thoát Hoa Tiên Tử khỏi ma lực của Bahamut tại khoảng rừng thiêng phía bắc. Nàng triệu hồi Nấm Tinh, trói chân và tự hồi phục rất mạnh.',
    objectives: [{ type: 'defeatBoss', target: 'flower_fairy', count: 1, label: 'Đánh bại Hoa Tiên Tử' }],
    rewards: { exp: 4000, gold: 2500, items: [{ itemId: 'mat_dragon_essence', qty: 5 }, { itemId: 'gem_sapphire', qty: 1 }], unlocks: ['emblem_wind'], title: 'Người Giải Phóng Rừng Hoa' },
    dialog: {
      start: ['Hoa Tiên Tử ngự ở khoảng rừng thiêng phía bắc, sau vòng đá cổ.', 'Nàng hồi phục rất nhanh. Hãy dồn sát thương, và mang theo người giải được hiệu ứng trói chân.'],
      progress: 'Đi theo con đường đất về phía bắc tới vòng đá cổ.',
      complete: ['Ma lực đã tan... Hoa Tiên Tử đã nhớ lại mình là ai.', 'Long Ấn Phong thức tỉnh trong ngươi. Gió của khu rừng sẽ theo ngươi ra trận.', 'Ánh sáng của Thung Lũng Thánh Quang cũng đang lụi tàn. Khi đủ mạnh, hãy quay lại tìm ta.'],
    },
  }),
  // ======================= Nhiệm vụ chính — Thung Lũng Thánh Quang (khu 3) =======================
  q({
    id: 'q_main_14', name: 'Ánh Sáng Phương Bắc', type: 'main', giver: 'npc_druid', turnIn: 'npc_gatekeeper', prereq: ['q_main_13'], levelReq: 22,
    desc: 'Elowen cảm thấy ánh sáng của Thung Lũng Thánh Quang đang tắt dần. Dọn sạch Cây Gai Ăn Thịt còn lại trong rừng để rèn luyện, đạt cấp 26 rồi gặp Người Giữ Cổng Sylas.',
    objectives: [{ type: 'kill', target: 'man_eater', count: 8, label: 'Đánh bại Cây Gai Ăn Thịt' }, { type: 'level', count: 26, label: 'Đạt cấp 26' }],
    rewards: { exp: 3000, gold: 1200, items: [{ itemId: 'con_exp_book', qty: 3 }, { itemId: 'mat_enhance_stone', qty: 4 }] },
    dialog: {
      start: ['Hoa Tiên Tử kể rằng Độc Giác Thú — thần thú canh giữ thung lũng phía bắc — cũng đã bị bóng tối chạm vào.', 'Thung lũng nguy hiểm hơn khu rừng này nhiều. Hãy rèn luyện thêm, rồi nhờ Sylas mở cổng.'],
      progress: 'Cây Gai Ăn Thịt mọc lại ở phế tích phía tây nam và khoảng rừng phía đông bắc.',
      complete: ['Elowen đã báo cho ta. Cổng tới Thung Lũng Thánh Quang đã sẵn sàng.', 'Thánh Kỵ Sĩ Seraphine đang giữ trại ở lối vào thung lũng. Đi đi, hiệp sĩ.'],
    },
  }),
  q({
    id: 'q_main_15', name: 'Thung Lũng Thánh Quang', type: 'main', giver: 'npc_gatekeeper', turnIn: 'npc_paladin', prereq: ['q_main_14'], levelReq: 26,
    desc: 'Dịch chuyển tới Thung Lũng Thánh Quang, đánh bại Tinh Linh Ánh Sáng bị rối loạn quanh đồng cỏ lối vào rồi tìm Thánh Kỵ Sĩ Seraphine.',
    objectives: [
      { type: 'enterZone', target: 'thung_lung_thanh_quang', count: 1, label: 'Dịch chuyển tới Thung Lũng Thánh Quang' },
      { type: 'kill', target: 'light_sprite', count: 5, label: 'Đánh bại Tinh Linh Ánh Sáng' },
    ],
    rewards: { exp: 3600, gold: 1300, items: [{ itemId: 'eq_helm_4', qty: 1 }] },
    dialog: {
      start: ['Thung lũng nằm giữa những ngọn núi tuyết. Tinh linh ở đó từng hiền lành, giờ chúng tấn công cả người qua đường.', 'Chớp sáng của chúng làm câm lặng cả một hàng — đừng xếp hết người dùng phép vào một hàng.'],
      progress: 'Tinh Linh Ánh Sáng bay quanh đồng cỏ phía tây lối vào.',
      complete: ['Ngươi là hiệp sĩ mà Elowen nhắc tới? Ta là Seraphine, Thánh Kỵ Sĩ cuối cùng của thung lũng.', 'Chiếc mũ này được ban phúc trong Đền Thánh Quang. Nó sẽ giữ cho đầu óc ngươi tỉnh táo.'],
    },
  }),
  q({
    id: 'q_main_16', name: 'U Linh Hồ Gương', type: 'main', giver: 'npc_paladin', turnIn: 'npc_paladin', prereq: ['q_main_15'], levelReq: 26,
    desc: 'U Linh trỗi dậy từ Hồ Gương phía tây, nguyền rủa bất kỳ ai tới gần. Đánh bại chúng và mang Tinh Chất U Linh về cho Seraphine.',
    objectives: [
      { type: 'kill', target: 'lake_wraith', count: 6, label: 'Đánh bại U Linh Hồ Gương' },
      { type: 'collect', target: 'mat_wraith_essence', count: 3, label: 'Thu thập Tinh Chất U Linh' },
    ],
    rewards: { exp: 4800, gold: 1600, items: [{ itemId: 'eq_weapon_{class}_4', qty: 1 }, { itemId: 'eq_boots_4', qty: 1 }] },
    dialog: {
      start: ['Lời nguyền của U Linh làm vết thương không lành. Tiếng than của chúng làm cả đội yếu đi.', 'Hãy kết liễu chúng thật nhanh, trước khi lời nguyền kịp ngấm.'],
      progress: 'Hồ Gương nằm ở phía tây thung lũng.',
      complete: ['Tinh chất này sẽ được thanh tẩy trong đền. Đổi lại, hãy nhận vũ khí được rèn từ ánh sáng thung lũng.'],
    },
  }),
  q({
    id: 'q_main_17', name: 'Mỏ Pha Lê Thất Thủ', type: 'main', giver: 'npc_paladin', turnIn: 'npc_miner', prereq: ['q_main_16'], levelReq: 28,
    desc: 'Golem Pha Lê đã chiếm mỏ phía đông. Đánh bại chúng, đạt cấp 31 rồi gặp thợ mỏ Hagen ở trại khai thác.',
    objectives: [
      { type: 'kill', target: 'crystal_golem', count: 6, label: 'Đánh bại Golem Pha Lê' },
      { type: 'level', count: 31, label: 'Đạt cấp 31' },
    ],
    rewards: { exp: 6400, gold: 2200, items: [{ itemId: 'eq_armor_4', qty: 1 }, { itemId: 'eq_legs_4', qty: 1 }, { itemId: 'mat_enchant_scroll', qty: 3 }] },
    dialog: {
      start: ['Golem rất bền và dựng khiên pha lê che cả đội. Hãy hạ kẻ dựng khiên trước, hoặc dùng đòn đánh nhiều mục tiêu.', 'Hagen vẫn cố thủ ở trại khai thác. Anh ấy sẽ cần giúp đỡ.'],
      progress: 'Mỏ pha lê nằm ở phía đông thung lũng.',
      complete: ['Ngươi đánh tan được lũ Golem? Ta là Hagen, thợ mỏ già của thung lũng này.', 'Bộ giáp này ta đẽo từ pha lê thánh. Mặc vào đi — ngươi sẽ cần nó khi đối mặt Độc Giác Thú.'],
    },
  }),
  q({
    id: 'q_main_18', name: 'Độc Giác Thú', type: 'main', giver: 'npc_miner', turnIn: 'npc_paladin', prereq: ['q_main_17'], levelReq: 31,
    desc: 'Thanh tẩy Độc Giác Thú trước Đền Thánh Quang phía bắc. Thần thú húc phá hàng ngang, hồi phục cả phe và làm câm lặng toàn đội.',
    objectives: [{ type: 'defeatBoss', target: 'unicorn', count: 1, label: 'Đánh bại Độc Giác Thú' }],
    rewards: { exp: 9000, gold: 4000, items: [{ itemId: 'mat_dragon_essence', qty: 6 }, { itemId: 'gem_ruby', qty: 1 }], unlocks: ['emblem_light'], title: 'Người Thanh Tẩy Thánh Quang' },
    dialog: {
      start: ['Độc Giác Thú đứng canh trước Đền Thánh Quang, sau vòng đá cổ ở cuối thung lũng.', 'Nó tự hồi phục và giải mọi hiệu ứng ngươi gây ra. Dồn sát thương thật nhanh, và chuẩn bị chống câm lặng.'],
      progress: 'Đi theo con đường lát đá về phía bắc tới Đền Thánh Quang.',
      complete: ['Ánh sáng đã trở lại... Độc Giác Thú cúi đầu trước ngươi.', 'Long Ấn Quang thức tỉnh. Nó sẽ định kỳ thanh tẩy hiệu ứng bất lợi cho cả đội.', 'Con đường tới Sa Mạc Vĩnh Hằng vẫn chưa mở trong phiên bản này.'],
    },
  }),
  // ======================= Nhiệm vụ phụ =======================
  q({
    id: 'q_side_smith', name: 'Quặng Cho Lò Rèn', type: 'side', giver: 'npc_smith', turnIn: 'npc_smith', levelReq: 6,
    desc: 'Brom cần Quặng Sắt Orc để rèn vũ khí mới.',
    objectives: [{ type: 'collect', target: 'mat_orc_iron', count: 5, label: 'Mang 5 Quặng Sắt Orc' }],
    rewards: { exp: 300, gold: 150, items: [{ itemId: 'mat_enhance_stone', qty: 4 }, { itemId: 'eq_legs_2', qty: 1 }] },
    dialog: { start: ['Quặng sắt của Orc tuy thô nhưng rất bền.', 'Mang cho ta 5 cục, ta sẽ trả công xứng đáng.'], progress: 'Orc thường mang quặng trên người.', complete: ['Tuyệt! Đây là giáp chân và đá cường hóa cho ngươi.'] },
  }),
  q({
    id: 'q_side_enhance', name: 'Sức Mạnh Của Lò Rèn', type: 'side', giver: 'npc_smith', turnIn: 'npc_smith', levelReq: 3,
    desc: 'Cường hóa một trang bị bất kỳ tại Lò Rèn.',
    objectives: [{ type: 'enhance', count: 1, label: 'Cường hóa 1 lần' }],
    rewards: { exp: 120, gold: 80, items: [{ itemId: 'gem_ruby', qty: 1 }, { itemId: 'mat_enhance_stone', qty: 2 }] },
    dialog: { start: ['Đá Cường Hóa + vàng = trang bị mạnh hơn. Thử đi!'], progress: 'Mở Lò Rèn và chọn trang bị.', complete: ['Viên Hồng Ngọc này có thể khảm vào trang bị có lỗ khảm.'] },
  }),
  q({
    id: 'q_side_academy', name: 'Bài Học Đầu Tiên', type: 'side', giver: 'npc_academy', turnIn: 'npc_academy', levelReq: 2,
    desc: 'Dùng điểm kỹ năng để nâng cấp một kỹ năng tại Sách Kỹ Năng.',
    objectives: [{ type: 'skillUp', count: 1, label: 'Nâng cấp 1 kỹ năng' }],
    rewards: { exp: 150, gold: 60, items: [{ itemId: 'con_exp_book', qty: 2 }] },
    dialog: { start: ['Mỗi khi lên cấp ngươi nhận điểm kỹ năng.', 'Hãy mở Sách Kỹ Năng và nâng cấp một kỹ năng.'], progress: 'Mở Kỹ Năng ở thanh menu dưới.', complete: ['Kỹ năng mạnh hơn, đội hình vững hơn.'] },
  }),
  q({
    id: 'q_side_farm', name: 'Mèo Của Hilda', type: 'side', giver: 'npc_farm', turnIn: 'npc_farm', levelReq: 5,
    desc: 'Hilda cần Dịch Nhầy Rêu để bảo dưỡng chú Mèo Robot cũ của nông trại.',
    objectives: [{ type: 'collect', target: 'mat_slime_gel', count: 5, label: 'Mang 5 Dịch Nhầy Rêu' }],
    rewards: { exp: 250, gold: 100, pet: 'robo_cat' },
    dialog: { start: ['Chú Mèo Robot này do Brom chế tạo, nhưng các khớp đã khô dầu.', 'Dịch nhầy của Slime Rêu là chất bôi trơn tuyệt vời!'], progress: 'Slime Rêu sống gần cổng dịch chuyển ở Bình Nguyên.', complete: ['Nó chạy lại rồi! Hãy mang nó theo — nó rất giỏi tạo lá chắn.'] },
  }),
  q({
    id: 'q_side_stable', name: 'Chiến Mã Đầu Tiên', type: 'side', giver: 'npc_stable', turnIn: 'npc_stable', levelReq: 5,
    desc: 'Đạt cấp 5 để Finn giao cho ngươi một chiến mã.',
    objectives: [{ type: 'level', count: 5, label: 'Đạt cấp 5' }],
    rewards: { exp: 100, gold: 0, unlocks: ['mount:mount_horse'] },
    dialog: { start: ['Một hiệp sĩ đi bộ thì thật mất mặt! Đạt cấp 5 và ta sẽ tặng ngươi một chiến mã.'], progress: 'Hãy luyện cấp ở Bình Nguyên.', complete: ['Đây là Ngựa Chiến của ngươi. Nhấn nút thú cưỡi để lên ngựa!'] },
  }),
  q({
    id: 'q_side_spores', name: 'Bào Tử Chữa Lành', type: 'side', giver: 'npc_druid', turnIn: 'npc_druid', levelReq: 16, prereq: ['q_main_10'],
    desc: 'Elowen cần Bột Bào Tử để pha thuốc giải độc cho tinh linh trong rừng.',
    objectives: [{ type: 'collect', target: 'mat_spore_dust', count: 6, label: 'Mang 6 Bột Bào Tử' }],
    rewards: { exp: 700, gold: 300, items: [{ itemId: 'con_pet_meat', qty: 4 }, { itemId: 'gem_emerald', qty: 1 }] },
    dialog: { start: ['Bào tử của Nấm Tinh vừa là chất độc, vừa là thuốc giải.', 'Mang cho ta 6 phần, ta sẽ đền đáp.'], progress: 'Nấm Tinh mọc ở phía tây, gần lối vào rừng.', complete: ['Đủ rồi! Thuốc này sẽ cứu được nhiều tinh linh.'] },
  }),
  q({
    id: 'q_side_crystal', name: 'Pha Lê Cho Thợ Mỏ', type: 'side', giver: 'npc_miner', turnIn: 'npc_miner', levelReq: 28, prereq: ['q_main_17'],
    desc: 'Hagen cần Mảnh Pha Lê Thánh để sửa lại đèn mỏ.',
    objectives: [{ type: 'collect', target: 'mat_crystal_shard', count: 6, label: 'Mang 6 Mảnh Pha Lê Thánh' }],
    rewards: { exp: 1600, gold: 700, items: [{ itemId: 'mat_enhance_stone', qty: 4 }, { itemId: 'gem_sapphire', qty: 1 }] },
    dialog: { start: ['Mỏ tối om từ khi Golem phát điên. Mang cho ta 6 mảnh pha lê, ta sẽ thắp lại đèn.'], progress: 'Golem Pha Lê ở mỏ phía đông rơi ra mảnh pha lê.', complete: ['Sáng rồi! Mỏ của ta sống lại rồi. Cầm lấy, ngươi xứng đáng.'] },
  }),
  // ======================= Nhiệm vụ ngày =======================
  q({
    id: 'q_daily_hunt', name: 'Săn Quái Hằng Ngày', type: 'daily', giver: 'npc_scout', turnIn: 'npc_scout', levelReq: 3,
    desc: 'Tiêu diệt 10 quái vật bất kỳ ở Bình Nguyên Orc. Làm mới mỗi ngày.',
    objectives: [{ type: 'kill', target: '*', count: 10, label: 'Tiêu diệt quái vật bất kỳ' }],
    rewards: { exp: 220, gold: 160, items: [{ itemId: 'con_pet_meat', qty: 2 }, { itemId: 'mat_enhance_stone', qty: 1 }] },
    dialog: { start: ['Quái vật sinh sôi mỗi ngày. Giúp ta dọn dẹp bình nguyên nhé.'], progress: 'Đánh bất kỳ nhóm quái nào.', complete: ['Cảm ơn! Hẹn ngươi ngày mai.'] },
  }),
  q({
    id: 'q_daily_forest', name: 'Tuần Tra Rừng Hoa Linh', type: 'daily', giver: 'npc_ranger', turnIn: 'npc_ranger', levelReq: 18, prereq: ['q_main_12'],
    desc: 'Tiêu diệt 10 quái vật bất kỳ ở Rừng Hoa Linh. Làm mới mỗi ngày.',
    objectives: [{ type: 'kill', target: '*', count: 10, label: 'Tiêu diệt quái vật ở Rừng Hoa Linh', zone: 'rung_hoa_linh' }],
    rewards: { exp: 900, gold: 420, items: [{ itemId: 'con_pet_meat', qty: 2 }, { itemId: 'mat_enhance_stone', qty: 2 }] },
    dialog: { start: ['Tinh linh bị tha hóa mọc lại mỗi ngày. Giúp ta giữ an toàn cho khu rừng.'], progress: 'Đánh bất kỳ nhóm quái nào trong rừng.', complete: ['Khu rừng yên bình thêm một ngày. Cảm ơn ngươi!'] },
  }),
  q({
    id: 'q_daily_valley', name: 'Tuần Tra Thung Lũng', type: 'daily', giver: 'npc_paladin', turnIn: 'npc_paladin', levelReq: 28, prereq: ['q_main_16'],
    desc: 'Tiêu diệt 10 quái vật bất kỳ ở Thung Lũng Thánh Quang. Làm mới mỗi ngày.',
    objectives: [{ type: 'kill', target: '*', count: 10, label: 'Tiêu diệt quái vật ở Thung Lũng Thánh Quang', zone: 'thung_lung_thanh_quang' }],
    rewards: { exp: 1800, gold: 700, items: [{ itemId: 'con_pet_meat', qty: 2 }, { itemId: 'mat_enhance_stone', qty: 3 }] },
    dialog: { start: ['Bóng tối vẫn sinh ra quái vật mỗi ngày. Giúp ta giữ thung lũng sáng thêm một ngày.'], progress: 'Đánh bất kỳ nhóm quái nào trong thung lũng.', complete: ['Thung lũng bình yên thêm một ngày. Cảm ơn ngươi!'] },
  }),
];

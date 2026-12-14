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
      complete: ['Hiệp sĩ của Long Ấn... Bahamut sẽ không dừng lại ở Bình Nguyên.', 'Rừng Hoa Linh là vùng đất tiếp theo. Hãy rèn luyện, nâng cấp trang bị và đội hình. (Các bản đồ tiếp theo đang được xây dựng — Phase 3)'],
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
  // ======================= Nhiệm vụ ngày =======================
  q({
    id: 'q_daily_hunt', name: 'Săn Quái Hằng Ngày', type: 'daily', giver: 'npc_scout', turnIn: 'npc_scout', levelReq: 3,
    desc: 'Tiêu diệt 10 quái vật bất kỳ ở Bình Nguyên Orc. Làm mới mỗi ngày.',
    objectives: [{ type: 'kill', target: '*', count: 10, label: 'Tiêu diệt quái vật bất kỳ' }],
    rewards: { exp: 220, gold: 160, items: [{ itemId: 'con_pet_meat', qty: 2 }, { itemId: 'mat_enhance_stone', qty: 1 }] },
    dialog: { start: ['Quái vật sinh sôi mỗi ngày. Giúp ta dọn dẹp bình nguyên nhé.'], progress: 'Đánh bất kỳ nhóm quái nào.', complete: ['Cảm ơn! Hẹn ngươi ngày mai.'] },
  }),
];

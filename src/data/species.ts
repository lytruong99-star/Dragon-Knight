import type { SpeciesDef } from './schema';

type Sp = Partial<SpeciesDef> & Pick<SpeciesDef, 'id' | 'name' | 'race' | 'quality' | 'modelId' | 'role' | 'baseStats' | 'growth' | 'basicSkill' | 'zone' | 'desc' | 'anims' | 'summonCost'>;
const sp = (s: Sp): SpeciesDef =>
  ({ isBoss: false, skills: [], rageThreshold: 100, passives: [], capturable: true, summonTimeSec: 60, challengeLevel: 5, lore: '', scale: 1, height: HEIGHT[s.id] ?? 1.4, drops: [], expBase: 20, goldBase: 8, placeholderModel: false, ...s }) as SpeciesDef;

const HUMANOID = { idle: 'Idle', walk: 'Walk', attack: 'Punch', cast: 'Weapon', hit: 'HitReact', death: 'Death', victory: 'Yes' };
const BLOB = { idle: 'Idle', walk: 'Walk', attack: 'Bite_Front', cast: 'Dance', hit: 'HitRecieve', death: 'Death', victory: 'Yes' };
const FLYER = { idle: 'Flying_Idle', walk: 'Fast_Flying', attack: 'Headbutt', cast: 'Punch', hit: 'HitReact', death: 'Death', victory: 'Yes' };
const DRAGON = { idle: 'Idle', walk: 'Walk', attack: 'Attack', cast: 'Roar', victory: 'Roar' };
const KAYKIT = { idle: 'Idle', walk: 'Walking_A', attack: '1H_Melee_Attack_Chop', cast: 'Spellcast_Shoot', hit: 'Hit_A', death: 'Death_A', victory: 'Cheer' };

/**
 * Chủng loài quái vật / pet. Album dùng danh sách này.
 * Phân loại theo game gốc: Humanoid, Beast, Sprite, Demon, Dragonkin (+ danh mục Boss riêng).
 */
/** Chiều cao hiển thị (m). Anh hùng cao ~1.9 m (tỉ lệ chibi). */
const HEIGHT: Record<string, number> = {
  slime_moss: 1.0, wolf_wild: 1.15, goblin_tribal: 1.35, orc_warrior: 1.95, orc_warlord: 3.0, fire_fox: 1.05, snow_yeti: 2.0, robo_cat: 1.05,
  shroom_sprite: 1.2, arcane_bee: 1.3, man_eater: 1.8, flower_fairy: 3.0, light_sprite: 1.4, lake_wraith: 1.5, crystal_golem: 2.2, unicorn: 3.4, tomb_guard: 2.1, desert_spider: 1.3,
  mummy_king: 3.2, venom_snake: 1.4, medusa: 3.2, fire_imp: 1.9, dragon_whelp: 1.6, ice_dragon: 1.8, fire_dragon: 1.8, bahamut: 5.5,
};

export const SPECIES: SpeciesDef[] = [
  // ======================= Bình Nguyên Orc (Map 1) =======================
  sp({
    id: 'slime_moss', name: 'Slime Rêu', race: 'sprite', quality: 'green', modelId: 'mon_greenblob', role: 'Hồi phục',
    baseStats: { hp: 170, patk: 18, matk: 22, pdef: 10, mdef: 12, spd: 30, crit: 3, acc: 95, dodge: 3, block: 0, critDmg: 150 },
    growth: { hp: 27, patk: 2.4, matk: 3.2, pdef: 1.6, mdef: 1.9, spd: 0.5 },
    basicSkill: 'slime_bite', skills: ['slime_mend'], passives: [{ type: 'regen', value: 4, desc: 'Hồi 4% HP mỗi lượt' }],
    summonCost: { gold: 120, items: [{ itemId: 'mat_slime_gel', qty: 3 }] }, summonTimeSec: 30, challengeLevel: 4, zone: 'binh_nguyen_orc',
    desc: 'Khối nhầy rêu xanh bám quanh đồng cỏ. Có khả năng tiết dịch chữa lành.', lore: 'Người dân Gió Bắc dùng dịch nhầy của nó để băng bó vết thương.',
    anims: BLOB, scale: 0.42, expBase: 18, goldBase: 7, drops: [{ itemId: 'mat_slime_gel', chance: 60, qty: 1 }, { itemId: 'eq_ring_1', chance: 4, qty: 1 }],
  }),
  sp({
    id: 'wolf_wild', name: 'Sói Hoang', race: 'beast', quality: 'green', modelId: 'mon_wolf', role: 'Sát thương vật lý · Tốc độ',
    baseStats: { hp: 155, patk: 25, matk: 8, pdef: 10, mdef: 8, spd: 60, crit: 10, acc: 95, dodge: 10, block: 0, critDmg: 160 },
    growth: { hp: 24, patk: 3.7, matk: 0.8, pdef: 1.5, mdef: 1.2, spd: 1 },
    basicSkill: 'wolf_bite', skills: ['wolf_rend'], passives: [{ type: 'packHunter', value: 8, desc: '+8% sát thương mỗi đồng minh Dã thú' }, { type: 'firstStrike', value: 10, desc: '+10% tốc độ' }],
    summonCost: { gold: 150, items: [{ itemId: 'mat_wolf_fang', qty: 3 }] }, summonTimeSec: 45, challengeLevel: 5, zone: 'binh_nguyen_orc',
    desc: 'Sói xám săn theo bầy trên Bình Nguyên, luôn nhắm vào con mồi yếu nhất.', lore: 'Bị ma lực Bahamut kích động, bầy sói ngày càng hung hãn.',
    anims: { idle: 'Idle', walk: 'Walking' }, scale: 0.26, expBase: 22, goldBase: 8, drops: [{ itemId: 'mat_wolf_fang', chance: 55, qty: 1 }, { itemId: 'eq_boots_1', chance: 5, qty: 1 }],
  }),
  sp({
    id: 'goblin_tribal', name: 'Goblin Bộ Lạc', race: 'humanoid', quality: 'green', modelId: 'mon_tribal', role: 'Gây độc · Suy yếu',
    baseStats: { hp: 175, patk: 22, matk: 12, pdef: 12, mdef: 10, spd: 47, crit: 6, acc: 95, dodge: 6, block: 0, critDmg: 150 },
    growth: { hp: 27, patk: 3.2, matk: 1.2, pdef: 1.8, mdef: 1.5, spd: 0.8 },
    basicSkill: 'goblin_spear', skills: ['goblin_poison'], passives: [{ type: 'poisonTouch', value: 20, desc: '20% gây độc khi đánh thường' }],
    summonCost: { gold: 160, items: [{ itemId: 'mat_goblin_mask', qty: 2 }] }, summonTimeSec: 45, challengeLevel: 7, zone: 'binh_nguyen_orc',
    desc: 'Goblin đeo mặt nạ bộ lạc, tẩm độc lên giáo và phi tiêu.', lore: 'Làm tay sai cho doanh trại Orc để đổi lấy chiến lợi phẩm.',
    anims: { ...HUMANOID, attack: 'Weapon', cast: 'Punch' }, scale: 0.55, expBase: 26, goldBase: 10, drops: [{ itemId: 'mat_goblin_mask', chance: 45, qty: 1 }, { itemId: 'eq_gloves_1', chance: 5, qty: 1 }],
  }),
  sp({
    id: 'orc_warrior', name: 'Chiến Binh Orc', race: 'humanoid', quality: 'blue', modelId: 'mon_orc', role: 'Chống chịu · Khiêu khích',
    baseStats: { hp: 270, patk: 28, matk: 8, pdef: 21, mdef: 12, spd: 34, crit: 5, acc: 95, dodge: 3, block: 12, critDmg: 150 },
    growth: { hp: 43, patk: 4, matk: 0.8, pdef: 3.1, mdef: 1.8, spd: 0.5 },
    basicSkill: 'orc_club', skills: ['orc_roar'], passives: [{ type: 'tough', value: 10, desc: '+10% HP tối đa' }],
    summonCost: { gold: 260, items: [{ itemId: 'mat_orc_iron', qty: 4 }] }, summonTimeSec: 60, challengeLevel: 10, zone: 'binh_nguyen_orc',
    desc: 'Chiến binh Orc da xanh cầm chùy gai, gầm thét để thu hút đòn đánh.', lore: 'Doanh trại Orc chiếm giữ phía đông Bình Nguyên kể từ khi Bahamut thức tỉnh.',
    anims: { ...HUMANOID, attack: 'Weapon' }, scale: 0.6, expBase: 34, goldBase: 14, drops: [{ itemId: 'mat_orc_iron', chance: 60, qty: 1 }, { itemId: 'eq_armor_1', chance: 5, qty: 1 }, { itemId: 'mat_enhance_stone', chance: 25, qty: 1 }],
  }),
  sp({
    id: 'orc_warlord', name: 'Orc Đại Tướng', race: 'humanoid', isBoss: true, quality: 'purple', modelId: 'boss_orc_skull', role: 'Boss · Cuồng nộ · Phá giáp',
    baseStats: { hp: 650, patk: 46, matk: 10, pdef: 28, mdef: 22, spd: 40, crit: 8, acc: 98, dodge: 3, block: 12, critDmg: 160 },
    growth: { hp: 92, patk: 5, matk: 1, pdef: 4, mdef: 3, spd: 0.6 },
    basicSkill: 'boss_orc_smash', skills: ['boss_orc_armorbreak', 'boss_orc_warcry'], ultimate: 'boss_orc_quake', rageThreshold: 100,
    passives: [
      { type: 'enrageAtHalf', value: 30, value2: 20, desc: 'Dưới 50% HP: Cuồng Nộ +30% công, +20% tốc độ' },
      { type: 'reinforcements', value: 60, desc: 'Dưới 60% HP: gọi 1 Chiến Binh Orc tiếp viện (1 lần)' },
    ],
    bossAi: 'orc_warlord', summonCost: { gold: 1500, items: [{ itemId: 'mat_warlord_horn', qty: 1 }, { itemId: 'mat_orc_iron', qty: 10 }] }, summonTimeSec: 180, challengeLevel: 15, zone: 'binh_nguyen_orc',
    desc: 'Thủ lĩnh doanh trại Orc, khi nổi giận sức mạnh tăng vọt và chùy của hắn nghiền nát mọi lớp giáp.', lore: 'Mũ đầu lâu là chiến tích từ trận chiến với hiệp sĩ Gió Bắc mười năm trước.',
    anims: { ...HUMANOID, attack: 'Weapon', cast: 'Wave' }, scale: 0.95, expBase: 420, goldBase: 260,
    drops: [{ itemId: 'mat_warlord_horn', chance: 100, qty: 1 }, { itemId: 'eq_weapon_war_2', chance: 30, qty: 1 }, { itemId: 'eq_weapon_mage_2', chance: 30, qty: 1 }, { itemId: 'eq_weapon_rng_2', chance: 30, qty: 1 }, { itemId: 'eq_weapon_pri_2', chance: 30, qty: 1 }, { itemId: 'mat_enhance_stone', chance: 100, qty: 3 }, { itemId: 'gem_ruby', chance: 50, qty: 1 }],
  }),
  // ======================= Pet đặc biệt =======================
  sp({
    id: 'fire_fox', name: 'Cáo Lửa', race: 'beast', quality: 'blue', modelId: 'pet_red_fox', role: 'Sát thương phép',
    baseStats: { hp: 185, patk: 12, matk: 31, pdef: 10, mdef: 15, spd: 53, crit: 6, acc: 95, dodge: 8, block: 0, critDmg: 150 },
    growth: { hp: 28, patk: 1, matk: 4.3, pdef: 1.5, mdef: 2.1, spd: 0.9 },
    basicSkill: 'fox_ember', skills: ['fox_fireball'], ultimate: 'fox_ult', passives: [{ type: 'burnTouch', value: 15, desc: '15% gây Bỏng khi đánh thường' }],
    summonCost: { gold: 400, items: [{ itemId: 'mat_fox_fur', qty: 3 }] }, summonTimeSec: 90, challengeLevel: 8, zone: 'thanh_gio_bac', capturable: true,
    desc: 'Hồ ly mang tàn lửa của Long Ấn Hỏa. Người bạn đồng hành đầu tiên của hiệp sĩ.', lore: 'Truyền thuyết kể rằng chín đuôi của nó từng thắp lửa cho các ngọn tháp Long Ấn.',
    anims: { idle: 'ArmatureAction' }, scale: 0.32, tint: '#ff7a2f',
  }),
  sp({
    id: 'snow_yeti', name: 'Gấu Tuyết', race: 'beast', quality: 'blue', modelId: 'pet_yeti', role: 'Chống chịu',
    baseStats: { hp: 300, patk: 24, matk: 8, pdef: 24, mdef: 20, spd: 30, crit: 4, acc: 95, dodge: 2, block: 14, critDmg: 150 },
    growth: { hp: 48, patk: 3.2, matk: 0.8, pdef: 3.4, mdef: 3, spd: 0.4 },
    basicSkill: 'yeti_slam', skills: ['yeti_guard'], passives: [{ type: 'thorns', value: 15, desc: 'Phản 15% sát thương cận chiến' }],
    summonCost: { gold: 500, items: [{ itemId: 'mat_orc_iron', qty: 5 }] }, summonTimeSec: 120, challengeLevel: 10, zone: 'thanh_gio_bac',
    desc: 'Gấu tuyết hiền lành từ núi phương Bắc, thân thể dày như tường thành. (Thay thế tạm cho pet Gấu Trúc — xem HANDOVER.)', anims: HUMANOID, scale: 0.55,
  }),
  sp({
    id: 'robo_cat', name: 'Mèo Robot', race: 'sprite', quality: 'purple', modelId: 'pet_cat', role: 'Hỗ trợ · Lá chắn',
    baseStats: { hp: 210, patk: 10, matk: 28, pdef: 16, mdef: 22, spd: 48, crit: 5, acc: 95, dodge: 6, block: 0, critDmg: 150 },
    growth: { hp: 32, patk: 1, matk: 3.8, pdef: 2.2, mdef: 3, spd: 0.8 },
    basicSkill: 'cat_zap', skills: ['cat_barrier'], passives: [{ type: 'spellShield', value: 10, desc: 'Giảm 10% sát thương phép nhận vào' }],
    summonCost: { gold: 900, items: [{ itemId: 'mat_orc_iron', qty: 8 }, { itemId: 'mat_slime_gel', qty: 5 }] }, summonTimeSec: 150, challengeLevel: 12, zone: 'thanh_gio_bac',
    desc: 'Mèo cơ khí do thợ rèn Gió Bắc chế tạo, phát lưới năng lượng che chắn cả đội.', anims: BLOB, scale: 0.42, tint: '#b8c7d9', placeholderModel: true,
  }),
  // ======================= Rừng Hoa Linh (Map 2, Lv 16–25) =======================
  // Chỉ số cùng thang với Bình Nguyên Orc (base + growth × (cấp − 1)); cân bằng bằng tests/integration/rung-hoa-linh.test.ts.
  sp({
    id: 'shroom_sprite', name: 'Nấm Tinh', race: 'sprite', quality: 'green', modelId: 'mon_mushnub', role: 'Hồi phục toàn đội',
    baseStats: { hp: 190, patk: 14, matk: 24, pdef: 12, mdef: 15, spd: 33, crit: 3, acc: 95, dodge: 4, block: 0, critDmg: 150 },
    growth: { hp: 28, patk: 1.5, matk: 3.2, pdef: 1.7, mdef: 2.1, spd: 0.5 },
    basicSkill: 'shroom_spore', skills: ['shroom_heal'],
    summonCost: { gold: 900, items: [{ itemId: 'mat_spore_dust', qty: 4 }] }, summonTimeSec: 90, challengeLevel: 18, zone: 'rung_hoa_linh',
    desc: 'Tinh linh nấm của Rừng Hoa Linh. Phun bào tử độc và chữa lành cho đồng đội.', lore: 'Nấm Tinh mọc quanh rễ cây cổ thụ, nơi ma lực của Hoa Tiên Tử thấm xuống đất.',
    anims: BLOB, scale: 0.4, expBase: 40, goldBase: 16,
    drops: [{ itemId: 'mat_spore_dust', chance: 60, qty: 1 }, { itemId: 'eq_helm_3', chance: 3, qty: 1 }, { itemId: 'mat_enhance_stone', chance: 15, qty: 1 }],
  }),
  sp({
    id: 'arcane_bee', name: 'Ong Phép', race: 'beast', quality: 'blue', modelId: 'mon_armabee', role: 'Sát thương phép · Tốc độ',
    baseStats: { hp: 165, patk: 12, matk: 28, pdef: 10, mdef: 13, spd: 60, crit: 8, acc: 96, dodge: 12, block: 0, critDmg: 160 },
    growth: { hp: 24, patk: 1, matk: 4, pdef: 1.4, mdef: 1.8, spd: 1 },
    basicSkill: 'bee_sting', passives: [{ type: 'evasive', value: 8, desc: 'Né tránh +8%' }],
    summonCost: { gold: 1100, items: [{ itemId: 'mat_bee_stinger', qty: 4 }] }, summonTimeSec: 100, challengeLevel: 20, zone: 'rung_hoa_linh',
    desc: 'Ong mang ngòi ma lực, nhắm thẳng vào hàng sau.', lore: 'Đàn ong canh giữ những bông hoa khổng lồ, nơi mật hoa đã hóa thành ma thạch.',
    anims: FLYER, scale: 0.4, expBase: 44, goldBase: 17,
    drops: [{ itemId: 'mat_bee_stinger', chance: 55, qty: 1 }, { itemId: 'eq_boots_3', chance: 3, qty: 1 }, { itemId: 'gem_topaz', chance: 4, qty: 1 }],
  }),
  sp({
    id: 'man_eater', name: 'Cây Gai Ăn Thịt', race: 'demon', quality: 'blue', modelId: 'mon_cactoro', role: 'Chống chịu · Phản sát thương',
    baseStats: { hp: 290, patk: 29, matk: 8, pdef: 22, mdef: 14, spd: 30, crit: 5, acc: 95, dodge: 2, block: 8, critDmg: 150 },
    growth: { hp: 45, patk: 4, matk: 0.8, pdef: 3.1, mdef: 2, spd: 0.4 },
    basicSkill: 'orc_club', passives: [{ type: 'thorns', value: 20, desc: 'Phản 20% sát thương cận chiến nhận vào' }],
    summonCost: { gold: 1300, items: [{ itemId: 'mat_thorn_vine', qty: 5 }] }, summonTimeSec: 120, challengeLevel: 22, zone: 'rung_hoa_linh',
    desc: 'Cây gai biết đi, nuốt chửng lữ khách. Đánh cận chiến vào nó sẽ bị gai đâm ngược.', lore: 'Vốn là bụi xương rồng hiền lành ở bìa rừng, bị ma lực tha hóa nên trở nên hung dữ.',
    anims: HUMANOID, scale: 0.5, expBase: 50, goldBase: 20,
    drops: [{ itemId: 'mat_thorn_vine', chance: 60, qty: 1 }, { itemId: 'eq_armor_3', chance: 3, qty: 1 }, { itemId: 'eq_legs_3', chance: 3, qty: 1 }, { itemId: 'mat_enhance_stone', chance: 25, qty: 1 }],
  }),
  sp({
    id: 'flower_fairy', name: 'Hoa Tiên Tử', race: 'sprite', isBoss: true, quality: 'orange', modelId: 'mon_mushroomking', role: 'Boss · Triệu hồi · Hồi phục',
    baseStats: { hp: 900, patk: 20, matk: 52, pdef: 30, mdef: 38, spd: 44, crit: 8, acc: 98, dodge: 5, block: 0, critDmg: 160 },
    growth: { hp: 104, patk: 1.5, matk: 5.2, pdef: 3.6, mdef: 4.2, spd: 0.6 },
    basicSkill: 'fairy_petal', skills: ['fairy_bloom', 'fairy_vines'], ultimate: 'fairy_storm', rageThreshold: 100,
    passives: [{ type: 'regen', value: 4, desc: 'Hồi 4% HP tối đa mỗi lượt' }],
    bossAi: 'flower_fairy', summonCost: { gold: 4000, items: [{ itemId: 'mat_fairy_petal', qty: 1 }, { itemId: 'mat_spore_dust', qty: 10 }] }, summonTimeSec: 240, challengeLevel: 25, zone: 'rung_hoa_linh',
    desc: 'Nữ thần hoa bị ma lực của Bahamut làm tha hóa. Triệu hồi Nấm Tinh, trói chân và hồi phục rất mạnh — cần dồn sát thương và giải hiệu ứng.',
    lore: 'Hoa Tiên Tử từng ban phúc cho mùa màng của Gió Bắc. Khi rễ cây Thế Giới nhiễm độc, nàng quên mất mình là ai.',
    anims: HUMANOID, scale: 0.9, placeholderModel: true, expBase: 900, goldBase: 520,
    drops: [{ itemId: 'mat_fairy_petal', chance: 100, qty: 1 }, { itemId: 'eq_weapon_war_3', chance: 25, qty: 1 }, { itemId: 'eq_weapon_mage_3', chance: 25, qty: 1 }, { itemId: 'eq_weapon_rng_3', chance: 25, qty: 1 }, { itemId: 'eq_weapon_pri_3', chance: 25, qty: 1 }, { itemId: 'mat_enhance_stone', chance: 100, qty: 4 }, { itemId: 'gem_emerald', chance: 50, qty: 1 }],
  }),
  // ======================= Thung Lũng Thánh Quang (Map 3, Lv 26–35) =======================
  // Cùng thang chỉ số với khu 1–2 (D-015); cân bằng bằng tests/integration/thung-lung-thanh-quang.test.ts.
  sp({
    id: 'light_sprite', name: 'Tinh Linh Ánh Sáng', race: 'sprite', quality: 'blue', modelId: 'mon_hywirl', role: 'Sát thương phép · Câm lặng',
    baseStats: { hp: 175, patk: 10, matk: 30, pdef: 11, mdef: 16, spd: 52, crit: 7, acc: 97, dodge: 8, block: 0, critDmg: 160 },
    growth: { hp: 26, patk: 1, matk: 4.3, pdef: 1.5, mdef: 2.3, spd: 0.8 },
    basicSkill: 'sprite_light', skills: ['sprite_flash'],
    summonCost: { gold: 1600, items: [{ itemId: 'mat_light_mote', qty: 4 }] }, summonTimeSec: 120, challengeLevel: 28, zone: 'thung_lung_thanh_quang',
    desc: 'Tinh linh thuần khiết của thung lũng, nay bị bóng tối của Bahamut làm rối loạn. Chớp sáng của nó khiến cả hàng bị câm lặng.',
    lore: 'Tinh Linh Ánh Sáng sinh ra từ tia nắng đầu tiên chạm vào đỉnh núi tuyết mỗi sáng.',
    anims: FLYER, scale: 0.45, expBase: 48, goldBase: 19,
    drops: [{ itemId: 'mat_light_mote', chance: 60, qty: 1 }, { itemId: 'eq_helm_4', chance: 3, qty: 1 }, { itemId: 'gem_topaz', chance: 4, qty: 1 }],
  }),
  sp({
    id: 'lake_wraith', name: 'U Linh Hồ Gương', race: 'demon', quality: 'blue', modelId: 'mon_ghost', role: 'Lời nguyền · Suy yếu',
    baseStats: { hp: 200, patk: 12, matk: 27, pdef: 12, mdef: 18, spd: 46, crit: 5, acc: 96, dodge: 6, block: 0, critDmg: 150 },
    growth: { hp: 30, patk: 1.2, matk: 3.9, pdef: 1.6, mdef: 2.6, spd: 0.7 },
    basicSkill: 'ghost_curse', skills: ['wraith_wail'], passives: [{ type: 'evasive', value: 6, desc: 'Né tránh +6%' }],
    summonCost: { gold: 1800, items: [{ itemId: 'mat_wraith_essence', qty: 4 }] }, summonTimeSec: 120, challengeLevel: 30, zone: 'thung_lung_thanh_quang',
    desc: 'Linh hồn lữ khách chết đuối trong Hồ Gương. Lời nguyền của nó làm giảm hồi máu, tiếng than làm suy yếu cả đội.',
    lore: 'Người ta nói ai soi mặt xuống Hồ Gương vào đêm không trăng sẽ thấy U Linh đứng sau lưng mình.',
    anims: FLYER, scale: 0.45, expBase: 52, goldBase: 21,
    drops: [{ itemId: 'mat_wraith_essence', chance: 60, qty: 1 }, { itemId: 'eq_boots_4', chance: 3, qty: 1 }, { itemId: 'gem_sapphire', chance: 4, qty: 1 }],
  }),
  sp({
    id: 'crystal_golem', name: 'Golem Pha Lê', race: 'sprite', quality: 'purple', modelId: 'mon_goleling', role: 'Chống chịu · Lá chắn',
    baseStats: { hp: 330, patk: 30, matk: 8, pdef: 26, mdef: 20, spd: 24, crit: 4, acc: 95, dodge: 0, block: 12, critDmg: 150 },
    growth: { hp: 50, patk: 4.2, matk: 0.8, pdef: 3.6, mdef: 2.8, spd: 0.3 },
    basicSkill: 'golem_crush', skills: ['crystal_guard'],
    summonCost: { gold: 2400, items: [{ itemId: 'mat_crystal_shard', qty: 5 }] }, summonTimeSec: 150, challengeLevel: 32, zone: 'thung_lung_thanh_quang',
    desc: 'Golem kết tinh từ pha lê thánh. Rất chậm nhưng cực bền, dựng lá chắn pha lê che cả đội.',
    lore: 'Thợ mỏ của thung lũng từng dùng Golem Pha Lê để khai thác. Khi bóng tối lan tới, chúng quay sang tấn công chủ.',
    anims: FLYER, scale: 0.5, tint: '#9fd6ff', placeholderModel: true, expBase: 58, goldBase: 23,
    drops: [{ itemId: 'mat_crystal_shard', chance: 60, qty: 1 }, { itemId: 'eq_armor_4', chance: 3, qty: 1 }, { itemId: 'eq_legs_4', chance: 3, qty: 1 }, { itemId: 'mat_enhance_stone', chance: 25, qty: 1 }],
  }),
  sp({
    id: 'unicorn', name: 'Độc Giác Thú', race: 'beast', isBoss: true, quality: 'orange', modelId: 'mount_horse', role: 'Boss · Thánh quang · Câm lặng',
    baseStats: { hp: 1500, patk: 40, matk: 48, pdef: 36, mdef: 44, spd: 52, crit: 10, acc: 98, dodge: 6, block: 0, critDmg: 165 },
    growth: { hp: 165, patk: 4.4, matk: 5.4, pdef: 4, mdef: 4.6, spd: 0.6 },
    basicSkill: 'unicorn_horn', skills: ['unicorn_charge', 'unicorn_radiance'], ultimate: 'unicorn_judgement', rageThreshold: 100,
    passives: [{ type: 'regen', value: 2, desc: 'Hồi 2% HP tối đa mỗi lượt' }],
    bossAi: 'unicorn', summonCost: { gold: 6000, items: [{ itemId: 'mat_unicorn_horn', qty: 1 }, { itemId: 'mat_light_mote', qty: 10 }] }, summonTimeSec: 300, challengeLevel: 35, zone: 'thung_lung_thanh_quang',
    desc: 'Thần thú hộ vệ thung lũng, bị ma lực của Bahamut biến ánh sáng thành cơn thịnh nộ. Húc phá hàng ngang, hồi phục cả phe và làm câm lặng toàn đội — nên mang Long Ấn Phong hoặc pet giải hiệu ứng.',
    lore: 'Sừng của Độc Giác Thú từng là ngọn đèn dẫn đường cho lữ khách vượt núi tuyết. Giờ ánh sáng ấy chói tới mức thiêu đốt.',
    anims: { idle: 'Idle', walk: 'Walk', attack: 'Jump', cast: 'Jump', death: 'Death', victory: 'Jump' }, scale: 2.6, tint: '#f4f1ff', placeholderModel: true, expBase: 1200, goldBase: 700,
    drops: [{ itemId: 'mat_unicorn_horn', chance: 100, qty: 1 }, { itemId: 'eq_weapon_war_4', chance: 25, qty: 1 }, { itemId: 'eq_weapon_mage_4', chance: 25, qty: 1 }, { itemId: 'eq_weapon_rng_4', chance: 25, qty: 1 }, { itemId: 'eq_weapon_pri_4', chance: 25, qty: 1 }, { itemId: 'mat_enhance_stone', chance: 100, qty: 5 }, { itemId: 'gem_topaz', chance: 50, qty: 1 }],
  }),
  // ======================= Sa Mạc Vĩnh Hằng (Map 4) =======================
  sp({ id: 'tomb_guard', name: 'Vệ Binh Lăng Mộ', race: 'demon', quality: 'blue', modelId: 'mon_skeleton_warrior', role: 'Cận chiến', baseStats: { hp: 2600, patk: 210, matk: 60, pdef: 170, mdef: 120, spd: 55 }, growth: { hp: 70, patk: 5, matk: 1.5, pdef: 4, mdef: 3, spd: 0.6 }, basicSkill: 'skel_slash', summonCost: { gold: 3200, items: [] }, challengeLevel: 40, zone: 'sa_mac_vinh_hang', desc: 'Bộ xương canh giữ lăng mộ cổ.', anims: KAYKIT, scale: 0.5 }),
  sp({ id: 'desert_spider', name: 'Bọ Cạp Cát', race: 'beast', quality: 'green', modelId: 'mon_spider', role: 'Gây độc', baseStats: { hp: 2100, patk: 200, matk: 40, pdef: 130, mdef: 100, spd: 70 }, growth: { hp: 60, patk: 5, matk: 1, pdef: 3, mdef: 2.4, spd: 0.8 }, basicSkill: 'snake_bite', summonCost: { gold: 3000, items: [] }, challengeLevel: 38, zone: 'sa_mac_vinh_hang', desc: 'Sinh vật độc của sa mạc.', anims: { idle: 'Spider_Idle', walk: 'Spider_Walk', attack: 'Spider_Attack', death: 'Spider_Death' }, scale: 0.35, placeholderModel: true }),
  sp({ id: 'mummy_king', name: 'Xác Ướp Vương', race: 'demon', isBoss: true, quality: 'orange', modelId: 'mon_skeleton_mage', role: 'Boss · Lời nguyền · Triệu hồi', baseStats: { hp: 16000, patk: 200, matk: 320, pdef: 200, mdef: 240, spd: 60 }, growth: { hp: 300, patk: 5, matk: 8, pdef: 5, mdef: 6, spd: 0.6 }, basicSkill: 'ghost_curse', bossAi: 'mummy_king', summonCost: { gold: 15000, items: [] }, challengeLevel: 45, zone: 'sa_mac_vinh_hang', desc: 'Vị vua cổ đại trỗi dậy từ kim tự tháp.', anims: KAYKIT, scale: 0.9, placeholderModel: true }),
  // ======================= Đền Thờ Xà Nữ (Map 5) =======================
  sp({ id: 'venom_snake', name: 'Rắn Độc', race: 'beast', quality: 'blue', modelId: 'mon_snake', role: 'Gây độc', baseStats: { hp: 3000, patk: 260, matk: 60, pdef: 180, mdef: 160, spd: 75 }, growth: { hp: 70, patk: 5, matk: 1, pdef: 4, mdef: 3, spd: 0.8 }, basicSkill: 'snake_bite', summonCost: { gold: 4500, items: [] }, challengeLevel: 48, zone: 'den_tho_xa_nu', desc: 'Rắn độc canh giữ đền.', anims: { idle: 'Snake_Idle', walk: 'Snake_Walk', attack: 'Snake_Attack' }, scale: 0.45 }),
  sp({ id: 'medusa', name: 'Medusa', race: 'demon', isBoss: true, quality: 'red', modelId: 'mon_bluedemon', role: 'Boss · Hóa đá · Khống chế', baseStats: { hp: 26000, patk: 300, matk: 380, pdef: 260, mdef: 280, spd: 70 }, growth: { hp: 400, patk: 6, matk: 8, pdef: 6, mdef: 6, spd: 0.6 }, basicSkill: 'snake_bite', bossAi: 'medusa', summonCost: { gold: 30000, items: [] }, challengeLevel: 55, zone: 'den_tho_xa_nu', desc: 'Xà nữ với ánh nhìn hóa đá.', anims: { idle: 'Idle' }, scale: 0.9, placeholderModel: true }),
  // ======================= Long Vực Hắc Ám (Map 6) =======================
  sp({ id: 'fire_imp', name: 'Quỷ Lửa', race: 'demon', quality: 'purple', modelId: 'mon_demon', role: 'Sát thương phép', baseStats: { hp: 3600, patk: 120, matk: 420, pdef: 200, mdef: 240, spd: 80 }, growth: { hp: 80, patk: 3, matk: 8, pdef: 4, mdef: 5, spd: 0.8 }, basicSkill: 'demon_flame', summonCost: { gold: 6000, items: [] }, challengeLevel: 57, zone: 'long_vuc_hac_am', desc: 'Quỷ lửa từ miệng núi lửa.', anims: HUMANOID, scale: 0.5 }),
  sp({ id: 'dragon_whelp', name: 'Rồng Con', race: 'dragonkin', quality: 'purple', modelId: 'mon_dragon_baby', role: 'Sát thương diện rộng', baseStats: { hp: 3800, patk: 380, matk: 380, pdef: 230, mdef: 230, spd: 78 }, growth: { hp: 80, patk: 7, matk: 7, pdef: 4, mdef: 4, spd: 0.8 }, basicSkill: 'dragon_claw', skills: ['dragon_breath'], summonCost: { gold: 6500, items: [] }, challengeLevel: 58, zone: 'long_vuc_hac_am', desc: 'Rồng non của Long Vực.', anims: FLYER, scale: 0.45 }),
  sp({ id: 'ice_dragon', name: 'Rồng Băng', race: 'dragonkin', quality: 'orange', modelId: 'pet_ice_dragon', role: 'Khống chế', baseStats: { hp: 320, patk: 26, matk: 40, pdef: 20, mdef: 26, spd: 56 }, growth: { hp: 52, patk: 3, matk: 5.6, pdef: 2.8, mdef: 3.4, spd: 0.9 }, basicSkill: 'dragon_claw', skills: ['dragon_breath'], ultimate: 'icedragon_ult', summonCost: { gold: 20000, items: [] }, summonTimeSec: 600, challengeLevel: 30, zone: 'thung_lung_thanh_quang', desc: 'Rồng băng tộc cổ, hơi thở đóng băng cả dòng sông.', anims: DRAGON, scale: 0.22 }),
  sp({ id: 'fire_dragon', name: 'Rồng Lửa', race: 'dragonkin', quality: 'orange', modelId: 'pet_fire_dragon', role: 'Sát thương diện rộng', baseStats: { hp: 330, patk: 30, matk: 44, pdef: 20, mdef: 22, spd: 54 }, growth: { hp: 52, patk: 3.4, matk: 6, pdef: 2.6, mdef: 3, spd: 0.9 }, basicSkill: 'dragon_claw', skills: ['dragon_breath'], ultimate: 'firedragon_ult', summonCost: { gold: 22000, items: [] }, summonTimeSec: 600, challengeLevel: 50, zone: 'long_vuc_hac_am', desc: 'Rồng lửa sinh ra từ dung nham Long Vực.', anims: DRAGON, scale: 0.22 }),
  sp({ id: 'bahamut', name: 'Bahamut', race: 'dragonkin', isBoss: true, quality: 'red', modelId: 'boss_shadow_dragon', role: 'Boss tối thượng · Nhiều giai đoạn', baseStats: { hp: 120000, patk: 520, matk: 620, pdef: 340, mdef: 340, spd: 85 }, growth: { hp: 0, patk: 0, matk: 0, pdef: 0, mdef: 0, spd: 0 }, basicSkill: 'dragon_claw', skills: ['dragon_breath'], ultimate: 'bahamut_inferno', bossAi: 'bahamut', capturable: false, summonCost: { gold: 0, items: [] }, challengeLevel: 60, zone: 'long_vuc_hac_am', desc: 'Hắc long cổ đại đã thức tỉnh, nguồn gốc của ma lực xâm thực.', anims: DRAGON, scale: 0.4 }),
];

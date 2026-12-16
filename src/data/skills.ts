import type { SkillDef } from './schema';

type S = Partial<SkillDef> & Pick<SkillDef, 'id' | 'name' | 'desc' | 'kind'>;
const d = (s: S): SkillDef =>
  ({
    damageType: 'physical', target: 'enemy', pattern: 'single', priority: 'front', power: 1, powerPerLevel: 0.05, hits: 1,
    cooldown: 0, initialCooldown: 0, effects: [], maxLevel: 10, unlockLevel: 1, anim: 'melee', vfx: 'slash', ...s,
  }) as SkillDef;

/**
 * Kỹ năng. Kỹ năng nghề nghiệp là thiết kế mở rộng từ vai trò nghề gốc của Tamer Saga (xem docs/REFERENCE_RESEARCH.md).
 * Mọi thông số có thể chỉnh trong Game Data Editor.
 */
export const SKILLS: SkillDef[] = [
  // ===== Chiến sĩ =====
  d({ id: 'war_basic', name: 'Chém Thường', desc: 'Chém một mục tiêu ở tiền tuyến.', kind: 'basic', power: 1.0, anim: 'melee', vfx: 'slash' }),
  d({ id: 'war_passive', name: 'Kiên Cường', desc: 'Khi HP dưới 50%, phòng thủ vật lý và phép tăng 30%.', kind: 'passive', passive: { type: 'lowHpDefense', value: 30, value2: 50 } }),
  d({ id: 'war_cleave', name: 'Trảm Kích', desc: 'Chém mạnh vào mục tiêu và các ô liền kề (vùng nhỏ).', kind: 'active', pattern: 'area', power: 0.85, powerPerLevel: 0.06, cooldown: 2, initialCooldown: 1, anim: 'melee', vfx: 'cleave' }),
  d({
    id: 'war_shield', name: 'Khiên Thánh', desc: 'Tạo lá chắn cho bản thân và đồng đội yếu nhất, đồng thời khiêu khích kẻ địch.', kind: 'active', target: 'self', pattern: 'single',
    damageType: 'none', power: 0, cooldown: 3, initialCooldown: 1, unlockLevel: 3, anim: 'buff', vfx: 'holyShield',
    effects: [
      { type: 'shield', value: 0.12, valuePerLevel: 0.01, target: 'self', basis: 'maxHp' },
      { type: 'shield', value: 0.16, valuePerLevel: 0.012, target: 'lowestAlly', basis: 'maxHp' },
      { type: 'status', status: 'taunt', duration: 2, target: 'self' },
    ],
  }),
  d({
    id: 'war_ult', name: 'Kiếm Vũ', desc: 'Tuyệt kỹ: lốc kiếm chém toàn bộ hàng ngang, giảm 25% phòng thủ trong 2 lượt.', kind: 'ultimate', pattern: 'row', power: 1.6, powerPerLevel: 0.08,
    anim: 'slam', vfx: 'bladeDance', effects: [{ type: 'status', status: 'defDown', value: 25, duration: 2, target: 'hit' }],
  }),
  // ===== Pháp sư =====
  d({ id: 'mage_basic', name: 'Ma Đạn', desc: 'Bắn một viên ma lực.', kind: 'basic', damageType: 'magical', power: 1.0, anim: 'ranged', vfx: 'arcaneBolt', priority: 'front' }),
  d({ id: 'mage_passive', name: 'Ma Lực Cộng Hưởng', desc: 'Mỗi điểm Rage tích lũy tăng 0.25% công phép.', kind: 'passive', passive: { type: 'rageMagic', value: 0.25 } }),
  d({
    id: 'mage_fireball', name: 'Hỏa Cầu', desc: 'Quả cầu lửa nổ vùng nhỏ, 40% gây Bỏng 2 lượt.', kind: 'active', damageType: 'magical', pattern: 'area', power: 0.9, powerPerLevel: 0.06, cooldown: 2, initialCooldown: 1,
    anim: 'cast', vfx: 'fireball', effects: [{ type: 'status', status: 'burn', chance: 40, duration: 2, value: 0.25, target: 'hit' }],
  }),
  d({
    id: 'mage_frost', name: 'Băng Phong', desc: 'Gió băng quét hàng ngang, làm Chậm 2 lượt, 20% Đóng Băng 1 lượt.', kind: 'active', damageType: 'magical', pattern: 'row', power: 0.7, powerPerLevel: 0.05, cooldown: 3, initialCooldown: 2, unlockLevel: 3,
    anim: 'cast', vfx: 'frost', effects: [{ type: 'status', status: 'slow', chance: 80, duration: 2, value: 30, target: 'hit' }, { type: 'status', status: 'freeze', chance: 20, duration: 1, target: 'hit' }],
  }),
  d({
    id: 'mage_ult', name: 'Lôi Vân Thiên Nộ', desc: 'Tuyệt kỹ: sấm sét giáng xuống toàn bộ đội hình địch, 15% Choáng.', kind: 'ultimate', damageType: 'magical', pattern: 'all', power: 1.15, powerPerLevel: 0.07,
    anim: 'cast', vfx: 'thunderstorm', effects: [{ type: 'status', status: 'stun', chance: 15, duration: 1, target: 'hit' }],
  }),
  // ===== Xạ thủ =====
  d({ id: 'rng_basic', name: 'Bắn Tên', desc: 'Bắn mục tiêu có tỷ lệ HP thấp nhất.', kind: 'basic', power: 1.0, priority: 'lowestHpPct', anim: 'ranged', vfx: 'arrow' }),
  d({ id: 'rng_passive', name: 'Ưng Nhãn', desc: 'Tăng 10% chính xác và 10% chí mạng.', kind: 'passive', passive: { type: 'eagleEye', value: 10, value2: 10 } }),
  d({ id: 'rng_multishot', name: 'Liên Xạ', desc: 'Loạt tên tấn công mục tiêu và các ô lân cận.', kind: 'active', pattern: 'area', power: 0.8, powerPerLevel: 0.05, cooldown: 2, initialCooldown: 1, anim: 'ranged', vfx: 'multishot' }),
  d({
    id: 'rng_bind', name: 'Trói Buộc', desc: 'Tên trói gây sát thương và làm Chậm 2 lượt; từ cấp 3 có 25% Choáng.', kind: 'active', power: 1.1, powerPerLevel: 0.06, priority: 'highestAtk', cooldown: 3, initialCooldown: 1, unlockLevel: 3,
    anim: 'ranged', vfx: 'bindArrow', effects: [{ type: 'status', status: 'slow', duration: 2, value: 40, target: 'hit' }, { type: 'status', status: 'stun', chance: 25, duration: 1, target: 'hit', minLevel: 3 }],
  }),
  d({ id: 'rng_ult', name: 'Xuyên Tâm Tiễn', desc: 'Tuyệt kỹ: mũi tên xuyên phá toàn bộ hàng dọc đối phương.', kind: 'ultimate', pattern: 'column', power: 1.75, powerPerLevel: 0.08, priority: 'lane', anim: 'ranged', vfx: 'pierceArrow' }),
  // ===== Mục sư =====
  d({ id: 'pri_basic', name: 'Thánh Trượng', desc: 'Đánh phép ánh sáng lên một mục tiêu.', kind: 'basic', damageType: 'magical', power: 0.9, anim: 'ranged', vfx: 'holyBolt' }),
  d({ id: 'pri_passive', name: 'Ân Phúc', desc: 'Tăng 20% hiệu quả hồi máu và lá chắn.', kind: 'passive', passive: { type: 'healBoost', value: 20 } }),
  d({
    id: 'pri_smite', name: 'Thánh Quang', desc: 'Cột sáng gây sát thương phép vùng nhỏ, 20% Câm Lặng 1 lượt.', kind: 'active', damageType: 'magical', pattern: 'area', power: 0.75, powerPerLevel: 0.05, cooldown: 2, initialCooldown: 1,
    anim: 'cast', vfx: 'holyLight', effects: [{ type: 'status', status: 'silence', chance: 20, duration: 1, target: 'hit' }],
  }),
  d({
    id: 'pri_heal', name: 'Chữa Lành', desc: 'Hồi máu đồng minh yếu nhất. Cấp 2: giải 1 hiệu ứng bất lợi. Cấp 4: hồi sinh 1 đồng minh (1 lần/trận).', kind: 'active', target: 'ally', damageType: 'none', power: 0, cooldown: 2, unlockLevel: 3, aiHealBelow: 70,
    anim: 'cast', vfx: 'heal', effects: [
      { type: 'heal', value: 1.6, valuePerLevel: 0.12, target: 'lowestAlly' },
      { type: 'cleanse', value: 1, target: 'lowestAlly', minLevel: 2 },
      { type: 'revive', value: 0.3, target: 'deadAlly', minLevel: 4, basis: 'targetMaxHp' },
    ],
  }),
  d({
    id: 'pri_ult', name: 'Ánh Sáng Bình Minh', desc: 'Tuyệt kỹ: hồi máu toàn đội còn sống và ban lá chắn bảo hộ 2 lượt.', kind: 'ultimate', target: 'ally', pattern: 'all', damageType: 'none', power: 0,
    anim: 'cast', vfx: 'dawn', effects: [{ type: 'heal', value: 1.2, valuePerLevel: 0.08, target: 'allies' }, { type: 'shield', value: 0.6, valuePerLevel: 0.04, target: 'allies' }, { type: 'status', status: 'defUp', value: 15, duration: 2, target: 'allies' }],
  }),

  // ===== Quái / Pet Bình Nguyên Orc =====
  d({ id: 'slime_bite', name: 'Nuốt Chửng', desc: 'Cắn bằng thân nhầy.', kind: 'basic', power: 0.9, anim: 'melee', vfx: 'splash' }),
  d({ id: 'slime_mend', name: 'Dịch Nhầy Hồi Phục', desc: 'Hồi máu cho đồng minh yếu nhất.', kind: 'active', target: 'ally', damageType: 'none', power: 0, cooldown: 3, aiHealBelow: 65, anim: 'buff', vfx: 'heal', effects: [{ type: 'heal', value: 1.3, valuePerLevel: 0.1, target: 'lowestAlly' }] }),
  d({ id: 'wolf_bite', name: 'Cắn Xé', desc: 'Lao vào mục tiêu yếu nhất.', kind: 'basic', power: 1.0, priority: 'lowestHpPct', anim: 'melee', vfx: 'claw' }),
  d({ id: 'wolf_rend', name: 'Xé Xác', desc: 'Cú vồ hiểm, sát thương lớn lên một mục tiêu.', kind: 'active', power: 1.45, powerPerLevel: 0.07, cooldown: 2, initialCooldown: 1, priority: 'lowestHpPct', anim: 'melee', vfx: 'claw' }),
  d({ id: 'goblin_spear', name: 'Đâm Giáo', desc: 'Đâm giáo vào tiền tuyến.', kind: 'basic', power: 0.9, anim: 'melee', vfx: 'stab' }),
  d({ id: 'goblin_poison', name: 'Phi Tiêu Độc', desc: 'Gây Trúng Độc 3 lượt.', kind: 'active', power: 0.7, priority: 'back', cooldown: 2, anim: 'ranged', vfx: 'poisonDart', effects: [{ type: 'status', status: 'poison', chance: 85, duration: 3, value: 0.3, target: 'hit' }] }),
  d({ id: 'orc_club', name: 'Đập Chùy', desc: 'Nện chùy gai.', kind: 'basic', power: 1.1, anim: 'melee', vfx: 'smash' }),
  d({ id: 'orc_roar', name: 'Gầm Thét', desc: 'Khiêu khích kẻ địch và tăng 30% phòng thủ 2 lượt.', kind: 'active', target: 'self', damageType: 'none', power: 0, cooldown: 3, anim: 'buff', vfx: 'roar', effects: [{ type: 'status', status: 'taunt', duration: 2, target: 'self' }, { type: 'status', status: 'defUp', value: 30, duration: 2, target: 'self' }] }),
  d({ id: 'fox_ember', name: 'Tàn Lửa', desc: 'Bắn đốm lửa phép.', kind: 'basic', damageType: 'magical', power: 1.0, anim: 'ranged', vfx: 'ember' }),
  d({ id: 'fox_fireball', name: 'Hồ Hỏa', desc: 'Lửa hồ ly nổ vùng nhỏ, 50% gây Bỏng.', kind: 'active', damageType: 'magical', pattern: 'area', power: 0.8, cooldown: 2, initialCooldown: 1, anim: 'cast', vfx: 'fireball', effects: [{ type: 'status', status: 'burn', chance: 50, duration: 2, value: 0.25, target: 'hit' }] }),
  d({ id: 'fox_ult', name: 'Cửu Vĩ Liệt Diễm', desc: 'Tuyệt kỹ pet: biển lửa thiêu toàn bộ đội hình địch.', kind: 'ultimate', damageType: 'magical', pattern: 'all', power: 0.85, anim: 'cast', vfx: 'inferno', effects: [{ type: 'status', status: 'burn', chance: 35, duration: 2, value: 0.2, target: 'hit' }] }),
  d({ id: 'yeti_slam', name: 'Đấm Băng', desc: 'Đấm mạnh.', kind: 'basic', power: 1.0, anim: 'melee', vfx: 'smash' }),
  d({ id: 'yeti_guard', name: 'Thân Băng Giáp', desc: 'Khiêu khích và tạo lá chắn băng.', kind: 'active', target: 'self', damageType: 'none', power: 0, cooldown: 3, anim: 'buff', vfx: 'frostShield', effects: [{ type: 'status', status: 'taunt', duration: 2, target: 'self' }, { type: 'shield', value: 0.2, target: 'self', basis: 'maxHp' }] }),
  d({ id: 'cat_zap', name: 'Tia Điện', desc: 'Phóng tia điện.', kind: 'basic', damageType: 'magical', power: 0.85, anim: 'ranged', vfx: 'zap' }),
  d({ id: 'cat_barrier', name: 'Lưới Năng Lượng', desc: 'Tạo lá chắn cho toàn đội.', kind: 'active', target: 'ally', pattern: 'all', damageType: 'none', power: 0, cooldown: 4, initialCooldown: 1, anim: 'buff', vfx: 'barrier', effects: [{ type: 'shield', value: 0.45, valuePerLevel: 0.03, target: 'allies' }] }),
  // ===== Boss Orc Đại Tướng =====
  d({ id: 'boss_orc_smash', name: 'Trọng Chùy', desc: 'Nện chùy khổng lồ.', kind: 'basic', power: 1.0, anim: 'melee', vfx: 'smash' }),
  d({ id: 'boss_orc_armorbreak', name: 'Phá Giáp', desc: 'Đòn nặng giảm 30% phòng thủ mục tiêu 2 lượt.', kind: 'active', power: 1.55, cooldown: 3, initialCooldown: 1, anim: 'slam', vfx: 'armorBreak', effects: [{ type: 'status', status: 'defDown', value: 30, duration: 2, target: 'hit' }] }),
  d({ id: 'boss_orc_warcry', name: 'Hiệu Lệnh Chiến', desc: 'Tăng 25% công cho toàn quân Orc 2 lượt.', kind: 'active', target: 'ally', pattern: 'all', damageType: 'none', power: 0, cooldown: 4, initialCooldown: 2, anim: 'buff', vfx: 'warcry', effects: [{ type: 'status', status: 'atkUp', value: 25, duration: 2, target: 'allies' }] }),
  d({ id: 'boss_orc_quake', name: 'Địa Chấn Cuồng Nộ', desc: 'Tuyệt kỹ: dậm đất phá hàng ngang, 35% Choáng.', kind: 'ultimate', pattern: 'row', power: 1.35, anim: 'slam', vfx: 'quake', effects: [{ type: 'status', status: 'stun', chance: 35, duration: 1, target: 'hit' }] }),

  // ===== Quái các map sau (dữ liệu sẵn sàng cho Phase 3) =====
  d({ id: 'shroom_spore', name: 'Bào Tử', desc: 'Phun bào tử độc.', kind: 'basic', damageType: 'magical', power: 0.9, anim: 'ranged', vfx: 'spore', effects: [{ type: 'status', status: 'poison', chance: 20, duration: 2, value: 0.2, target: 'hit' }] }),
  d({ id: 'shroom_heal', name: 'Nấm Linh Chi', desc: 'Hồi máu toàn đội.', kind: 'active', target: 'ally', pattern: 'all', damageType: 'none', power: 0, cooldown: 3, aiHealBelow: 75, anim: 'buff', vfx: 'heal', effects: [{ type: 'heal', value: 0.7, target: 'allies' }] }),
  // Hoa Tiên Tử (boss Rừng Hoa Linh)
  d({ id: 'fairy_petal', name: 'Cánh Hoa Phép', desc: 'Bắn cánh hoa ma lực vào hàng sau.', kind: 'basic', damageType: 'magical', power: 1.0, priority: 'back', anim: 'ranged', vfx: 'spore' }),
  d({ id: 'fairy_vines', name: 'Dây Leo Trói Buộc', desc: 'Dây leo quét một cột, làm chậm 30% trong 2 lượt, 20% Choáng.', kind: 'active', damageType: 'magical', pattern: 'column', power: 0.9, cooldown: 3, initialCooldown: 1, anim: 'cast', vfx: 'curse', effects: [{ type: 'status', status: 'slow', value: 30, duration: 2, target: 'hit' }, { type: 'status', status: 'stun', chance: 20, duration: 1, target: 'hit' }] }),
  d({ id: 'fairy_bloom', name: 'Hoa Nở Hồi Xuân', desc: 'Hồi máu cho toàn bộ phe mình.', kind: 'active', target: 'ally', pattern: 'all', damageType: 'none', power: 0, cooldown: 4, initialCooldown: 2, aiHealBelow: 70, anim: 'buff', vfx: 'heal', effects: [{ type: 'heal', value: 0.6, target: 'allies' }] }),
  d({ id: 'fairy_storm', name: 'Bão Phấn Hoa', desc: 'Tuyệt kỹ: bão phấn hoa đánh toàn bộ đối thủ, 30% Trúng độc 2 lượt.', kind: 'ultimate', damageType: 'magical', pattern: 'all', power: 0.85, anim: 'cast', vfx: 'pollen', effects: [{ type: 'status', status: 'poison', chance: 30, duration: 2, value: 0.3, target: 'hit' }] }),
  d({ id: 'bee_sting', name: 'Châm Phép', desc: 'Ngòi châm ma lực.', kind: 'basic', damageType: 'magical', power: 1.05, priority: 'back', anim: 'melee', vfx: 'zap' }),
  d({ id: 'sprite_light', name: 'Tia Linh Quang', desc: 'Tia sáng tinh linh.', kind: 'basic', damageType: 'magical', power: 1.0, anim: 'ranged', vfx: 'holyBolt' }),
  d({ id: 'golem_crush', name: 'Nghiền Pha Lê', desc: 'Đè nát mục tiêu.', kind: 'basic', power: 1.1, anim: 'melee', vfx: 'smash' }),
  // Thung Lũng Thánh Quang (khu 3)
  d({ id: 'sprite_flash', name: 'Chớp Thánh Quang', desc: 'Chớp sáng quét một hàng ngang, 25% Câm lặng 1 lượt.', kind: 'active', damageType: 'magical', pattern: 'row', power: 0.75, cooldown: 3, initialCooldown: 1, anim: 'cast', vfx: 'holyLight', effects: [{ type: 'status', status: 'silence', chance: 25, duration: 1, target: 'hit' }] }),
  d({ id: 'wraith_wail', name: 'Tiếng Than Hồ Gương', desc: 'Tiếng than đánh toàn bộ đối thủ, 40% Giảm công 15% trong 2 lượt.', kind: 'active', damageType: 'magical', pattern: 'all', power: 0.55, cooldown: 4, initialCooldown: 2, anim: 'cast', vfx: 'curse', effects: [{ type: 'status', status: 'atkDown', value: 15, chance: 40, duration: 2, target: 'hit' }] }),
  d({ id: 'crystal_guard', name: 'Khiên Pha Lê', desc: 'Dựng lá chắn pha lê cho cả phe, mỗi đồng đội nhận lá chắn bằng 12% HP tối đa của mình.', kind: 'active', target: 'ally', pattern: 'all', damageType: 'none', power: 0, cooldown: 4, initialCooldown: 1, anim: 'buff', vfx: 'barrier', effects: [{ type: 'shield', value: 0.12, basis: 'targetMaxHp', target: 'allies' }] }),
  // Độc Giác Thú (boss Thung Lũng Thánh Quang)
  d({ id: 'unicorn_horn', name: 'Sừng Thánh', desc: 'Húc sừng vào mục tiêu hàng đầu.', kind: 'basic', power: 1.05, anim: 'melee', vfx: 'slash' }),
  d({ id: 'unicorn_charge', name: 'Xung Phong Thánh Quang', desc: 'Lao qua cả hàng ngang, 25% Choáng 1 lượt.', kind: 'active', pattern: 'row', power: 1.0, cooldown: 3, initialCooldown: 1, anim: 'slam', vfx: 'quake', effects: [{ type: 'status', status: 'stun', chance: 25, duration: 1, target: 'hit' }] }),
  d({ id: 'unicorn_radiance', name: 'Hào Quang Thanh Tẩy', desc: 'Hồi máu và giải hiệu ứng bất lợi cho cả phe.', kind: 'active', target: 'ally', pattern: 'all', damageType: 'none', power: 0, cooldown: 4, initialCooldown: 2, aiHealBelow: 65, anim: 'buff', vfx: 'dawn', effects: [{ type: 'heal', value: 0.55, target: 'allies' }, { type: 'cleanse', value: 2, target: 'allies' }] }),
  d({ id: 'unicorn_judgement', name: 'Phán Quyết Lăng Kính', desc: 'Tuyệt kỹ: cột sáng lăng kính đánh toàn bộ đối thủ, 30% Câm lặng 1 lượt.', kind: 'ultimate', damageType: 'magical', pattern: 'all', power: 0.9, anim: 'cast', vfx: 'prism', effects: [{ type: 'status', status: 'silence', chance: 30, duration: 1, target: 'hit' }] }),
  d({ id: 'ghost_curse', name: 'Lời Nguyền', desc: 'Nguyền rủa giảm hồi máu.', kind: 'basic', damageType: 'magical', power: 0.95, anim: 'ranged', vfx: 'curse', effects: [{ type: 'status', status: 'curse', chance: 40, duration: 2, target: 'hit' }] }),
  d({ id: 'snake_bite', name: 'Nanh Độc', desc: 'Cắn gây độc.', kind: 'basic', power: 0.95, anim: 'melee', vfx: 'poisonDart', effects: [{ type: 'status', status: 'poison', chance: 35, duration: 2, value: 0.25, target: 'hit' }] }),
  d({ id: 'demon_flame', name: 'Hỏa Ngục', desc: 'Phun lửa địa ngục.', kind: 'basic', damageType: 'magical', power: 1.05, anim: 'cast', vfx: 'fireball', effects: [{ type: 'status', status: 'burn', chance: 30, duration: 2, value: 0.25, target: 'hit' }] }),
  d({ id: 'dragon_breath', name: 'Long Tức', desc: 'Hơi thở rồng quét vùng nhỏ.', kind: 'active', damageType: 'magical', pattern: 'area', power: 1.0, cooldown: 2, anim: 'cast', vfx: 'breath' }),
  d({ id: 'dragon_claw', name: 'Long Trảo', desc: 'Vuốt rồng.', kind: 'basic', power: 1.05, anim: 'melee', vfx: 'claw' }),
  d({ id: 'icedragon_ult', name: 'Băng Long Phong Bạo', desc: 'Bão băng toàn đội hình, 30% Đóng Băng.', kind: 'ultimate', damageType: 'magical', pattern: 'all', power: 0.9, anim: 'cast', vfx: 'frost', effects: [{ type: 'status', status: 'freeze', chance: 30, duration: 1, target: 'hit' }] }),
  d({ id: 'firedragon_ult', name: 'Liệt Hỏa Long Tức', desc: 'Lửa rồng thiêu hàng dọc.', kind: 'ultimate', damageType: 'magical', pattern: 'column', power: 1.6, anim: 'cast', vfx: 'breath', effects: [{ type: 'status', status: 'burn', chance: 60, duration: 2, value: 0.3, target: 'hit' }] }),
  d({ id: 'bahamut_inferno', name: 'Hắc Long Diệt Thế', desc: 'Long tức hắc diễm thiêu toàn đội.', kind: 'ultimate', damageType: 'magical', pattern: 'all', power: 1.4, anim: 'cast', vfx: 'inferno', effects: [{ type: 'status', status: 'burn', chance: 70, duration: 3, value: 0.35, target: 'hit' }] }),
  d({ id: 'skel_slash', name: 'Kiếm Cốt', desc: 'Chém bằng kiếm xương.', kind: 'basic', power: 1.0, anim: 'melee', vfx: 'slash' }),
];

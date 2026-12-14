import type { ClassDef } from './schema';

/**
 * Bốn nghề nghiệp. Tên nghề và vai trò khớp với game gốc (Warrior/Mage/Ranger/Priest).
 * Ngưỡng Rage 75/125 là giá trị tham chiếu ban đầu theo tư liệu cộng đồng — CHƯA xác minh là thông số chính thức.
 */
export const CLASSES: ClassDef[] = [
  {
    id: 'warrior', name: 'Chiến Sĩ', nameEn: 'Warrior', role: 'Tank · Cận chiến', weapon: 'Kiếm & Khiên',
    desc: 'Tuyến đầu kiên cố, che chắn đồng đội và phá vỡ đội hình địch bằng lốc kiếm.',
    baseStats: { hp: 430, patk: 46, matk: 10, pdef: 30, mdef: 20, spd: 46, crit: 5, acc: 95, dodge: 5, block: 15, critDmg: 150 },
    growth: { hp: 64, patk: 6.4, matk: 1, pdef: 4.4, mdef: 3, spd: 0.7 },
    basicSkill: 'war_basic', skills: ['war_cleave', 'war_shield'], ultimate: 'war_ult', passive: 'war_passive', rageThreshold: 75,
    models: { male: 'char_knight', female: 'char_knight' },
    loadout: ['1H_Sword', 'Badge_Shield', 'Knight_Helmet', 'Knight_Cape'],
    mythicCostume: 'costume_warrior_mythic', color: '#d9a441',
  },
  {
    id: 'mage', name: 'Pháp Sư', nameEn: 'Mage', role: 'Sát thương phép diện rộng', weapon: 'Pháp trượng hai tay',
    desc: 'Điều khiển nguyên tố, càn quét toàn bộ đội hình địch bằng sấm sét.',
    baseStats: { hp: 300, patk: 12, matk: 54, pdef: 16, mdef: 28, spd: 52, crit: 5, acc: 95, dodge: 5, block: 0, critDmg: 150 },
    growth: { hp: 44, patk: 1, matk: 7.6, pdef: 2.4, mdef: 4, spd: 0.9 },
    basicSkill: 'mage_basic', skills: ['mage_fireball', 'mage_frost'], ultimate: 'mage_ult', passive: 'mage_passive', rageThreshold: 125,
    models: { male: 'char_mage', female: 'char_mage' },
    loadout: ['2H_Staff', 'Mage_Hat', 'Mage_Cape'],
    mythicCostume: 'costume_mage_mythic', color: '#7b6cff',
  },
  {
    id: 'ranger', name: 'Xạ Thủ', nameEn: 'Ranger', role: 'Sát thương vật lý tầm xa · Khống chế', weapon: 'Cung (nỏ)',
    desc: 'Xạ kích chính xác, trói buộc mục tiêu nguy hiểm và xuyên phá cả hàng dọc.',
    baseStats: { hp: 330, patk: 50, matk: 12, pdef: 18, mdef: 18, spd: 60, crit: 8, acc: 95, dodge: 8, block: 0, critDmg: 150 },
    growth: { hp: 48, patk: 7.1, matk: 1, pdef: 2.8, mdef: 2.6, spd: 1.1 },
    basicSkill: 'rng_basic', skills: ['rng_multishot', 'rng_bind'], ultimate: 'rng_ult', passive: 'rng_passive', rageThreshold: 75,
    models: { male: 'char_rogue_hooded', female: 'char_rogue' },
    loadout: ['2H_Crossbow', 'Rogue_Cape'],
    mythicCostume: 'costume_ranger_mythic', color: '#4fbf72',
  },
  {
    id: 'priest', name: 'Mục Sư', nameEn: 'Priest', role: 'Hồi phục · Hỗ trợ', weapon: 'Quyền trượng',
    desc: 'Ánh sáng thánh hồi phục, thanh tẩy và hồi sinh đồng đội.',
    baseStats: { hp: 340, patk: 12, matk: 44, pdef: 18, mdef: 30, spd: 50, crit: 5, acc: 95, dodge: 5, block: 0, critDmg: 150 },
    growth: { hp: 50, patk: 1, matk: 6.2, pdef: 2.8, mdef: 4.2, spd: 0.9 },
    basicSkill: 'pri_basic', skills: ['pri_smite', 'pri_heal'], ultimate: 'pri_ult', passive: 'pri_passive', rageThreshold: 125,
    models: { male: 'char_mage', female: 'char_mage' },
    loadout: ['1H_Wand', 'Spellbook', 'Mage_Cape'],
    mythicCostume: 'costume_priest_mythic', color: '#f2e6b3',
  },
];

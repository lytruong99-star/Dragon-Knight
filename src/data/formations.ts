import type { FormationDef } from './schema';

/** Ô = lane*3 + depth (depth 0 = tiền tuyến, 2 = hậu tuyến). Thiết kế 5 đội hình mới cho dự án. */
export const FORMATIONS: FormationDef[] = [
  { id: 'iron_wall', name: 'Thiết Bích Trận', desc: 'Tường thành ba người ở tiền tuyến. Tăng phòng thủ toàn đội.', unlockLevel: 1, slots: [0, 3, 6, 1, 7, 5], coreSlot: 3, bonus: { pdef: 8, mdef: 8 }, coreBonus: { hp: 15 }, bonusPerLevel: 0.1 },
  { id: 'arrowhead', name: 'Phong Thỉ Trận', desc: 'Mũi tên xuyên thẳng trung lộ. Tăng công vật lý.', unlockLevel: 4, slots: [3, 1, 7, 4, 2, 8], coreSlot: 3, bonus: { patk: 8 }, coreBonus: { crit: 8 }, bonusPerLevel: 0.1 },
  { id: 'crane_wing', name: 'Hạc Dực Trận', desc: 'Hai cánh bao vây, trận nhãn ở trung tâm. Tăng tốc độ.', unlockLevel: 8, slots: [0, 6, 1, 7, 4, 5], coreSlot: 4, bonus: { spd: 8 }, coreBonus: { matk: 12 }, bonusPerLevel: 0.1 },
  { id: 'fish_scale', name: 'Ngư Lân Trận', desc: 'Vảy cá lớp lớp, hậu tuyến được bảo vệ. Tăng công phép và hồi phục.', unlockLevel: 12, slots: [3, 1, 4, 7, 5, 2], coreSlot: 5, bonus: { matk: 8, hp: 5 }, coreBonus: { matk: 12 }, bonusPerLevel: 0.1 },
  { id: 'heaven_net', name: 'Thiên La Trận', desc: 'Lưới trời bốn góc. Tăng chí mạng và né tránh.', unlockLevel: 18, slots: [0, 6, 4, 2, 8, 3], coreSlot: 4, bonus: { crit: 5, dodge: 5 }, coreBonus: { spd: 15 }, bonusPerLevel: 0.1 },
];

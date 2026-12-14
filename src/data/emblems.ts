import type { EmblemDef } from './schema';

/** Năm Long Ấn — thiết kế mới cho dự án, lấy cảm hứng từ cơ chế Emblem của game gốc. Mỗi ấn có đánh đổi. */
export const EMBLEMS: EmblemDef[] = [
  { id: 'emblem_fire', name: 'Long Ấn Hỏa', element: 'Hỏa', color: '#ff6a3d', desc: 'Tăng công. Đòn chí mạng có thể gây Bỏng. Đổi lại giảm nhẹ phòng thủ.', statPct: { patk: 8, matk: 8 }, statPctPerLevel: { patk: 1.2, matk: 1.2 }, drawback: { pdef: -5, mdef: -5 }, teamEffect: { type: 'burnOnCrit', value: 30, valuePerLevel: 2 }, maxLevel: 10, unlockLevel: 1 },
  { id: 'emblem_water', name: 'Long Ấn Thủy', element: 'Thủy', color: '#3da8ff', desc: 'Tăng hiệu quả hồi máu và lá chắn của toàn đội, tăng HP.', statPct: { hp: 6 }, statPctPerLevel: { hp: 0.8 }, drawback: { spd: -3 }, teamEffect: { type: 'healBonus', value: 20, valuePerLevel: 2 }, maxLevel: 10, unlockLevel: 5 },
  { id: 'emblem_wind', name: 'Long Ấn Phong', element: 'Phong', color: '#6be0a8', desc: 'Tăng tốc độ và né tránh — ra tay trước đối thủ.', statPct: { spd: 8 }, statPctPerLevel: { spd: 1 }, drawback: { hp: -5 }, teamEffect: { type: 'dodgeAura', value: 6, valuePerLevel: 0.5 }, maxLevel: 10, unlockLevel: 8 },
  { id: 'emblem_earth', name: 'Long Ấn Thổ', element: 'Thổ', color: '#c9934a', desc: 'Tăng phòng thủ, tạo lá chắn đầu trận. Đổi lại giảm tốc độ.', statPct: { pdef: 10, mdef: 10 }, statPctPerLevel: { pdef: 1.2, mdef: 1.2 }, drawback: { spd: -8 }, teamEffect: { type: 'startShield', value: 10, valuePerLevel: 1 }, maxLevel: 10, unlockLevel: 10 },
  { id: 'emblem_light', name: 'Long Ấn Quang', element: 'Quang', color: '#ffe680', desc: 'Định kỳ thanh tẩy hiệu ứng bất lợi, tăng thủ phép. Khắc chế boss khống chế.', statPct: { mdef: 10 }, statPctPerLevel: { mdef: 1 }, drawback: { patk: -4, matk: -4 }, teamEffect: { type: 'periodicCleanse', value: 3, valuePerLevel: 0 }, maxLevel: 10, unlockLevel: 12 },
];

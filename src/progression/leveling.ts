import { PROGRESSION } from '../data/config';

export function addExp(level: number, exp: number, amount: number, cap = PROGRESSION.levelCap, curve = PROGRESSION.expToNext) {
  let l = level, e = exp + Math.max(0, Math.round(amount)), gained = 0;
  while (l < cap && e >= curve(l)) {
    e -= curve(l);
    l++;
    gained++;
  }
  if (l >= cap) e = 0;
  return { level: l, exp: e, gained };
}

export function petSlotsForLevel(level: number): number {
  let n = 1;
  for (const r of PROGRESSION.petSlotsByLevel) if (level >= r.level) n = r.slots;
  return n;
}

/** Danh hiệu và thành tựu. */
export const ACHIEVEMENTS = [
  { id: 'ach_first_win', name: 'Trận Đầu Tiên', desc: 'Thắng 1 trận chiến', check: (s: any) => s.stats.wins >= 1, title: undefined, rep: 5 },
  { id: 'ach_hunter_50', name: 'Thợ Săn', desc: 'Tiêu diệt 50 quái vật', check: (s: any) => s.stats.totalKills >= 50, title: 'Thợ Săn Bình Nguyên', rep: 20 },
  { id: 'ach_first_summon', name: 'Khế Ước Giả', desc: 'Triệu hồi pet đầu tiên', check: (s: any) => s.stats.summons >= 1, title: 'Khế Ước Giả', rep: 10 },
  { id: 'ach_album_5', name: 'Nhà Sưu Tầm', desc: 'Mở khóa 5 mục Album', check: (s: any) => Object.values(s.album).filter((a: any) => a.defeated > 0).length >= 5, title: 'Nhà Sưu Tầm', rep: 15 },
  { id: 'ach_level_10', name: 'Hiệp Sĩ Trưởng Thành', desc: 'Đạt cấp 10', check: (s: any) => s.player.level >= 10, title: undefined, rep: 15 },
  { id: 'ach_warlord', name: 'Kẻ Diệt Orc', desc: 'Đánh bại Orc Đại Tướng', check: (s: any) => (s.stats.kills['orc_warlord'] ?? 0) >= 1, title: 'Kẻ Diệt Orc', rep: 50 },
  { id: 'ach_enhance_5', name: 'Bậc Thầy Lò Rèn', desc: 'Cường hóa 5 lần', check: (s: any) => s.stats.enhances >= 5, title: undefined, rep: 10 },
  { id: 'ach_full_team', name: 'Đội Hình Hoàn Chỉnh', desc: 'Ra trận với 4 pet', check: (s: any) => s.formation.slots.filter((x: any) => x && x !== 'hero').length >= 4, title: 'Thống Lĩnh', rep: 20 },
] as const;

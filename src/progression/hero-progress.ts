import { PROGRESSION } from '../data/config';
import type { SaveData } from '../persistence/schema';
import { addExp } from './leveling';

/** Cộng EXP cho anh hùng, trả số cấp tăng (mỗi cấp +điểm kỹ năng). */
export function addHeroExp(save: SaveData, amount: number): number {
  const r = addExp(save.player.level, save.player.exp, amount);
  save.player.level = r.level;
  save.player.exp = r.exp;
  save.player.skillPoints += r.gained * PROGRESSION.skillPointsPerLevel;
  return r.gained;
}

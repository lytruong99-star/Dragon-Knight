import { applyPctBonus } from '../core/bonus';
import { roundStats, type StatBlock, type StatKey } from '../core/stats';
import { DB } from '../data';
import type { FormationDef } from '../data/schema';
import type { SaveData } from '../persistence/schema';
import { petSlotsForLevel } from '../progression/leveling';

export const HERO = 'hero';

/** Hệ số thưởng đội hình ở cấp L. */
export function formationMul(def: FormationDef, level: number) {
  return 1 + def.bonusPerLevel * (level - 1);
}

export function applyFormationBonus(stats: StatBlock, def: FormationDef, level: number, slot: number): StatBlock {
  const mul = formationMul(def, level);
  let s = applyPctBonus(stats, def.bonus as Partial<Record<StatKey, number>>, mul);
  if (slot === def.coreSlot) s = applyPctBonus(s, def.coreBonus as Partial<Record<StatKey, number>>, mul);
  return roundStats(s);
}

export function unlockedFormations(level: number) {
  return DB.formations.all().filter((f) => f.unlockLevel <= level);
}

/** Kiểm tra hợp lệ — trả về danh sách lỗi (rỗng = hợp lệ). */
export function validateFormation(save: SaveData, formationId: string, slots: (string | null)[]): string[] {
  const errs: string[] = [];
  const def = DB.formations.find(formationId);
  if (!def) return ['Đội hình không tồn tại'];
  if (save.player.level < def.unlockLevel) errs.push(`${def.name} mở ở cấp ${def.unlockLevel}`);
  if (slots.length !== 9) errs.push('Lưới phải có 9 ô');
  const used = slots.map((v, i) => [v, i] as const).filter(([v]) => v);
  if (used.filter(([v]) => v === HERO).length !== 1) errs.push('Anh hùng phải có mặt đúng 1 lần');
  for (const [, i] of used) if (!def.slots.includes(i)) errs.push(`Ô ${i + 1} không thuộc ${def.name}`);
  const pets = used.filter(([v]) => v !== HERO).map(([v]) => v as string);
  if (new Set(pets).size !== pets.length) errs.push('Một pet không thể đứng 2 ô');
  for (const uid of pets) if (!save.pets.some((p) => p.uid === uid)) errs.push('Pet không tồn tại');
  const max = petSlotsForLevel(save.player.level);
  if (pets.length > max) errs.push(`Cấp ${save.player.level} chỉ cho phép ${max} pet ra trận`);
  return errs;
}

/** Chuyển đội hình: giữ thứ tự đơn vị, xếp lại vào các ô hợp lệ (ưu tiên trận nhãn cho anh hùng). */
export function rearrange(save: SaveData, formationId: string, current: (string | null)[]): (string | null)[] {
  const def = DB.formations.get(formationId);
  const units = current.filter((v): v is string => !!v);
  if (!units.includes(HERO)) units.unshift(HERO);
  const ordered = [HERO, ...units.filter((u) => u !== HERO)].slice(0, 1 + petSlotsForLevel(save.player.level));
  const out: (string | null)[] = Array(9).fill(null);
  const free = [def.coreSlot, ...def.slots.filter((s) => s !== def.coreSlot)];
  ordered.forEach((u, i) => { if (free[i] != null) out[free[i]] = u; });
  return out;
}

/**
 * Tự sắp xếp: đơn vị chống chịu tốt (HP×thủ) đứng tiền tuyến, đơn vị mỏng manh lùi về hậu tuyến.
 * `tank` = hàm đánh giá độ lì đòn cho từng uid (do builder tính để tránh phụ thuộc vòng).
 */
export function autoArrange(save: SaveData, formationId: string, units: string[], tank: (uid: string) => number): (string | null)[] {
  const def = DB.formations.get(formationId);
  const max = 1 + petSlotsForLevel(save.player.level);
  const list = [HERO, ...units.filter((u) => u !== HERO)].slice(0, max);
  list.sort((a, b) => tank(b) - tank(a));
  const depth = (s: number) => s % 3;
  const laneScore = (s: number) => (Math.floor(s / 3) === 1 ? 0 : 1);
  const slots = [...def.slots].sort((a, b) => depth(a) - depth(b) || laneScore(a) - laneScore(b));
  const out: (string | null)[] = Array(9).fill(null);
  list.forEach((u, i) => { if (slots[i] != null) out[slots[i]] = u; });
  return out;
}

export function setFormation(save: SaveData, formationId: string, slots: (string | null)[]): string[] {
  const errs = validateFormation(save, formationId, slots);
  if (errs.length) return errs;
  save.formation.id = formationId;
  save.formation.slots = [...slots];
  return [];
}

export function teamPetUids(save: SaveData): string[] {
  return save.formation.slots.filter((v): v is string => !!v && v !== HERO);
}

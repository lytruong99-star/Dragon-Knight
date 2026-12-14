import { Rng, makeUid } from '../core/rng';
import { addStats, baseCombatStats, roundStats, type StatBlock } from '../core/stats';
import { DB } from '../data';
import { PROGRESSION, QUALITY_INFO } from '../data/config';
import type { SpeciesDef } from '../data/schema';
import type { AptKey, ItemInstance, PetInstance } from '../persistence/schema';
import { itemStats } from '../equipment/equipment';
import { addExp } from '../progression/leveling';

export const APT_KEYS: AptKey[] = ['hp', 'patk', 'matk', 'pdef', 'mdef', 'spd'];

/** Tạo pet mới khi triệu hồi: tư chất và trưởng thành được roll theo phẩm chất (tất định khi truyền rng). */
export function createPet(speciesId: string, rng: Rng, level = 1): PetInstance {
  const sp = DB.species.get(speciesId);
  const [lo, hi] = QUALITY_INFO[sp.quality].aptitude;
  const aptitude = Object.fromEntries(APT_KEYS.map((k) => [k, Math.round(rng.range(lo, hi) * 100) / 100])) as Record<AptKey, number>;
  const skillLevels: Record<string, number> = {};
  for (const s of [...sp.skills, ...(sp.ultimate ? [sp.ultimate] : [])]) skillLevels[s] = 1;
  return { uid: makeUid('pet', rng), speciesId, level, exp: 0, aptitude, growth: Math.round(rng.range(0.92, 1.18) * 100) / 100, skillLevels, obtainedAt: Date.now() };
}

/** Chỉ số quái/pet theo cấp (không tư chất) — dùng cho quái hoang dã. */
export function speciesStats(sp: SpeciesDef, level: number, mult = 1): StatBlock {
  const s = addStats(addStats(baseCombatStats(), sp.baseStats), sp.growth, level - 1);
  for (const k of APT_KEYS) s[k] *= mult;
  return roundStats(s);
}

export function petStats(p: PetInstance, inventory: ItemInstance[] = []): StatBlock {
  const sp = DB.species.get(p.speciesId);
  const q = QUALITY_INFO[sp.quality].mult;
  const pm = PROGRESSION.petPowerMult;
  let s = addStats(baseCombatStats(), sp.baseStats);
  for (const k of APT_KEYS) {
    const g = (sp.growth[k] ?? 0) * (p.level - 1) * p.growth;
    s[k] = (s[k] + g) * p.aptitude[k] * q * (k === 'spd' ? 1 : pm);
  }
  for (const k of ['crit', 'acc', 'dodge', 'block', 'critDmg'] as const) if (sp.baseStats[k] != null) s[k] = sp.baseStats[k]!;
  if (p.sigil) {
    const sig = inventory.find((i) => i.uid === p.sigil);
    if (sig) s = addStats(s, itemStats(sig));
  }
  return roundStats(s);
}

/** Điểm tư chất tổng (hiển thị dạng sao). */
export function aptitudeScore(p: PetInstance): number {
  return Math.round((APT_KEYS.reduce((s, k) => s + p.aptitude[k], 0) / APT_KEYS.length) * 100);
}

export function addPetExp(p: PetInstance, amount: number, heroLevel: number): number {
  const cap = Math.min(PROGRESSION.levelCap, heroLevel + 5);
  const r = addExp(p.level, p.exp, amount, cap, PROGRESSION.petExpToNext);
  p.level = r.level;
  p.exp = r.exp;
  return r.gained;
}

export function petSkillUpgradeCost(level: number) {
  return { gold: 80 * level * level };
}

export function petDisplayName(p: PetInstance): string {
  return p.nickname || DB.species.get(p.speciesId).name;
}

import { addStats, emptyStats, STAT_KEYS, type StatBlock, type StatKey } from '../core/stats';
import { Rng, makeUid } from '../core/rng';
import { DB } from '../data';
import { ENHANCE } from '../data/config';
import type { ItemDef, Quality } from '../data/schema';
import type { ItemInstance } from '../persistence/schema';

const AFFIX_POOL: { stat: StatKey; min: number; max: number }[] = [
  { stat: 'hp', min: 20, max: 60 }, { stat: 'patk', min: 3, max: 9 }, { stat: 'matk', min: 3, max: 9 }, { stat: 'pdef', min: 2, max: 7 },
  { stat: 'mdef', min: 2, max: 7 }, { stat: 'spd', min: 1, max: 4 }, { stat: 'crit', min: 1, max: 3 }, { stat: 'dodge', min: 1, max: 2 },
];
const AFFIX_COUNT: Record<Quality, number> = { white: 0, green: 1, blue: 1, purple: 2, orange: 3, red: 3 };

/** Tạo bản thể vật phẩm, trang bị có chỉ số ngẫu nhiên có kiểm soát (số dòng theo phẩm chất, biên độ theo cấp). */
export function createItem(itemId: string, qty = 1, rng?: Rng): ItemInstance {
  const def = DB.items.get(itemId);
  const inst: ItemInstance = { uid: makeUid('it', rng), itemId, qty: def.stackable ? qty : 1, enhance: 0, gems: Array(def.sockets).fill(null), affixes: [] };
  if (def.type === 'equipment') {
    const r = rng ?? new Rng();
    const n = AFFIX_COUNT[def.quality];
    const pool = r.shuffle([...AFFIX_POOL]).slice(0, n);
    const scale = 1 + def.levelReq / 10;
    inst.affixes = pool.map((a) => ({ stat: a.stat, value: Math.round(r.range(a.min, a.max) * scale) }));
  }
  return inst;
}

export function itemStats(inst: ItemInstance): StatBlock {
  const def = DB.items.get(inst.itemId);
  let s = addStats(emptyStats(), def.stats);
  if (inst.enhance > 0) {
    const pct = (ENHANCE.statPctPerLevel * inst.enhance) / 100;
    for (const k of STAT_KEYS) s[k] = Math.round(s[k] * (1 + pct) * 10) / 10;
  }
  for (const a of inst.affixes) s[a.stat] += a.value;
  if (inst.enchant) s[inst.enchant.stat] += inst.enchant.value;
  for (const g of inst.gems) if (g) s = addStats(s, DB.items.get(g).stats);
  return s;
}

export function canEquip(def: ItemDef, classId: string, level: number): string | null {
  if (def.type !== 'equipment' && def.type !== 'costume') return 'Không phải trang bị';
  if (def.classReq && !def.classReq.includes(classId)) return 'Không đúng nghề';
  if (level < def.levelReq) return `Cần cấp ${def.levelReq}`;
  return null;
}

export function setBonuses(equippedItemIds: string[]): { setId: string; name: string; pieces: number; stats: Partial<StatBlock>; active: boolean; need: number }[] {
  const out: { setId: string; name: string; pieces: number; stats: Partial<StatBlock>; active: boolean; need: number }[] = [];
  for (const set of DB.sets) {
    const pieces = equippedItemIds.filter((id) => DB.items.find(id)?.setId === set.id).length;
    if (!pieces) continue;
    for (const b of set.bonuses) out.push({ setId: set.id, name: set.name, pieces, stats: b.stats, active: pieces >= b.pieces, need: b.pieces });
  }
  return out;
}

export interface EnhanceResult {
  ok: boolean;
  success: boolean;
  reason?: string;
  newLevel: number;
  goldCost: number;
  stoneCost: number;
  rate: number;
}

export function enhanceCost(inst: ItemInstance) {
  const def = DB.items.get(inst.itemId);
  return { gold: ENHANCE.goldCost(inst.enhance, def.levelReq), stones: ENHANCE.stoneCost(inst.enhance), rate: ENHANCE.successRate[inst.enhance] ?? 0 };
}

/** Cường hóa: thất bại chỉ mất nguyên liệu, không giảm cấp, không phá hủy trang bị (chống pay-to-win). */
export function rollEnhance(inst: ItemInstance, gold: number, stones: number, rng: Rng): EnhanceResult {
  const c = enhanceCost(inst);
  const base = { newLevel: inst.enhance, goldCost: c.gold, stoneCost: c.stones, rate: c.rate };
  if (inst.enhance >= ENHANCE.maxLevel) return { ...base, ok: false, success: false, reason: 'Đã đạt cấp tối đa' };
  if (gold < c.gold) return { ...base, ok: false, success: false, reason: 'Không đủ vàng' };
  if (stones < c.stones) return { ...base, ok: false, success: false, reason: 'Không đủ Đá Cường Hóa' };
  const success = rng.chance(c.rate);
  return { ...base, ok: true, success, newLevel: success ? inst.enhance + 1 : inst.enhance };
}

export function rollEnchant(rng: Rng, levelReq: number): { stat: StatKey; value: number } {
  const a = rng.pick(AFFIX_POOL);
  return { stat: a.stat, value: Math.round(rng.range(a.min, a.max * 1.4) * (1 + levelReq / 10)) };
}

export function compareStats(a: StatBlock, b: StatBlock): Partial<Record<StatKey, number>> {
  const d: Partial<Record<StatKey, number>> = {};
  for (const k of STAT_KEYS) {
    const v = Math.round((b[k] - a[k]) * 10) / 10;
    if (v) d[k] = v;
  }
  return d;
}

export function itemScore(inst: ItemInstance): number {
  const s = itemStats(inst);
  return Math.round(s.hp * 0.2 + s.patk * 1.6 + s.matk * 1.6 + s.pdef + s.mdef + s.spd * 2 + s.crit * 8 + s.dodge * 6 + s.block * 5 + s.acc * 3);
}

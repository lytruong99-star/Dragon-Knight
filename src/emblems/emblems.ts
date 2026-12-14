import { mergePct } from '../core/bonus';
import type { StatKey } from '../core/stats';
import { DB } from '../data';
import { EMBLEM_UPGRADE } from '../data/config';
import type { EmblemDef } from '../data/schema';
import type { TeamEffects } from '../combat/types';
import type { SaveData } from '../persistence/schema';
import { countItem, removeItem } from '../inventory/inventory';

export const EMBLEM_ESSENCE = 'mat_dragon_essence';

/** % chỉ số Long Ấn ở cấp L (đã gồm đánh đổi). Áp cho cả anh hùng và pet ra trận. */
export function emblemStatPct(def: EmblemDef, level: number): Partial<Record<StatKey, number>> {
  const per: Partial<Record<StatKey, number>> = {};
  for (const [k, v] of Object.entries(def.statPctPerLevel)) per[k as StatKey] = (v as number) * (level - 1);
  return mergePct(def.statPct, per, def.drawback);
}

export function teamEffectValue(def: EmblemDef, level: number) {
  return def.teamEffect.value + def.teamEffect.valuePerLevel * (level - 1);
}

export function activeEmblem(save: SaveData): { def: EmblemDef; level: number } | null {
  const id = save.emblems.active;
  if (!id || !save.emblems.unlocked.includes(id)) return null;
  const def = DB.emblems.find(id);
  return def ? { def, level: save.emblems.levels[id] ?? 1 } : null;
}

export function teamEffects(save: SaveData): TeamEffects {
  const a = activeEmblem(save);
  if (!a) return {};
  const v = teamEffectValue(a.def, a.level);
  switch (a.def.teamEffect.type) {
    case 'burnOnCrit': return { burnOnCrit: v };
    case 'healBonus': return { healBonus: v };
    case 'startShield': return { startShieldPct: v };
    case 'periodicCleanse': return { periodicCleanse: v };
    case 'dodgeAura': return { dodgeAura: v };
  }
}

export function canActivate(save: SaveData, id: string): string | null {
  const def = DB.emblems.get(id);
  if (!save.emblems.unlocked.includes(id)) return 'Chưa mở khóa Long Ấn này';
  if (save.player.level < def.unlockLevel) return `Cần cấp ${def.unlockLevel}`;
  return null;
}

export function upgradeCost(level: number) {
  return { gold: EMBLEM_UPGRADE.goldCost(level), essence: EMBLEM_UPGRADE.essenceCost(level) };
}

export function upgradeEmblem(save: SaveData, id: string): string | null {
  const def = DB.emblems.get(id);
  if (!save.emblems.unlocked.includes(id)) return 'Chưa mở khóa';
  const lvl = save.emblems.levels[id] ?? 1;
  if (lvl >= def.maxLevel) return 'Đã đạt cấp tối đa';
  const c = upgradeCost(lvl);
  if (save.player.gold < c.gold) return 'Không đủ vàng';
  if (countItem(save.inventory, EMBLEM_ESSENCE) < c.essence) return `Cần ${c.essence} ${DB.items.get(EMBLEM_ESSENCE).name}`;
  save.player.gold -= c.gold;
  removeItem(save.inventory, EMBLEM_ESSENCE, c.essence);
  save.emblems.levels[id] = lvl + 1;
  return null;
}

import { applyPctBonus } from '../core/bonus';
import { addStats, baseCombatStats, roundStats, type StatBlock } from '../core/stats';
import { DB } from '../data';
import { PROGRESSION } from '../data/config';
import type { ClassDef, EquipSlot, SkillDef } from '../data/schema';
import { canEquip, itemStats, setBonuses } from '../equipment/equipment';
import type { ItemInstance, SaveData } from '../persistence/schema';
import { activeEmblem, emblemStatPct } from '../emblems/emblems';

export const CLASS_CODE: Record<ClassDef['id'], string> = { warrior: 'war', mage: 'mage', ranger: 'rng', priest: 'pri' };

export function heroClass(save: SaveData): ClassDef {
  return DB.classes.get(save.player.classId);
}

export function classBaseStats(cls: ClassDef, level: number): StatBlock {
  return addStats(addStats(baseCombatStats(), cls.baseStats), cls.growth, level - 1);
}

export function equippedInstances(save: SaveData): ItemInstance[] {
  return Object.values(save.player.equipment)
    .map((uid) => save.inventory.find((i) => i.uid === uid))
    .filter((x): x is ItemInstance => !!x);
}

export interface HeroStatBreakdown {
  base: StatBlock;
  equipment: StatBlock;
  total: StatBlock;
}

/** Chỉ số anh hùng ngoài trận = gốc nghề + trang bị + bộ + trang phục + thú cưỡi + Long Ấn. (Thưởng đội hình áp ở builder.) */
export function heroStats(save: SaveData): HeroStatBreakdown {
  const cls = heroClass(save);
  const base = classBaseStats(cls, save.player.level);
  let equip = addStats(baseCombatStats(), {});
  for (const k of Object.keys(equip) as (keyof StatBlock)[]) equip[k] = 0;
  const eq = equippedInstances(save);
  for (const inst of eq) equip = addStats(equip, itemStats(inst));
  for (const b of setBonuses(eq.map((i) => i.itemId))) if (b.active) equip = addStats(equip, b.stats);
  if (save.player.costume) {
    const c = save.inventory.find((i) => i.uid === save.player.costume);
    if (c) equip = addStats(equip, itemStats(c));
  }
  if (save.mounts.active) {
    const m = DB.mounts.find(save.mounts.active);
    if (m) equip = addStats(equip, m.stats);
  }
  let total = addStats(base, equip);
  const em = activeEmblem(save);
  if (em) total = applyPctBonus(total, emblemStatPct(em.def, em.level));
  return { base: roundStats(base), equipment: roundStats(equip), total: roundStats(total) };
}

export interface HeroSkillInfo {
  def: SkillDef;
  level: number;
  unlocked: boolean;
  maxLevel: number;
}

export function heroSkills(save: SaveData): HeroSkillInfo[] {
  const cls = heroClass(save);
  const ids = [cls.basicSkill, ...cls.skills, cls.ultimate, cls.passive];
  return ids.map((id) => {
    const def = DB.skills.get(id);
    return {
      def,
      level: save.player.skillLevels[id] ?? 1,
      unlocked: save.player.level >= def.unlockLevel,
      maxLevel: Math.min(def.maxLevel, save.player.level),
    };
  });
}

export function skillUpgradeCost(level: number) {
  return { gold: PROGRESSION.skillUpgradeGold(level), points: 1 };
}

export function upgradeSkill(save: SaveData, skillId: string): string | null {
  const info = heroSkills(save).find((s) => s.def.id === skillId);
  if (!info) return 'Kỹ năng không thuộc nghề';
  if (!info.unlocked) return `Mở ở cấp ${info.def.unlockLevel}`;
  if (info.level >= info.def.maxLevel) return 'Đã đạt cấp tối đa';
  if (info.level >= save.player.level) return 'Cấp kỹ năng không vượt quá cấp nhân vật';
  const c = skillUpgradeCost(info.level);
  if (save.player.skillPoints < c.points) return 'Không đủ điểm kỹ năng';
  if (save.player.gold < c.gold) return 'Không đủ vàng';
  save.player.skillPoints -= c.points;
  save.player.gold -= c.gold;
  save.player.skillLevels[skillId] = info.level + 1;
  return null;
}

export function equipItem(save: SaveData, uid: string): string | null {
  const inst = save.inventory.find((i) => i.uid === uid);
  if (!inst) return 'Không tìm thấy vật phẩm';
  const def = DB.items.get(inst.itemId);
  const err = canEquip(def, save.player.classId, save.player.level);
  if (err) return err;
  if (def.type === 'costume') {
    save.player.costume = uid;
    save.player.costumeVisible = true;
    return null;
  }
  if (!def.slot) return 'Không có ô trang bị';
  save.player.equipment[def.slot] = uid;
  return null;
}

export function unequip(save: SaveData, slot: EquipSlot | 'costume') {
  if (slot === 'costume') save.player.costume = undefined;
  else delete save.player.equipment[slot];
}

export function isEquipped(save: SaveData, uid: string) {
  return save.player.costume === uid || Object.values(save.player.equipment).includes(uid);
}

/** Thông tin ngoại hình để renderer dựng nhân vật (model, vũ khí, màu, trang phục thần thoại). */
export function heroAppearance(save: SaveData) {
  const cls = heroClass(save);
  const costume = save.player.costume && save.player.costumeVisible ? DB.items.find(save.inventory.find((i) => i.uid === save.player.costume)?.itemId ?? '')?.costumeId : undefined;
  return {
    modelId: cls.models[save.player.gender],
    loadout: cls.loadout,
    capeColor: save.player.appearance.capeColor,
    armorColor: save.player.appearance.armorColor,
    costume,
    classId: cls.id,
  };
}

/** Tự mặc trang bị tốt nhất cho từng ô (theo điểm trang bị). Trả số món đã thay. */
export function equipBest(save: SaveData, score: (inst: ItemInstance) => number): number {
  let changed = 0;
  const bySlot = new Map<EquipSlot, ItemInstance>();
  for (const inst of save.inventory) {
    const def = DB.items.find(inst.itemId);
    if (!def || def.type !== 'equipment' || !def.slot) continue;
    if (canEquip(def, save.player.classId, save.player.level)) continue;
    const cur = bySlot.get(def.slot);
    if (!cur || score(inst) > score(cur)) bySlot.set(def.slot, inst);
  }
  for (const [slot, inst] of bySlot) {
    if (save.player.equipment[slot] !== inst.uid) {
      const cur = save.inventory.find((i) => i.uid === save.player.equipment[slot]);
      if (!cur || score(inst) > score(cur)) { save.player.equipment[slot] = inst.uid; changed++; }
    }
  }
  return changed;
}

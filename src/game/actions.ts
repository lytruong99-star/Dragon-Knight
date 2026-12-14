/**
 * Hành động gameplay thuần (không phụ thuộc UI/renderer): mua bán, cường hóa, khảm ngọc, phù phép,
 * kho đồ, thú cưỡi, pet, nông trại, thời trang. Mỗi hàm trả `null` khi thành công hoặc chuỗi lỗi tiếng Việt.
 */
import type { Rng } from '../core/rng';
import { DB } from '../data';
import type { ItemDef } from '../data/schema';
import { claimSummon, entry, speedUpSummon } from '../album/album';
import { isEquipped } from '../characters/hero';
import { enhanceCost, rollEnchant, rollEnhance, type EnhanceResult } from '../equipment/equipment';
import { addItem, countItem, INVENTORY_CAPACITY, removeItem } from '../inventory/inventory';
import { addPetExp, petSkillUpgradeCost } from '../pets/pets';
import { onQuestEvent } from '../quests/quests';
import { addHeroExp } from '../progression/hero-progress';
import { HERO } from '../formation/formation';
import type { ItemInstance, SaveData } from '../persistence/schema';

// ------------------------------------------------------------------ Cửa hàng
/** Hàng bán tại tiệm tạp hóa của Rosa (giá = price của vật phẩm). */
export const SHOP_STOCK: { itemId: string; levelReq?: number }[] = [
  { itemId: 'con_exp_book' }, { itemId: 'con_pet_meat' }, { itemId: 'con_summon_charm' },
  { itemId: 'mat_enhance_stone' }, { itemId: 'mat_enchant_scroll', levelReq: 5 },
  { itemId: 'gem_ruby', levelReq: 6 }, { itemId: 'gem_emerald', levelReq: 6 }, { itemId: 'gem_sapphire', levelReq: 6 }, { itemId: 'gem_topaz', levelReq: 6 },
  { itemId: 'eq_helm_1' }, { itemId: 'eq_gloves_1' }, { itemId: 'eq_boots_1' }, { itemId: 'eq_legs_1' },
  { itemId: 'eq_ring_1', levelReq: 2 }, { itemId: 'eq_necklace_1', levelReq: 3 }, { itemId: 'eq_accessory_1', levelReq: 4 },
  { itemId: 'sigil_wolf', levelReq: 4 }, { itemId: 'sigil_slime', levelReq: 4 },
];

export function sellPrice(def: ItemDef) {
  return Math.max(1, Math.floor(def.price * 0.3));
}

function invFull(save: SaveData, itemId: string) {
  const def = DB.items.get(itemId);
  if (def.stackable && save.inventory.some((i) => i.itemId === itemId)) return false;
  return save.inventory.length >= INVENTORY_CAPACITY;
}

export function buy(save: SaveData, itemId: string, qty: number, rng: Rng): string | null {
  const stock = SHOP_STOCK.find((s) => s.itemId === itemId);
  if (!stock) return 'Cửa hàng không bán vật phẩm này';
  if (save.player.level < (stock.levelReq ?? 1)) return `Cần cấp ${stock.levelReq}`;
  if (qty < 1 || !Number.isInteger(qty)) return 'Số lượng không hợp lệ';
  const def = DB.items.get(itemId);
  const cost = def.price * qty;
  if (save.player.gold < cost) return 'Không đủ vàng';
  if (invFull(save, itemId) || (!def.stackable && save.inventory.length + qty > INVENTORY_CAPACITY)) return 'Túi đồ đã đầy';
  save.player.gold -= cost;
  addItem(save.inventory, itemId, qty, rng);
  return null;
}

function inUseReason(save: SaveData, inst: ItemInstance): string | null {
  if (isEquipped(save, inst.uid)) return 'Đang trang bị — hãy tháo ra trước';
  if (save.pets.some((p) => p.sigil === inst.uid)) return 'Ấn Thú đang gắn cho pet';
  return null;
}

export function sell(save: SaveData, uid: string, qty: number): string | null {
  const inst = save.inventory.find((i) => i.uid === uid);
  if (!inst) return 'Không tìm thấy vật phẩm';
  const def = DB.items.get(inst.itemId);
  if (def.type === 'quest' || def.type === 'costume') return 'Không thể bán vật phẩm này';
  const busy = inUseReason(save, inst);
  if (busy) return busy;
  const n = Math.min(qty, inst.qty);
  if (n < 1) return 'Số lượng không hợp lệ';
  inst.qty -= n;
  if (inst.qty <= 0) save.inventory.splice(save.inventory.indexOf(inst), 1);
  save.player.gold += sellPrice(def) * n;
  return null;
}

// ------------------------------------------------------------------ Dùng vật phẩm
export interface UseResult { message: string }

export function consumeItem(save: SaveData, uid: string, opts: { petUid?: string; speciesId?: string }, now: number): UseResult | string {
  const inst = save.inventory.find((i) => i.uid === uid);
  if (!inst) return 'Không tìm thấy vật phẩm';
  const def = DB.items.get(inst.itemId);
  if (!def.use) return 'Vật phẩm này không dùng được';
  let message = '';
  switch (def.use.type) {
    case 'exp': {
      const lv = addHeroExp(save, def.use.value);
      message = `+${def.use.value} EXP${lv ? ` — lên ${lv} cấp!` : ''}`;
      break;
    }
    case 'gold':
      save.player.gold += def.use.value;
      message = `+${def.use.value} vàng`;
      break;
    case 'petExp': {
      const pet = save.pets.find((p) => p.uid === opts.petUid);
      if (!pet) return 'Hãy chọn pet để cho ăn';
      const before = pet.level;
      addPetExp(pet, def.use.value, save.player.level);
      if (pet.level === before && pet.level >= Math.min(60, save.player.level + 5) && pet.exp === 0) return 'Pet đã đạt giới hạn cấp (cấp nhân vật +5)';
      message = `${DB.species.get(pet.speciesId).name} +${def.use.value} EXP${pet.level > before ? ` — lên cấp ${pet.level}!` : ''}`;
      break;
    }
    case 'summonSpeed': {
      const sid = opts.speciesId ?? Object.keys(save.album).find((k) => save.album[k].summoning && save.album[k].summoning!.endsAt > now);
      if (!sid || !entry(save, sid).summoning) return 'Không có pet nào đang triệu hồi';
      speedUpSummon(save, sid, def.use.value, now);
      message = `Rút ngắn ${def.use.value}% thời gian triệu hồi ${DB.species.get(sid).name}`;
      break;
    }
    default:
      return 'Chưa hỗ trợ hiệu ứng này';
  }
  inst.qty -= 1;
  if (inst.qty <= 0) save.inventory.splice(save.inventory.indexOf(inst), 1);
  return { message };
}

// ------------------------------------------------------------------ Lò rèn
export const STONE = 'mat_enhance_stone';
export const ENCHANT_SCROLL = 'mat_enchant_scroll';
export const ENCHANT_GOLD = 150;
export const UNSOCKET_GOLD = 50;

function equipment(save: SaveData, uid: string): { inst: ItemInstance; def: ItemDef } | string {
  const inst = save.inventory.find((i) => i.uid === uid);
  if (!inst) return 'Không tìm thấy trang bị';
  const def = DB.items.get(inst.itemId);
  if (def.type !== 'equipment') return 'Chỉ áp dụng cho trang bị';
  return { inst, def };
}

/** Cường hóa: trừ vàng + đá, roll tỉ lệ. Thất bại không giảm cấp, không vỡ đồ. */
export function enhance(save: SaveData, uid: string, rng: Rng): EnhanceResult | string {
  const e = equipment(save, uid);
  if (typeof e === 'string') return e;
  const res = rollEnhance(e.inst, save.player.gold, countItem(save.inventory, STONE), rng);
  if (!res.ok) return res.reason ?? 'Không thể cường hóa';
  save.player.gold -= res.goldCost;
  removeItem(save.inventory, STONE, res.stoneCost);
  e.inst.enhance = res.newLevel;
  save.stats.enhances++;
  onQuestEvent(save, { type: 'enhance' });
  return res;
}

export { enhanceCost };

export function socketGem(save: SaveData, uid: string, gemItemId: string): string | null {
  const e = equipment(save, uid);
  if (typeof e === 'string') return e;
  const gdef = DB.items.find(gemItemId);
  if (!gdef || gdef.type !== 'gem') return 'Không phải ngọc';
  const idx = e.inst.gems.indexOf(null);
  if (idx < 0) return e.inst.gems.length ? 'Hết lỗ khảm trống' : 'Trang bị không có lỗ khảm';
  if (e.inst.gems.includes(gemItemId)) return 'Mỗi trang bị chỉ khảm 1 viên mỗi loại';
  if (!removeItem(save.inventory, gemItemId, 1)) return 'Không có ngọc này trong túi';
  e.inst.gems[idx] = gemItemId;
  return null;
}

export function unsocketGem(save: SaveData, uid: string, idx: number): string | null {
  const e = equipment(save, uid);
  if (typeof e === 'string') return e;
  const g = e.inst.gems[idx];
  if (!g) return 'Lỗ khảm trống';
  if (save.player.gold < UNSOCKET_GOLD) return 'Không đủ vàng';
  save.player.gold -= UNSOCKET_GOLD;
  e.inst.gems[idx] = null;
  addItem(save.inventory, g, 1);
  return null;
}

export function enchant(save: SaveData, uid: string, rng: Rng): string | null {
  const e = equipment(save, uid);
  if (typeof e === 'string') return e;
  if (save.player.gold < ENCHANT_GOLD) return 'Không đủ vàng';
  if (!removeItem(save.inventory, ENCHANT_SCROLL, 1)) return `Cần 1 ${DB.items.get(ENCHANT_SCROLL).name}`;
  save.player.gold -= ENCHANT_GOLD;
  e.inst.enchant = rollEnchant(rng, e.def.levelReq);
  return null;
}

// ------------------------------------------------------------------ Kho đồ
export const STORAGE_CAPACITY = 120;

function moveStack(from: ItemInstance[], to: ItemInstance[], uid: string, qty: number, cap: number): string | null {
  const inst = from.find((i) => i.uid === uid);
  if (!inst) return 'Không tìm thấy vật phẩm';
  const def = DB.items.get(inst.itemId);
  const n = Math.min(Math.max(1, qty), inst.qty);
  const ex = def.stackable ? to.find((i) => i.itemId === inst.itemId) : undefined;
  if (!ex && to.length >= cap) return 'Không còn chỗ trống';
  if (ex) ex.qty += n;
  else if (n === inst.qty) { to.push(inst); from.splice(from.indexOf(inst), 1); return null; }
  else to.push({ ...structuredClone(inst), uid: inst.uid + '_s' + Date.now().toString(36), qty: n });
  inst.qty -= n;
  if (inst.qty <= 0) from.splice(from.indexOf(inst), 1);
  return null;
}

export function deposit(save: SaveData, uid: string, qty = Infinity): string | null {
  const inst = save.inventory.find((i) => i.uid === uid);
  if (inst) { const b = inUseReason(save, inst); if (b) return b; }
  return moveStack(save.inventory, save.storage, uid, qty, STORAGE_CAPACITY);
}

export function withdraw(save: SaveData, uid: string, qty = Infinity): string | null {
  return moveStack(save.storage, save.inventory, uid, qty, INVENTORY_CAPACITY);
}

// ------------------------------------------------------------------ Thú cưỡi
export function buyMount(save: SaveData, mountId: string): string | null {
  const m = DB.mounts.get(mountId);
  if (save.mounts.owned.includes(mountId)) return 'Đã sở hữu';
  if (!m.available || !m.modelId) return 'Thú cưỡi này chưa có model 3D hợp lệ — chưa mở bán';
  if (save.player.level < m.unlockLevel) return `Cần cấp ${m.unlockLevel}`;
  if (save.player.gold < m.price) return 'Không đủ vàng';
  save.player.gold -= m.price;
  save.mounts.owned.push(mountId);
  save.mounts.active ??= mountId;
  return null;
}

export function setActiveMount(save: SaveData, mountId: string | null): string | null {
  if (mountId && !save.mounts.owned.includes(mountId)) return 'Chưa sở hữu';
  save.mounts.active = mountId;
  if (!mountId) save.mounts.mounted = false;
  return null;
}

// ------------------------------------------------------------------ Pet
export function renamePet(save: SaveData, petUid: string, name: string): string | null {
  const pet = save.pets.find((p) => p.uid === petUid);
  if (!pet) return 'Không tìm thấy pet';
  const n = name.trim().slice(0, 16);
  pet.nickname = n || undefined;
  return null;
}

export function releasePet(save: SaveData, petUid: string): string | null {
  const pet = save.pets.find((p) => p.uid === petUid);
  if (!pet) return 'Không tìm thấy pet';
  if (save.formation.slots.includes(petUid)) return 'Pet đang trong đội hình';
  if (pet.training) return 'Pet đang huấn luyện';
  if (save.pets.length <= 1) return 'Phải giữ lại ít nhất 1 pet';
  if (pet.sigil) pet.sigil = undefined;
  save.pets.splice(save.pets.indexOf(pet), 1);
  return null;
}

/**
 * Phong ấn: biến một pet dư thành Ấn Thú theo chủng tộc (lấy cảm hứng từ hệ thống "pet sigil" của Tamer Saga —
 * tên gọi, chỉ số và chi phí ở đây là thiết kế riêng của dự án).
 */
export const SEAL_SIGIL_BY_RACE: Record<string, string> = {
  beast: 'sigil_wolf', sprite: 'sigil_slime', humanoid: 'sigil_orc', demon: 'sigil_flame', dragonkin: 'sigil_flame',
};
export const sealCost = (petLevel: number) => 40 + petLevel * 10;

export function sealPet(save: SaveData, petUid: string, rng: Rng): { itemId: string } | string {
  const pet = save.pets.find((p) => p.uid === petUid);
  if (!pet) return 'Không tìm thấy pet';
  if (save.formation.slots.includes(petUid)) return 'Pet đang trong đội hình';
  if (pet.training) return 'Pet đang huấn luyện';
  if (save.pets.length <= 1) return 'Phải giữ lại ít nhất 1 pet';
  const sp = DB.species.get(pet.speciesId);
  if (sp.isBoss) return 'Không thể phong ấn pet huyền thoại';
  const itemId = SEAL_SIGIL_BY_RACE[sp.race];
  if (!itemId) return 'Chủng tộc này chưa có Ấn Thú tương ứng';
  const cost = sealCost(pet.level);
  if (save.player.gold < cost) return 'Không đủ vàng';
  if (save.inventory.length >= INVENTORY_CAPACITY) return 'Túi đồ đã đầy';
  save.player.gold -= cost;
  pet.sigil = undefined; // Ấn Thú đang gắn (nếu có) vẫn ở lại trong túi
  save.pets.splice(save.pets.indexOf(pet), 1);
  addItem(save.inventory, itemId, 1, rng);
  return { itemId };
}

export function equipSigil(save: SaveData, petUid: string, itemUid: string | null): string | null {
  const pet = save.pets.find((p) => p.uid === petUid);
  if (!pet) return 'Không tìm thấy pet';
  if (itemUid === null) { pet.sigil = undefined; return null; }
  const inst = save.inventory.find((i) => i.uid === itemUid);
  if (!inst || DB.items.get(inst.itemId).type !== 'sigil') return 'Không phải Ấn Thú';
  for (const p of save.pets) if (p.sigil === itemUid) p.sigil = undefined;
  pet.sigil = itemUid;
  return null;
}

export function upgradePetSkill(save: SaveData, petUid: string, skillId: string): string | null {
  const pet = save.pets.find((p) => p.uid === petUid);
  if (!pet) return 'Không tìm thấy pet';
  const lvl = pet.skillLevels[skillId];
  if (lvl == null) return 'Pet không có kỹ năng này';
  const def = DB.skills.get(skillId);
  if (lvl >= def.maxLevel) return 'Đã đạt cấp tối đa';
  if (lvl >= pet.level) return 'Cấp kỹ năng không vượt quá cấp pet';
  const c = petSkillUpgradeCost(lvl);
  if (save.player.gold < c.gold) return 'Không đủ vàng';
  save.player.gold -= c.gold;
  pet.skillLevels[skillId] = lvl + 1;
  onQuestEvent(save, { type: 'skillUp' });
  return null;
}

// ------------------------------------------------------------------ Nông trại (huấn luyện pet)
export const TRAINING_PLANS = [
  { id: 'short', name: 'Huấn luyện ngắn', minutes: 10, goldPerLevel: 6, expPerLevel: 30 },
  { id: 'long', name: 'Huấn luyện dài', minutes: 60, goldPerLevel: 25, expPerLevel: 150 },
] as const;

export function startTraining(save: SaveData, petUid: string, planId: string, now: number): string | null {
  const pet = save.pets.find((p) => p.uid === petUid);
  const plan = TRAINING_PLANS.find((p) => p.id === planId);
  if (!pet || !plan) return 'Dữ liệu không hợp lệ';
  if (pet.training) return 'Pet đang huấn luyện';
  if (save.formation.slots.includes(petUid)) return 'Pet đang trong đội hình — hãy rút khỏi đội hình trước';
  if (save.pets.filter((p) => p.training).length >= 2) return 'Nông trại chỉ có 2 chuồng huấn luyện';
  const gold = plan.goldPerLevel * save.player.level;
  if (save.player.gold < gold) return 'Không đủ vàng';
  save.player.gold -= gold;
  const ms = save.settings.devFastTimers ? 3000 : plan.minutes * 60_000;
  pet.training = { startedAt: now, endsAt: now + ms, exp: plan.expPerLevel * save.player.level };
  return null;
}

export function claimTraining(save: SaveData, petUid: string, now: number): { exp: number; levels: number } | string {
  const pet = save.pets.find((p) => p.uid === petUid);
  if (!pet?.training) return 'Pet không huấn luyện';
  if (now < pet.training.endsAt) return 'Chưa xong';
  const exp = pet.training.exp;
  pet.training = undefined;
  const levels = addPetExp(pet, exp, save.player.level);
  return { exp, levels };
}

// ------------------------------------------------------------------ Thời trang
/** Công thức may trang phục thần thoại (thiết kế riêng của dự án). */
export const COSTUME_RECIPES = [
  { costume: 'costume_warrior_mythic', classId: 'warrior', levelReq: 12, gold: 1500, items: [{ itemId: 'mat_warlord_horn', qty: 1 }, { itemId: 'mat_orc_iron', qty: 5 }] },
  { costume: 'costume_mage_mythic', classId: 'mage', levelReq: 12, gold: 1500, items: [{ itemId: 'mat_warlord_horn', qty: 1 }, { itemId: 'mat_fox_fur', qty: 2 }] },
  { costume: 'costume_ranger_mythic', classId: 'ranger', levelReq: 12, gold: 1500, items: [{ itemId: 'mat_warlord_horn', qty: 1 }, { itemId: 'mat_wolf_fang', qty: 6 }] },
  { costume: 'costume_priest_mythic', classId: 'priest', levelReq: 12, gold: 1500, items: [{ itemId: 'mat_warlord_horn', qty: 1 }, { itemId: 'mat_slime_gel', qty: 6 }] },
] as const;

export function craftCostume(save: SaveData, costumeId: string, rng: Rng): string | null {
  const r = COSTUME_RECIPES.find((c) => c.costume === costumeId);
  if (!r) return 'Không có công thức';
  if (r.classId !== save.player.classId) return 'Trang phục không dành cho nghề của bạn';
  if (save.inventory.some((i) => i.itemId === costumeId)) return 'Đã sở hữu trang phục này';
  if (save.player.level < r.levelReq) return `Cần cấp ${r.levelReq}`;
  if (save.player.gold < r.gold) return 'Không đủ vàng';
  for (const it of r.items) if (countItem(save.inventory, it.itemId) < it.qty) return `Thiếu ${DB.items.get(it.itemId).name} (${countItem(save.inventory, it.itemId)}/${it.qty})`;
  save.player.gold -= r.gold;
  for (const it of r.items) removeItem(save.inventory, it.itemId, it.qty);
  addItem(save.inventory, costumeId, 1, rng);
  return null;
}

export function toggleCostume(save: SaveData) {
  save.player.costumeVisible = !save.player.costumeVisible;
}

export function setTitle(save: SaveData, title: string | undefined): string | null {
  if (title && !save.player.titles.includes(title)) return 'Chưa đạt danh hiệu này';
  save.player.title = title;
  return null;
}

// ------------------------------------------------------------------ Triệu hồi
export function claimSummonAction(save: SaveData, speciesId: string, rng: Rng, now: number): string | null {
  const p = claimSummon(save, speciesId, rng, now);
  return p ? null : 'Chưa thể nhận pet';
}

/** Số pet tối đa được sở hữu (giới hạn túi pet). */
export const PET_CAPACITY = 24;
export const isHeroSlot = (v: string | null) => v === HERO;

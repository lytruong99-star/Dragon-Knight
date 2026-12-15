import type { Rng } from '../core/rng';
import { DB } from '../data';
import type { ObjectiveDef, QuestDef } from '../data/schema';
import { CLASS_CODE, equippedInstances } from '../characters/hero';
import { addItem, countItem } from '../inventory/inventory';
import { createPet } from '../pets/pets';
import type { PetInstance, SaveData } from '../persistence/schema';
import { addHeroExp } from '../progression/hero-progress';

export type QuestState = 'locked' | 'available' | 'active' | 'ready' | 'completed';

export type QuestEvent =
  | { type: 'talk'; target: string }
  | { type: 'kill'; target: string; count?: number; zone?: string }
  | { type: 'defeatBoss'; target: string }
  | { type: 'enterZone'; target: string }
  | { type: 'formation' }
  | { type: 'enhance' }
  | { type: 'challenge'; target: string }
  | { type: 'summon'; target: string }
  | { type: 'skillUp' };

/** Các mục tiêu tính từ trạng thái hiện tại (không cộng dồn). */
const STATEFUL = new Set<ObjectiveDef['type']>(['level', 'collect', 'equip', 'albumUnlock']);

export function todayKey(now = Date.now()) {
  const d = new Date(now);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function resetDailyIfNeeded(save: SaveData, now = Date.now()) {
  const k = todayKey(now);
  if (save.quests.daily.date !== k) {
    save.quests.daily = { date: k, done: [] };
    save.quests.active = save.quests.active.filter((a) => DB.quests.find(a.id)?.type !== 'daily');
  }
}

export function questState(save: SaveData, q: QuestDef): QuestState {
  if (q.type === 'daily' ? save.quests.daily.done.includes(q.id) : save.quests.completed.includes(q.id)) return 'completed';
  const act = save.quests.active.find((a) => a.id === q.id);
  if (act) return isComplete(save, q, act.progress) ? 'ready' : 'active';
  if (save.player.level < q.levelReq) return 'locked';
  if (!q.prereq.every((p) => save.quests.completed.includes(p))) return 'locked';
  return 'available';
}

function statefulValue(save: SaveData, o: ObjectiveDef): number {
  switch (o.type) {
    case 'level': return save.player.level;
    case 'collect': return countItem(save.inventory, o.target!);
    case 'equip': return equippedInstances(save).length;
    case 'albumUnlock': return Object.values(save.album).filter((a) => a.defeated > 0).length;
    default: return 0;
  }
}

export function objectiveProgress(save: SaveData, q: QuestDef, progress: number[]): number[] {
  return q.objectives.map((o, i) => Math.min(o.count, STATEFUL.has(o.type) ? statefulValue(save, o) : progress[i] ?? 0));
}

export function isComplete(save: SaveData, q: QuestDef, progress: number[]) {
  const p = objectiveProgress(save, q, progress);
  return q.objectives.every((o, i) => p[i] >= o.count);
}

export function accept(save: SaveData, id: string, now = Date.now()): string | null {
  const q = DB.quests.get(id);
  const st = questState(save, q);
  if (st !== 'available') return st === 'locked' ? 'Chưa đủ điều kiện' : 'Nhiệm vụ đã nhận';
  save.quests.active.push({ id, progress: q.objectives.map(() => 0), acceptedAt: now });
  // Nếu mục tiêu "đến khu vực" đã thỏa (đang đứng trong khu) thì tính luôn.
  onQuestEvent(save, { type: 'enterZone', target: save.world.zoneId });
  return null;
}

export function abandon(save: SaveData, id: string) {
  save.quests.active = save.quests.active.filter((a) => a.id !== id);
}

/** Cập nhật tiến độ theo sự kiện gameplay. Trả về các nhiệm vụ vừa hoàn thành mục tiêu. */
export function onQuestEvent(save: SaveData, ev: QuestEvent): string[] {
  const changed: string[] = [];
  for (const a of save.quests.active) {
    const q = DB.quests.find(a.id);
    if (!q) continue;
    const before = isComplete(save, q, a.progress);
    q.objectives.forEach((o, i) => {
      if (o.type !== ev.type || STATEFUL.has(o.type)) return;
      const target = 'target' in ev ? ev.target : undefined;
      if (o.target && o.target !== '*' && o.target !== target) return;
      if (o.zone && 'zone' in ev && ev.zone !== o.zone) return;
      const inc = ev.type === 'kill' ? ev.count ?? 1 : 1;
      a.progress[i] = Math.min(o.count, (a.progress[i] ?? 0) + inc);
    });
    if (!before && isComplete(save, q, a.progress)) changed.push(q.id);
  }
  return changed;
}

export function resolveItemId(save: SaveData, itemId: string) {
  return itemId.replace('{class}', CLASS_CODE[save.player.classId]);
}

export interface QuestRewardResult {
  exp: number;
  gold: number;
  items: { itemId: string; qty: number }[];
  pet?: PetInstance;
  unlocks: string[];
  title?: string;
  levelsGained: number;
}

export function turnIn(save: SaveData, id: string, rng: Rng, now = Date.now()): QuestRewardResult | string {
  const q = DB.quests.get(id);
  if (questState(save, q) !== 'ready') return 'Chưa hoàn thành mục tiêu';
  const r = q.rewards;
  save.quests.active = save.quests.active.filter((a) => a.id !== id);
  if (q.type === 'daily') save.quests.daily.done.push(id);
  else save.quests.completed.push(id);
  // Nhiệm vụ "thu thập" tiêu hao vật phẩm khi trả.
  for (const o of q.objectives) if (o.type === 'collect' && o.target) {
    const inv = save.inventory;
    let left = o.count;
    for (let i = inv.length - 1; i >= 0 && left > 0; i--) if (inv[i].itemId === o.target) {
      const take = Math.min(left, inv[i].qty);
      inv[i].qty -= take; left -= take;
      if (inv[i].qty <= 0) inv.splice(i, 1);
    }
  }
  save.player.gold += r.gold;
  const items = r.items.map((it) => ({ itemId: resolveItemId(save, it.itemId), qty: it.qty }));
  for (const it of items) addItem(save.inventory, it.itemId, it.qty, rng);
  let pet: PetInstance | undefined;
  if (r.pet) {
    pet = createPet(r.pet, rng, 1);
    save.pets.push(pet);
    const e = (save.album[r.pet] ??= { seen: true, defeated: 0, challengeWon: false, summons: 0 });
    e.seen = true;
  }
  for (const u of r.unlocks) applyUnlock(save, u);
  if (r.title && !save.player.titles.includes(r.title)) save.player.titles.push(r.title);
  const lv = addHeroExp(save, r.exp);
  void now;
  return { exp: r.exp, gold: r.gold, items, pet, unlocks: r.unlocks, title: r.title, levelsGained: lv };
}

export function applyUnlock(save: SaveData, u: string) {
  if (u.startsWith('zone:')) {
    const z = u.slice(5);
    if (!save.world.unlockedZones.includes(z)) save.world.unlockedZones.push(z);
  } else if (u.startsWith('mount:')) {
    const m = u.slice(6);
    if (!save.mounts.owned.includes(m)) save.mounts.owned.push(m);
    save.mounts.active ??= m;
  } else if (u.startsWith('emblem_')) {
    if (!save.emblems.unlocked.includes(u)) save.emblems.unlocked.push(u);
    save.emblems.levels[u] ??= 1;
    save.emblems.active ??= u;
  } else {
    save.flags[u] = true;
  }
}

/** Nhiệm vụ NPC này có thể giao/nhận trả. */
export function npcQuests(save: SaveData, npcId: string) {
  return DB.quests.all()
    .map((q) => ({ q, st: questState(save, q) }))
    .filter(({ q, st }) => (st === 'available' && q.giver === npcId) || ((st === 'ready' || st === 'active') && q.turnIn === npcId) || (st === 'active' && q.giver === npcId));
}

/** Đối thoại với NPC: cập nhật mục tiêu "talk". */
export function talkTo(save: SaveData, npcId: string) {
  return onQuestEvent(save, { type: 'talk', target: npcId });
}

/** Gợi ý điểm đến cho mục tiêu đầu tiên chưa xong (dùng cho tự tìm đường). */
export function questNavTarget(save: SaveData, id: string): { zoneId: string; pos: [number, number]; label: string } | null {
  const q = DB.quests.find(id);
  const a = save.quests.active.find((x) => x.id === id);
  if (!q || !a) return null;
  const prog = objectiveProgress(save, q, a.progress);
  if (isComplete(save, q, a.progress)) {
    const npc = DB.npcs.get(q.turnIn);
    return { zoneId: npc.zone, pos: npc.pos, label: `Trả nhiệm vụ: ${npc.name}` };
  }
  const i = q.objectives.findIndex((o, k) => prog[k] < o.count);
  const o = q.objectives[i];
  if (o.type === 'talk' && o.target) {
    const npc = DB.npcs.get(o.target);
    return { zoneId: npc.zone, pos: npc.pos, label: o.label };
  }
  if (o.type === 'enterZone' && o.target) return { zoneId: o.target, pos: DB.zones.get(o.target).spawn, label: o.label };
  if ((o.type === 'kill' || o.type === 'collect') && o.target) {
    for (const z of DB.zones.all()) {
      const enc = z.encounters.find((e) => e.species === o.target || (o.type === 'collect' && DB.species.find(e.species)?.drops.some((d) => d.itemId === o.target)));
      if (enc) return { zoneId: z.id, pos: enc.center, label: o.label };
    }
  }
  if (o.type === 'kill' && o.target === '*') {
    const z = DB.zones.get(o.zone ?? (save.world.zoneId === 'thanh_gio_bac' ? 'binh_nguyen_orc' : save.world.zoneId));
    if (z.encounters[0]) return { zoneId: z.id, pos: z.encounters[0].center, label: o.label };
  }
  if (o.type === 'defeatBoss' && o.target) {
    const z = DB.zones.all().find((zz) => zz.boss?.species === o.target);
    if (z?.boss) return { zoneId: z.id, pos: z.boss.pos, label: o.label };
  }
  return null;
}

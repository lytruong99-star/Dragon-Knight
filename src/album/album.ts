import type { Rng } from '../core/rng';
import { DB } from '../data';
import type { AlbumEntry, SaveData } from '../persistence/schema';
import { countItem, removeItem } from '../inventory/inventory';
import { createPet } from '../pets/pets';
import { onQuestEvent } from '../quests/quests';

/**
 * Quy trình Album (theo tinh thần game gốc):
 * 1 gặp → 2 đánh bại lần đầu (mở thông tin) → 3 khiêu chiến bản sao → 4 mở quyền triệu hồi →
 * 5 trả vàng/nguyên liệu → 6 chờ thời gian triệu hồi → 7 nhận pet.
 */
export type AlbumStage = 'unknown' | 'seen' | 'defeated' | 'summonable' | 'summoning' | 'ready';

export function entry(save: SaveData, speciesId: string): AlbumEntry {
  return (save.album[speciesId] ??= { seen: false, defeated: 0, challengeWon: false, summons: 0 });
}

export function stage(save: SaveData, speciesId: string, now = Date.now()): AlbumStage {
  const e = save.album[speciesId];
  if (!e || (!e.seen && !e.defeated)) return 'unknown';
  if (e.summoning) return now >= e.summoning.endsAt ? 'ready' : 'summoning';
  if (e.challengeWon) return 'summonable';
  if (e.defeated > 0) return 'defeated';
  return 'seen';
}

export function markSeen(save: SaveData, speciesId: string) {
  entry(save, speciesId).seen = true;
}

export function recordDefeat(save: SaveData, speciesId: string) {
  const e = entry(save, speciesId);
  e.seen = true;
  e.defeated++;
}

export function canChallenge(save: SaveData, speciesId: string): string | null {
  const sp = DB.species.get(speciesId);
  if (!sp.capturable) return 'Không thể khế ước';
  const st = stage(save, speciesId);
  if (st === 'unknown' || st === 'seen') return 'Cần đánh bại ít nhất 1 lần';
  if (save.album[speciesId].challengeWon) return 'Đã mở quyền triệu hồi';
  return null;
}

export function winChallenge(save: SaveData, speciesId: string) {
  entry(save, speciesId).challengeWon = true;
}

export function summonCheck(save: SaveData, speciesId: string): string | null {
  const sp = DB.species.get(speciesId);
  const st = stage(save, speciesId);
  if (st !== 'summonable') return st === 'summoning' || st === 'ready' ? 'Đang triệu hồi' : 'Chưa mở quyền triệu hồi';
  if (save.player.gold < sp.summonCost.gold) return 'Không đủ vàng';
  for (const it of sp.summonCost.items) if (countItem(save.inventory, it.itemId) < it.qty) return `Thiếu ${DB.items.get(it.itemId).name} (${countItem(save.inventory, it.itemId)}/${it.qty})`;
  return null;
}

export function startSummon(save: SaveData, speciesId: string, now = Date.now()): string | null {
  const err = summonCheck(save, speciesId);
  if (err) return err;
  const sp = DB.species.get(speciesId);
  save.player.gold -= sp.summonCost.gold;
  for (const it of sp.summonCost.items) removeItem(save.inventory, it.itemId, it.qty);
  const dur = (save.settings.devFastTimers ? 3 : sp.summonTimeSec) * 1000;
  entry(save, speciesId).summoning = { startedAt: now, endsAt: now + dur };
  return null;
}

export function speedUpSummon(save: SaveData, speciesId: string, pct: number, now = Date.now()) {
  const s = save.album[speciesId]?.summoning;
  if (!s) return;
  const left = Math.max(0, s.endsAt - now);
  s.endsAt = now + Math.round(left * (1 - pct / 100));
}

export function claimSummon(save: SaveData, speciesId: string, rng: Rng, now = Date.now()) {
  const e = save.album[speciesId];
  if (!e?.summoning || now < e.summoning.endsAt) return null;
  e.summoning = undefined;
  e.summons++;
  const pet = createPet(speciesId, rng, 1);
  save.pets.push(pet);
  save.stats.summons++;
  onQuestEvent(save, { type: 'summon', target: speciesId });
  return pet;
}

export function albumCompletion(save: SaveData) {
  const all = DB.species.all();
  const unlocked = all.filter((s) => (save.album[s.id]?.defeated ?? 0) > 0).length;
  return { unlocked, total: all.length };
}

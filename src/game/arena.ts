/**
 * Đấu Trường luyện tập (offline): đối thủ là đội quái do AI điều khiển, KHÔNG phải người chơi thật.
 * PvP thật cần máy chủ — chưa triển khai (xem ROADMAP Phase 5).
 */
import type { Rng } from '../core/rng';
import { DB } from '../data';
import { todayKey } from '../quests/quests';
import type { SaveData } from '../persistence/schema';

export const ARENA_TIERS = [
  { id: 0, name: 'Hạng Đồng', levelOffset: -2, size: 3, goldPerLevel: 6, rep: 1 },
  { id: 1, name: 'Hạng Bạc', levelOffset: 0, size: 4, goldPerLevel: 10, rep: 2 },
  { id: 2, name: 'Hạng Vàng', levelOffset: 2, size: 5, goldPerLevel: 16, rep: 4 },
] as const;

export const ARENA_DAILY_REWARDS = 10;

export function arenaState(save: SaveData) {
  const today = todayKey();
  const a = (save.arena ??= { date: today, wins: 0, rating: 1000 });
  if (a.date !== today) { a.date = today; a.wins = 0; }
  return a;
}

/** Chọn đội đối thủ AI từ các loài thường (không boss) đã xuất hiện ở các khu đã mở. */
export function arenaOpponents(save: SaveData, tier: number, rng: Rng): { speciesId: string; level: number }[] {
  const t = ARENA_TIERS[tier] ?? ARENA_TIERS[0];
  const zones = new Set(save.world.unlockedZones);
  let pool = DB.species.all().filter((s) => !s.isBoss && zones.has(s.zone));
  if (pool.length < 2) pool = DB.species.all().filter((s) => !s.isBoss && s.zone === 'binh_nguyen_orc');
  const lvl = Math.max(1, save.player.level + t.levelOffset);
  return Array.from({ length: t.size }, () => ({ speciesId: rng.pick(pool).id, level: Math.max(1, lvl + rng.int(-1, 1)) }));
}

export function arenaReward(save: SaveData, tier: number, win: boolean) {
  const a = arenaState(save);
  const t = ARENA_TIERS[tier] ?? ARENA_TIERS[0];
  if (!win) { a.rating = Math.max(0, a.rating - 8); return { gold: 0, rep: 0, rating: -8, capped: false }; }
  a.rating += 12 + tier * 4;
  if (a.wins >= ARENA_DAILY_REWARDS) return { gold: 0, rep: 0, rating: 12 + tier * 4, capped: true };
  a.wins++;
  const gold = t.goldPerLevel * save.player.level;
  save.player.gold += gold;
  save.player.reputation += t.rep;
  return { gold, rep: t.rep, rating: 12 + tier * 4, capped: false };
}

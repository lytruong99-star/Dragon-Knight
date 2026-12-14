import { DB } from '../data';
import type { ZoneDef } from '../data/schema';
import type { SaveData } from '../persistence/schema';
import type { BattleKind } from '../combat/builder';

export const CITY_ZONE = 'thanh_gio_bac';

export function zone(id: string): ZoneDef {
  return DB.zones.get(id);
}

export function isSafe(zoneId: string) {
  return zone(zoneId).type === 'SAFE';
}

/**
 * Cổng kiểm tra trước mọi trận đấu. Trận ngoài thế giới (wild/boss) CHỈ được phép ở khu COMBAT.
 * Album challenge và đấu trường là trận "instanced" (cảnh chiến đấu riêng) nên được mở từ thành phố.
 */
export function canStartBattle(zoneId: string, kind: BattleKind): string | null {
  const z = DB.zones.find(zoneId);
  if (!z) return 'Khu vực không tồn tại';
  if ((kind === 'wild' || kind === 'boss') && z.type !== 'COMBAT') return `${z.name} là khu vực an toàn — không thể giao chiến`;
  return null;
}

export type ZoneLock = { ok: true } | { ok: false; reason: string };

export function zoneAccess(save: SaveData, zoneId: string): ZoneLock {
  const z = DB.zones.find(zoneId);
  if (!z) return { ok: false, reason: 'Khu vực không tồn tại' };
  if (!z.implemented) return { ok: false, reason: 'Khu vực đang được xây dựng (Phase 3) — chưa mở trong bản Vertical Slice' };
  if (save.player.level < z.unlock.level) return { ok: false, reason: `Cần cấp ${z.unlock.level}` };
  if (z.unlock.quest && !save.world.unlockedZones.includes(zoneId)) {
    const q = DB.quests.find(z.unlock.quest);
    const done = save.quests.completed.includes(z.unlock.quest) || save.quests.active.some((a) => a.id === z.unlock.quest);
    if (!done) return { ok: false, reason: `Cần nhận nhiệm vụ «${q?.name ?? z.unlock.quest}»` };
  }
  return { ok: true };
}

export function travel(save: SaveData, zoneId: string): string | null {
  const a = zoneAccess(save, zoneId);
  if (!a.ok) return a.reason;
  const z = zone(zoneId);
  save.world.zoneId = zoneId;
  save.world.pos = [...z.spawn];
  if (!save.world.unlockedZones.includes(zoneId)) save.world.unlockedZones.push(zoneId);
  return null;
}

export function bossReady(save: SaveData, zoneId: string, now = Date.now()): string | null {
  const z = zone(zoneId);
  if (!z.boss) return 'Không có boss';
  if (z.boss.requiresQuest) {
    const has = save.quests.active.some((q) => q.id === z.boss!.requiresQuest) || save.quests.completed.includes(z.boss.requiresQuest);
    if (!has) return `Cần nhận nhiệm vụ «${DB.quests.find(z.boss.requiresQuest)?.name}»`;
  }
  const cd = save.world.bossCooldowns[z.boss.species] ?? 0;
  if (now < cd) return `Boss đang hồi sinh (${Math.ceil((cd - now) / 1000)} giây)`;
  return null;
}

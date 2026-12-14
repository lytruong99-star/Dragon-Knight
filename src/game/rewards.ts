import type { Rng } from '../core/rng';
import { DB } from '../data';
import type { Battle } from '../combat/engine';
import type { BattleContext } from '../combat/builder';
import { recordDefeat, winChallenge, markSeen } from '../album/album';
import { addItem } from '../inventory/inventory';
import { addPetExp } from '../pets/pets';
import { teamPetUids } from '../formation/formation';
import { onQuestEvent, questState } from '../quests/quests';
import { addHeroExp } from '../progression/hero-progress';
import { ACHIEVEMENTS } from '../progression/leveling';
import type { SaveData } from '../persistence/schema';
import { arenaReward } from './arena';

export interface BattleRewards {
  win: boolean;
  exp: number;
  petExp: number;
  gold: number;
  items: { itemId: string; qty: number }[];
  levelsGained: number;
  petLevels: { uid: string; gained: number }[];
  albumUnlocked: string[];
  challengeWon?: string;
  questsReady: string[];
  achievements: string[];
  stats: ReturnType<Battle['summary']>;
  arena?: ReturnType<typeof arenaReward>;
}

/** Áp kết quả trận vào save. Thua: không mất gì ngoài thời gian (đúng tinh thần thân thiện, không pay-to-win). */
export function applyBattleResult(save: SaveData, battle: Battle, ctx: BattleContext, rng: Rng, now = Date.now()): BattleRewards {
  const win = battle.winner === 'A';
  const summary = battle.summary();
  const res: BattleRewards = { win, exp: 0, petExp: 0, gold: 0, items: [], levelsGained: 0, petLevels: [], albumUnlocked: [], questsReady: [], achievements: [], stats: summary };
  save.stats.battles++;
  for (const s of summary) if (s.side === 'A') save.stats.dmgDealt += s.dmgDealt;
  const enemies = battle.units.filter((u) => u.side === 'B' && u.speciesId);
  for (const e of enemies) markSeen(save, e.speciesId!);
  // Đấu Trường luyện tập: không tính hạ quái/rơi đồ/EXP (tránh cày trong khu an toàn), chỉ vàng + danh vọng có giới hạn ngày.
  if (ctx.kind === 'arena') {
    if (win) save.stats.wins++; else save.stats.losses++;
    res.arena = arenaReward(save, ctx.arenaTier ?? 0, win);
    res.gold = res.arena.gold;
    res.achievements = checkAchievements(save);
    return res;
  }
  if (!win) {
    save.stats.losses++;
    return res;
  }
  save.stats.wins++;
  const readyBefore = new Set(save.quests.active.filter((a) => { const q = DB.quests.find(a.id); return q && questState(save, q) === 'ready'; }).map((a) => a.id));
  const killed = enemies.filter((u) => !u.alive);
  const questsReady = new Set<string>();
  for (const u of killed) {
    const sp = DB.species.get(u.speciesId!);
    const firstTime = (save.album[sp.id]?.defeated ?? 0) === 0;
    recordDefeat(save, sp.id);
    if (firstTime) res.albumUnlocked.push(sp.id);
    save.stats.kills[sp.id] = (save.stats.kills[sp.id] ?? 0) + 1;
    save.stats.totalKills++;
    if (sp.isBoss) save.stats.bossKills++;
    const lvlDiff = u.level - save.player.level;
    const mul = Math.max(0.3, Math.min(1.5, 1 + lvlDiff * 0.08));
    if (ctx.kind !== 'challenge') {
      res.exp += Math.round(sp.expBase * (1 + u.level * 0.35) * mul);
      res.gold += Math.round(sp.goldBase * (1 + u.level * 0.2) * rng.range(0.85, 1.15));
      for (const d of sp.drops) if (rng.chance(d.chance)) res.items.push({ itemId: d.itemId, qty: d.qty });
    }
    for (const q of onQuestEvent(save, { type: sp.isBoss ? 'defeatBoss' : 'kill', target: sp.id, zone: ctx.zoneId })) questsReady.add(q);
  }
  if (ctx.kind === 'challenge' && ctx.speciesId) {
    winChallenge(save, ctx.speciesId);
    res.challengeWon = ctx.speciesId;
    for (const q of onQuestEvent(save, { type: 'challenge', target: ctx.speciesId })) questsReady.add(q);
    res.exp = Math.round(DB.species.get(ctx.speciesId).expBase * 2);
  }
  if (ctx.kind === 'boss') {
    const z = DB.zones.get(ctx.zoneId);
    if (z.boss) save.world.bossCooldowns[z.boss.species] = now + z.boss.cooldownSec * 1000;
  }
  // Gộp vật phẩm cùng loại
  const merged = new Map<string, number>();
  for (const it of res.items) merged.set(it.itemId, (merged.get(it.itemId) ?? 0) + it.qty);
  res.items = [...merged].map(([itemId, qty]) => ({ itemId, qty }));
  for (const it of res.items) addItem(save.inventory, it.itemId, it.qty, rng);
  save.player.gold += res.gold;
  res.levelsGained = addHeroExp(save, res.exp);
  res.petExp = Math.round(res.exp * 0.8);
  for (const uid of teamPetUids(save)) {
    const pet = save.pets.find((p) => p.uid === uid);
    if (pet) res.petLevels.push({ uid, gained: addPetExp(pet, res.petExp, save.player.level) });
  }
  res.achievements = checkAchievements(save);
  // Mục tiêu dạng trạng thái (level, collect…) có thể vừa đạt.
  for (const a of save.quests.active) {
    const q = DB.quests.find(a.id);
    if (q && !readyBefore.has(q.id) && questState(save, q) === 'ready') questsReady.add(q.id);
  }
  res.questsReady = [...questsReady].filter((id) => !readyBefore.has(id));
  return res;
}

export function checkAchievements(save: SaveData): string[] {
  const got: string[] = [];
  for (const a of ACHIEVEMENTS) {
    if (save.achievements.includes(a.id) || !a.check(save)) continue;
    save.achievements.push(a.id);
    save.player.reputation += a.rep;
    if (a.title && !save.player.titles.includes(a.title)) save.player.titles.push(a.title);
    got.push(a.id);
  }
  return got;
}

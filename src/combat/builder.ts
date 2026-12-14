import { applyPctBonus } from '../core/bonus';
import { Rng } from '../core/rng';
import { DB } from '../data';
import type { ZoneDef } from '../data/schema';
import { heroClass, heroSkills, heroStats } from '../characters/hero';
import { activeEmblem, emblemStatPct, teamEffects } from '../emblems/emblems';
import { applyFormationBonus, HERO } from '../formation/formation';
import type { PetInstance, SaveData } from '../persistence/schema';
import { petStats, speciesStats, petDisplayName } from '../pets/pets';
import type { BattleSetup, CombatantInput, Side } from './types';

export type BattleKind = 'wild' | 'boss' | 'challenge' | 'arena';

export interface BattleContext {
  kind: BattleKind;
  zoneId: string;
  /** id cụm quái trên bản đồ (để xoá/hồi sinh sau trận). */
  encounterId?: string;
  /** Loài chính (album challenge / boss). */
  speciesId?: string;
  enemies: { speciesId: string; level: number }[];
  /** Hạng Đấu Trường luyện tập (kind = 'arena'). */
  arenaTier?: number;
}

export function heroCombatant(save: SaveData, slot: number): CombatantInput {
  const cls = heroClass(save);
  const skills = heroSkills(save);
  const fdef = DB.formations.get(save.formation.id);
  const stats = applyFormationBonus(heroStats(save).total, fdef, save.formation.levels[fdef.id] ?? 1, slot);
  const passive = DB.skills.get(cls.passive).passive;
  return {
    uid: HERO, name: save.player.name, side: 'A', slot, level: save.player.level, kind: 'hero', modelId: cls.models[save.player.gender], classId: cls.id,
    race: 'humanoid', stats, basicSkill: cls.basicSkill,
    skills: skills.filter((s) => s.def.kind === 'active' && s.unlocked).map((s) => ({ id: s.def.id, level: s.level })),
    ultimate: { id: cls.ultimate, level: save.player.skillLevels[cls.ultimate] ?? 1 },
    rageThreshold: cls.rageThreshold, passives: passive ? [passive] : [],
  };
}

export function petCombatant(save: SaveData, pet: PetInstance, slot: number): CombatantInput {
  const sp = DB.species.get(pet.speciesId);
  const fdef = DB.formations.get(save.formation.id);
  let stats = petStats(pet, save.inventory);
  const em = activeEmblem(save);
  if (em) stats = applyPctBonus(stats, emblemStatPct(em.def, em.level));
  stats = applyFormationBonus(stats, fdef, save.formation.levels[fdef.id] ?? 1, slot);
  return {
    uid: pet.uid, name: petDisplayName(pet), side: 'A', slot, level: pet.level, kind: 'pet', modelId: sp.modelId, speciesId: sp.id, race: sp.race,
    stats, basicSkill: sp.basicSkill, skills: sp.skills.map((id) => ({ id, level: pet.skillLevels[id] ?? 1 })),
    ultimate: sp.ultimate ? { id: sp.ultimate, level: pet.skillLevels[sp.ultimate] ?? 1 } : undefined,
    rageThreshold: sp.rageThreshold, passives: sp.passives,
  };
}

export function monsterCombatant(speciesId: string, level: number, side: Side, slot: number, uid: string, mult = 1): CombatantInput {
  const sp = DB.species.get(speciesId);
  const skillLevel = Math.max(1, Math.min(10, Math.floor(level / 6) + 1));
  return {
    uid, name: sp.name, side, slot, level, kind: sp.isBoss ? 'boss' : 'monster', modelId: sp.modelId, speciesId, race: sp.race,
    stats: speciesStats(sp, level, mult), basicSkill: sp.basicSkill, skills: sp.skills.map((id) => ({ id, level: skillLevel })),
    ultimate: sp.ultimate ? { id: sp.ultimate, level: skillLevel } : undefined, rageThreshold: sp.rageThreshold, passives: sp.passives, bossAi: sp.bossAi,
  };
}

/** Thứ tự đặt quái: tiền tuyến giữa → hai cánh → trung tuyến → hậu tuyến. */
const ENEMY_ORDER = [3, 0, 6, 4, 1, 7, 5, 2, 8];

/** Điểm "lì đòn" dùng cho tự sắp xếp đội hình. */
export function tankScore(save: SaveData, uid: string): number {
  const c = uid === HERO ? heroCombatant(save, 0) : (() => { const p = save.pets.find((x) => x.uid === uid); return p ? petCombatant(save, p, 0) : null; })();
  if (!c) return 0;
  const healer = [c.basicSkill, ...c.skills.map((s) => s.id)].some((id) => DB.skills.get(id).effects.some((e) => e.type === 'heal'));
  return c.stats.hp * (1 + (c.stats.pdef + c.stats.mdef) / 100) * (1 + c.stats.block / 100) * (healer ? 0.6 : 1);
}

export function buildPlayerTeam(save: SaveData): CombatantInput[] {
  const out: CombatantInput[] = [];
  save.formation.slots.forEach((v, slot) => {
    if (!v) return;
    if (v === HERO) out.push(heroCombatant(save, slot));
    else {
      const pet = save.pets.find((p) => p.uid === v);
      if (pet) out.push(petCombatant(save, pet, slot));
    }
  });
  return out;
}

export function buildEnemyTeam(ctx: BattleContext): CombatantInput[] {
  const boss = ctx.kind === 'boss' ? ctx.enemies.find((e) => DB.species.get(e.speciesId).isBoss) : undefined;
  const others = ctx.enemies.filter((e) => e !== boss);
  const out: CombatantInput[] = [];
  const order = [...ENEMY_ORDER];
  if (boss) {
    order.splice(order.indexOf(4), 1);
    out.push(monsterCombatant(boss.speciesId, boss.level, 'B', 4, `b_boss`));
  }
  const mult = ctx.kind === 'challenge' ? 1.15 : 1;
  others.slice(0, 9 - out.length).forEach((e, i) => {
    const primary = ctx.kind === 'challenge' && i === 0;
    out.push(monsterCombatant(e.speciesId, e.level, 'B', order[i], `b_${i}`, primary ? 1.3 : mult));
  });
  return out;
}

export function makeSummonFactory(seedPrefix = 'sum') {
  let n = 0;
  return (speciesId: string, level: number, side: Side, slot: number) => monsterCombatant(speciesId, level, side, slot, `${seedPrefix}_${side}_${n++}`);
}

export function buildBattleSetup(save: SaveData, ctx: BattleContext, seed: number): BattleSetup {
  return {
    seed,
    a: buildPlayerTeam(save),
    b: buildEnemyTeam(ctx),
    teamA: teamEffects(save),
    summonFactory: makeSummonFactory(),
  };
}

/** Sinh nhóm quái cho một cụm encounter. */
export function rollEncounterGroup(zone: ZoneDef, encounterId: string, rng: Rng): { speciesId: string; level: number }[] {
  const enc = zone.encounters.find((e) => e.id === encounterId);
  if (!enc) throw new Error(`Encounter ${encounterId} không có trong ${zone.id}`);
  const size = rng.int(enc.groupSize[0], enc.groupSize[1]);
  const out = [{ speciesId: enc.species, level: rng.int(enc.level[0], enc.level[1]) }];
  for (let i = 1; i < size; i++) {
    const sp = enc.companions.length && rng.chance(40) ? rng.pick(enc.companions) : enc.species;
    out.push({ speciesId: sp, level: rng.int(enc.level[0], enc.level[1]) });
  }
  return out;
}

export function bossGroup(zone: ZoneDef): { speciesId: string; level: number }[] {
  if (!zone.boss) return [];
  return [{ speciesId: zone.boss.species, level: zone.boss.level }, ...zone.boss.escorts.map((s) => ({ speciesId: s, level: Math.max(1, zone.boss!.level - 3) }))];
}

/** Khiêu chiến bản sao trong Album: loài chính mạnh hơn + 2 bản sao thường. */
export function challengeGroup(speciesId: string): { speciesId: string; level: number }[] {
  const sp = DB.species.get(speciesId);
  const lvl = sp.challengeLevel;
  if (sp.isBoss) return [{ speciesId, level: lvl }];
  return [{ speciesId, level: lvl }, { speciesId, level: Math.max(1, lvl - 1) }, { speciesId, level: Math.max(1, lvl - 1) }];
}

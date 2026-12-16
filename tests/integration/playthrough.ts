/** Kịch bản chơi bằng logic thật, dùng chung cho các test tích hợp theo khu. */
import { expect } from 'vitest';
import { Rng } from '../../src/core/rng';
import { DB } from '../../src/data';
import { accept, questState, talkTo, turnIn, onQuestEvent } from '../../src/quests/quests';
import { canStartBattle, travel, bossReady, zone, zoneAccess } from '../../src/world/zones';
import { bossGroup, challengeGroup, rollEncounterGroup, tankScore, type BattleContext } from '../../src/combat/builder';
import { autoArrange, setFormation } from '../../src/formation/formation';
import { canChallenge, claimSummon, startSummon, stage } from '../../src/album/album';
import { equipBest, equipItem, upgradeSkill } from '../../src/characters/hero';
import { enhanceCost, itemScore, rollEnhance } from '../../src/equipment/equipment';
import { countItem, removeItem } from '../../src/inventory/inventory';
import type { SaveData } from '../../src/persistence/schema';
import { exportJson } from '../../src/persistence/save';
import fs from 'node:fs';
import { fight, freshSave } from '../helpers';

export const T0 = 1_700_000_000_000;

export function grind(save: SaveData, encId: string, n: number, seedBase: number) {
  const z = zone(save.world.zoneId);
  let wins = 0;
  for (let i = 0; i < n; i++) {
    const rng = new Rng(seedBase + i);
    const ctx: BattleContext = { kind: 'wild', zoneId: z.id, encounterId: encId, enemies: rollEncounterGroup(z, encId, rng) };
    if (fight(save, ctx, seedBase * 31 + i).rewards.win) wins++;
  }
  return wins;
}

export function complete(save: SaveData, id: string, rng: Rng) {
  expect(questState(save, DB.quests.get(id))).toBe('ready');
  const r = turnIn(save, id, rng);
  expect(typeof r).not.toBe('string');
  equipBest(save, itemScore);
  return r;
}

export function autoFormation(save: SaveData) {
  const pets = save.pets.map((p) => p.uid);
  const errs = setFormation(save, save.formation.id, autoArrange(save, save.formation.id, pets, (u) => tankScore(save, u)));
  expect(errs).toEqual([]);
}

/** Chơi trọn Phase 1: tạo nhân vật → Bình Nguyên Orc → đánh bại Orc Đại Tướng → trả Q7. */
export function playVerticalSlice(cls: SaveData['player']['classId']) {
  const save = freshSave(cls, 1234);
  save.settings.devFastTimers = true;
  const rng = new Rng(99);
  expect(save.world.zoneId).toBe('thanh_gio_bac');
  // Thành phố là SAFE: không thể đánh quái ngoài thế giới
  expect(canStartBattle('thanh_gio_bac', 'wild')).toMatch(/an toàn/);
  expect(canStartBattle('thanh_gio_bac', 'boss')).toMatch(/an toàn/);
  expect(travel(save, 'binh_nguyen_orc')).toMatch(/nhiệm vụ/);

  // Q1: nhận pet Cáo Lửa
  expect(accept(save, 'q_main_01')).toBeNull();
  talkTo(save, 'npc_summoner');
  complete(save, 'q_main_01', rng);
  expect(save.pets.map((p) => p.speciesId)).toEqual(['fire_fox']);
  // Q2: đội hình
  accept(save, 'q_main_02');
  autoFormation(save);
  onQuestEvent(save, { type: 'formation' });
  complete(save, 'q_main_02', rng);
  const helm = save.inventory.find((i) => i.itemId === 'eq_helm_1')!;
  expect(equipItem(save, helm.uid)).toBeNull();
  // Q3: dịch chuyển tới Bình Nguyên Orc
  accept(save, 'q_main_03');
  expect(travel(save, 'binh_nguyen_orc')).toBeNull();
  onQuestEvent(save, { type: 'enterZone', target: 'binh_nguyen_orc' });
  expect(canStartBattle('binh_nguyen_orc', 'wild')).toBeNull();
  grind(save, 'enc_slime', 3, 100);
  complete(save, 'q_main_03', rng);
  expect(save.album['slime_moss'].defeated).toBeGreaterThan(0);

  // Q4: sói + khiêu chiến album + triệu hồi
  accept(save, 'q_main_04');
  grind(save, 'enc_slime', 4, 150);
  grind(save, 'enc_wolf', 4, 200);
  expect(canChallenge(save, 'wolf_wild')).toBeNull();
  const ch = fight(save, { kind: 'challenge', zoneId: 'thanh_gio_bac', speciesId: 'wolf_wild', enemies: challengeGroup('wolf_wild') }, 777);
  if (!ch.rewards.win) grind(save, 'enc_wolf', 6, 260);
  if (!ch.rewards.win) expect(fight(save, { kind: 'challenge', zoneId: 'thanh_gio_bac', speciesId: 'wolf_wild', enemies: challengeGroup('wolf_wild') }, 778).rewards.win).toBe(true);
  expect(stage(save, 'wolf_wild')).toBe('summonable');
  const cost = DB.species.get('wolf_wild').summonCost;
  while (countItem(save.inventory, 'mat_wolf_fang') < (cost.items[0]?.qty ?? 0)) grind(save, 'enc_wolf', 2, 300 + save.stats.battles);
  save.player.gold = Math.max(save.player.gold, cost.gold);
  expect(startSummon(save, 'wolf_wild', T0)).toBeNull();
  expect(claimSummon(save, 'wolf_wild', rng, T0 + 1000)).toBeNull();
  const wolf = claimSummon(save, 'wolf_wild', rng, T0 + 5000);
  expect(wolf?.speciesId).toBe('wolf_wild');
  complete(save, 'q_main_04', rng);
  // Người chơi thu phục thêm Slime Rêu (hồi máu) để có pet thứ 3 khi lên cấp 9
  let gs = 0;
  while (canChallenge(save, 'slime_moss') === null && gs++ < 3) {
    fight(save, { kind: 'challenge', zoneId: 'thanh_gio_bac', speciesId: 'slime_moss', enemies: challengeGroup('slime_moss') }, 880 + gs);
  }
  while (countItem(save.inventory, 'mat_slime_gel') < 3 && gs++ < 30) grind(save, 'enc_slime', 2, 900 + save.stats.battles);
  save.player.gold = Math.max(save.player.gold, 200);
  expect(startSummon(save, 'slime_moss', T0)).toBeNull();
  expect(claimSummon(save, 'slime_moss', rng, T0 + 5000)?.speciesId).toBe('slime_moss');
  autoFormation(save);

  // Q5–Q6: goblin, orc (lên cấp)
  let g0 = 0;
  while (save.player.level < 4 && g0++ < 40) grind(save, 'enc_wolf', 2, 380 + save.stats.battles);
  expect(accept(save, 'q_main_05')).toBeNull();
  let guard = 0;
  while (questState(save, DB.quests.get('q_main_05')) !== 'ready' && guard++ < 40) grind(save, save.player.level < 5 ? 'enc_wolf' : 'enc_goblin', 2, 400 + save.stats.battles);
  complete(save, 'q_main_05', rng);
  g0 = 0;
  while (save.player.level < 8 && g0++ < 60) grind(save, 'enc_goblin', 2, 560 + save.stats.battles);
  expect(accept(save, 'q_main_06')).toBeNull();
  guard = 0;
  while (questState(save, DB.quests.get('q_main_06')) !== 'ready' && guard++ < 80) grind(save, save.player.level < 9 ? 'enc_goblin' : 'enc_orc', 2, 600 + save.stats.battles);
  complete(save, 'q_main_06', rng);
  autoFormation(save);
  const w2 = save.inventory.find((i) => DB.items.get(i.itemId).slot === 'weapon' && DB.items.get(i.itemId).levelReq > 1)!;
  expect(equipItem(save, w2.uid)).toBeNull();

  // Nâng cấp kỹ năng + cường hoá
  const skill = DB.classes.get(cls).skills[0];
  expect(upgradeSkill(save, skill)).toBeNull();
  const c = enhanceCost(w2);
  save.player.gold -= c.gold; removeItem(save.inventory, 'mat_enhance_stone', c.stones);
  expect(rollEnhance(w2, save.player.gold, 99, new Rng(5)).ok).toBe(true);

  // Q7: Boss
  g0 = 0;
  while (save.player.level < 11 && g0++ < 80) grind(save, 'enc_orc', 2, 900 + save.stats.battles);
  expect(accept(save, 'q_main_07')).toBeNull();
  expect(bossReady(save, 'binh_nguyen_orc', T0)).toBeNull();
  let bossWon = false;
  for (let attempt = 0; attempt < 6 && !bossWon; attempt++) {
    const ctx: BattleContext = { kind: 'boss', zoneId: 'binh_nguyen_orc', speciesId: 'orc_warlord', enemies: bossGroup(zone('binh_nguyen_orc')) };
    const fr = fight(save, ctx, 5000 + attempt);
    bossWon = fr.rewards.win;
    if (process.env.DIAG) console.log(cls, 'Lv', save.player.level, 'pets', save.pets.map((p) => p.speciesId + '@' + p.level).join(','), 'formation', save.formation.slots.join('|'), 'rounds', fr.battle.round, 'winner', fr.battle.winner,
      fr.battle.units.map((u) => `${u.name}${u.alive ? '' : '✝'} ${u.hp}/${u.maxHp} dmg${u.dmgDealt} atk${u.stats.patk}/${u.stats.matk} def${u.stats.pdef}`).join(' ; '));
    if (!bossWon) grind(save, 'enc_orc', 4, 7000 + attempt * 10);
  }
  expect(bossWon).toBe(true);
  expect(save.stats.kills['orc_warlord']).toBe(1);
  expect(bossReady(save, 'binh_nguyen_orc', T0)).toMatch(/hồi sinh/);
  expect(travel(save, 'thanh_gio_bac')).toBeNull();
  complete(save, 'q_main_07', rng);
  expect(save.emblems.unlocked).toContain('emblem_fire');
  expect(save.player.titles).toContain('Kẻ Diệt Orc');
  return { save, rng };
}

/** Đánh quái cho tới khi nhiệm vụ đủ điều kiện trả (có giới hạn để test không chạy vô hạn). */
export function grindUntilReady(save: SaveData, questId: string, encId: (s: SaveData) => string, max = 120) {
  let n = 0;
  while (questState(save, DB.quests.get(questId)) !== 'ready' && n++ < max) grind(save, encId(save), 2, 20_000 + save.stats.battles);
  expect(questState(save, DB.quests.get(questId))).toBe('ready');
}

/** Thu phục một loài qua Album: khiêu chiến (đánh thêm nếu thua), gom nguyên liệu rồi triệu hồi. */
export function capturePet(save: SaveData, rng: Rng, speciesId: string, materialEnc: string, retryEnc: string, seed: number) {
  let tries = 0;
  while (canChallenge(save, speciesId) === null && tries++ < 4) {
    if (!fight(save, { kind: 'challenge', zoneId: 'thanh_gio_bac', speciesId, enemies: challengeGroup(speciesId) }, seed + tries).rewards.win) grind(save, retryEnc, 3, seed + 1000 + save.stats.battles);
  }
  const cost = DB.species.get(speciesId).summonCost;
  let g = 0;
  while (countItem(save.inventory, cost.items[0].itemId) < cost.items[0].qty && g++ < 30) grind(save, materialEnc, 2, seed + 2000 + save.stats.battles);
  expect(save.player.gold).toBeGreaterThanOrEqual(cost.gold);
  expect(startSummon(save, speciesId, T0)).toBeNull();
  expect(claimSummon(save, speciesId, rng, T0 + 10 * 60_000)?.speciesId).toBe(speciesId);
  autoFormation(save);
}

/** Chơi tiếp khu 2: Q8 → Q13, đánh bại Hoa Tiên Tử. Trả về số liệu để test in ra. */
export function playForest(cls: SaveData['player']['classId']) {
  const { save, rng } = playVerticalSlice(cls);
  const ZONE = 'rung_hoa_linh';

  // Q8: bái kiến Quốc Vương
  expect(accept(save, 'q_main_08')).toBeNull();
  talkTo(save, 'npc_king');
  complete(save, 'q_main_08', rng);

  // Chưa đủ cấp 16 thì không vào được rừng.
  if (save.player.level < 16) expect(zoneAccess(save, ZONE)).toEqual({ ok: false, reason: 'Cần cấp 16' });

  // Q9: rèn luyện ở Bình Nguyên tới cấp 16
  expect(accept(save, 'q_main_09')).toBeNull();
  expect(travel(save, 'binh_nguyen_orc')).toBeNull();
  grindUntilReady(save, 'q_main_09', () => 'enc_orc');
  complete(save, 'q_main_09', rng);
  expect(save.player.level).toBeGreaterThanOrEqual(16);

  // Q10: vào Rừng Hoa Linh, đánh Nấm Tinh
  expect(accept(save, 'q_main_10')).toBeNull();
  expect(travel(save, ZONE)).toBeNull();
  onQuestEvent(save, { type: 'enterZone', target: ZONE });
  const battlesAt16 = save.stats.battles;
  grindUntilReady(save, 'q_main_10', () => 'enc_shroom');
  complete(save, 'q_main_10', rng);
  expect(save.album['shroom_sprite'].defeated).toBeGreaterThan(0);
  // Mới vào rừng (cấp ~16) thì Hoa Tiên Tử phải quá sức: thử trên bản sao save, không ảnh hưởng tiến trình.
  const early = structuredClone(save);
  const earlyCtx: BattleContext = { kind: 'boss', zoneId: ZONE, speciesId: 'flower_fairy', enemies: bossGroup(zone(ZONE)) };
  expect(fight(early, earlyCtx, 49_999).rewards.win).toBe(false);

  // Q11: Ong Phép + ngòi ong → vũ khí cấp 3
  expect(accept(save, 'q_main_11')).toBeNull();
  grindUntilReady(save, 'q_main_11', (s) => (s.player.level < 18 ? 'enc_shroom' : 'enc_bee'));
  complete(save, 'q_main_11', rng);
  const weapon = save.inventory.find((i) => i.uid === save.player.equipment.weapon);
  expect(weapon?.itemId).toMatch(/^eq_weapon_[a-z]+_3$/);

  // Thu phục một pet của rừng: khiêu chiến Nấm Tinh trong Album rồi triệu hồi.
  let tries = 0;
  while (canChallenge(save, 'shroom_sprite') === null && tries++ < 4) {
    if (!fight(save, { kind: 'challenge', zoneId: 'thanh_gio_bac', speciesId: 'shroom_sprite', enemies: challengeGroup('shroom_sprite') }, 40_000 + tries).rewards.win) grind(save, 'enc_bee', 3, 41_000 + save.stats.battles);
  }
  const cost = DB.species.get('shroom_sprite').summonCost;
  let g = 0;
  while (countItem(save.inventory, 'mat_spore_dust') < cost.items[0].qty && g++ < 30) grind(save, 'enc_shroom', 2, 42_000 + save.stats.battles);
  expect(save.player.gold).toBeGreaterThanOrEqual(cost.gold);
  expect(startSummon(save, 'shroom_sprite', T0)).toBeNull();
  expect(claimSummon(save, 'shroom_sprite', rng, T0 + 200_000)?.speciesId).toBe('shroom_sprite');
  autoFormation(save);

  // Q12: Cây Gai Ăn Thịt, đạt cấp 21
  expect(accept(save, 'q_main_12')).toBeNull();
  grindUntilReady(save, 'q_main_12', (s) => (s.player.level < 20 ? 'enc_bee' : 'enc_maneater'));
  complete(save, 'q_main_12', rng);
  autoFormation(save);

  // Boss bị khóa cho tới khi nhận Q13.
  expect(bossReady(save, ZONE, T0)).toMatch(/nhiệm vụ/);
  expect(accept(save, 'q_main_13')).toBeNull();
  expect(bossReady(save, ZONE, T0)).toBeNull();
  // Bản lưu cho E2E (tests/e2e/forest.spec.ts): sinh bằng chính kịch bản này, không chỉnh tay chỉ số.
  //   WRITE_E2E_FIXTURE=pre-fairy npx vitest run tests/integration/rung-hoa-linh.test.ts -t warrior
  if (cls === 'warrior' && process.env.WRITE_E2E_FIXTURE === 'pre-fairy') fs.writeFileSync('tests/e2e/fixtures/pre-fairy.json', exportJson(save));
  let bossWon = false;
  let attempts = 0;
  let fightLevel = 0;
  for (; attempts < 6 && !bossWon; attempts++) {
    const ctx: BattleContext = { kind: 'boss', zoneId: ZONE, speciesId: 'flower_fairy', enemies: bossGroup(zone(ZONE)) };
    fightLevel = save.player.level;
    const fr = fight(save, ctx, 50_000 + attempts);
    bossWon = fr.rewards.win;
    if (process.env.DIAG) console.log(cls, 'Lv', save.player.level, 'pets', save.pets.map((p) => p.speciesId + '@' + p.level).join(','), 'rounds', fr.battle.round, 'winner', fr.battle.winner,
      fr.battle.units.map((u) => `${u.name}${u.alive ? '' : '✝'} ${u.hp}/${u.maxHp} dmg${u.dmgDealt}`).join(' ; '));
    if (!bossWon) grind(save, 'enc_grove', 4, 51_000 + attempts * 10);
  }
  expect(bossWon).toBe(true);
  // Trận thắng diễn ra khi người chơi đã đạt cấp yêu cầu của Q13 (21), thấp hơn boss (25).
  expect(fightLevel).toBeGreaterThanOrEqual(21);
  expect(save.stats.kills['flower_fairy']).toBe(1);
  expect(countItem(save.inventory, 'mat_fairy_petal')).toBeGreaterThanOrEqual(1);
  expect(travel(save, 'thanh_gio_bac')).toBeNull();
  complete(save, 'q_main_13', rng);
  expect(save.emblems.unlocked).toContain('emblem_wind');
  expect(save.player.titles).toContain('Người Giải Phóng Rừng Hoa');
  return { save, rng, battlesAt16, attempts, fightLevel };
}

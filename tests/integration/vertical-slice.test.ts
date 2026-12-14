import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/core/rng';
import { DB } from '../../src/data';
import { accept, questState, talkTo, turnIn, onQuestEvent } from '../../src/quests/quests';
import { canStartBattle, travel, bossReady, zone } from '../../src/world/zones';
import { bossGroup, challengeGroup, rollEncounterGroup, tankScore, type BattleContext } from '../../src/combat/builder';
import { autoArrange, setFormation } from '../../src/formation/formation';
import { canChallenge, claimSummon, startSummon, stage } from '../../src/album/album';
import { equipBest, equipItem, upgradeSkill } from '../../src/characters/hero';
import { enhanceCost, itemScore, rollEnhance } from '../../src/equipment/equipment';
import { countItem, removeItem } from '../../src/inventory/inventory';
import { MemoryBackend, SaveManager, exportJson, importJson } from '../../src/persistence/save';
import type { SaveData } from '../../src/persistence/schema';
import { fight, freshSave } from '../helpers';

const T0 = 1_700_000_000_000;

function grind(save: SaveData, encId: string, n: number, seedBase: number) {
  const z = zone(save.world.zoneId);
  let wins = 0;
  for (let i = 0; i < n; i++) {
    const rng = new Rng(seedBase + i);
    const ctx: BattleContext = { kind: 'wild', zoneId: z.id, encounterId: encId, enemies: rollEncounterGroup(z, encId, rng) };
    if (fight(save, ctx, seedBase * 31 + i).rewards.win) wins++;
  }
  return wins;
}

function complete(save: SaveData, id: string, rng: Rng) {
  expect(questState(save, DB.quests.get(id))).toBe('ready');
  const r = turnIn(save, id, rng);
  expect(typeof r).not.toBe('string');
  equipBest(save, itemScore);
  return r;
}

function autoFormation(save: SaveData) {
  const pets = save.pets.map((p) => p.uid);
  const errs = setFormation(save, save.formation.id, autoArrange(save, save.formation.id, pets, (u) => tankScore(save, u)));
  expect(errs).toEqual([]);
}

describe.each(['warrior', 'mage', 'ranger', 'priest'] as const)('Vòng lặp Vertical Slice — %s', (cls) => {
  it('tạo nhân vật → thành phố → nhiệm vụ → Bình Nguyên Orc → pet → boss → về thành → nâng cấp', async () => {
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

    // Lưu / tải / export / import
    const mgr = new SaveManager(new MemoryBackend());
    await mgr.save(save);
    const loaded = await mgr.load(save.slot);
    expect(loaded?.player.level).toBe(save.player.level);
    expect(loaded?.pets.length).toBe(save.pets.length);
    expect(importJson(exportJson(save)).player.name).toBe('Tester');
    // eslint-disable-next-line no-console
    console.log(`[${cls}] cấp ${save.player.level}, ${save.stats.battles} trận (${save.stats.wins} thắng), pet: ${save.pets.map((p) => `${p.speciesId}@${p.level}`).join(', ')}`);
  });
});

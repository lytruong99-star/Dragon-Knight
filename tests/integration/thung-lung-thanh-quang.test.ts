import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { DB } from '../../src/data';
import { accept, onQuestEvent } from '../../src/quests/quests';
import { bossReady, canStartBattle, travel, zone, zoneAccess } from '../../src/world/zones';
import { bossGroup, type BattleContext } from '../../src/combat/builder';
import { countItem } from '../../src/inventory/inventory';
import { LAYOUTS } from '../../src/world/layouts';
import { MemoryBackend, SaveManager, exportJson } from '../../src/persistence/save';
import manifest from '../../assets/manifest.json';
import { fight } from '../helpers';
import { autoFormation, capturePet, complete, grind, grindUntilReady, playForest, T0 } from './playthrough';

const ZONE = 'thung_lung_thanh_quang';

describe('Thung Lũng Thánh Quang — dữ liệu và bố cục', () => {
  it('khu đã mở sau Rừng Hoa Linh, có bố cục, nhóm quái thuộc đúng khu và boss cần nhiệm vụ Q18', () => {
    const z = zone(ZONE);
    expect(z.implemented).toBe(true);
    expect(z.type).toBe('COMBAT');
    expect(z.unlock).toEqual({ level: 26, quest: 'q_main_13' });
    expect(LAYOUTS[ZONE]).toBeDefined();
    expect(z.encounters.length).toBeGreaterThanOrEqual(3);
    for (const e of z.encounters) {
      for (const sp of [e.species, ...e.companions]) expect(DB.species.get(sp).zone).toBe(ZONE);
      expect(e.level[0]).toBeGreaterThanOrEqual(z.levelRange[0]);
      expect(e.level[1]).toBeLessThanOrEqual(z.levelRange[1]);
      expect(Math.hypot(...e.center)).toBeLessThan(LAYOUTS[ZONE].walkRadius);
      // Nhóm quái không nằm trong hồ.
      for (const s of LAYOUTS[ZONE].specials.filter((x) => x.kind === 'pond')) {
        expect(Math.hypot(e.center[0] - s.pos[0], e.center[1] - s.pos[1]), e.id).toBeGreaterThan((s.size ?? 8) + e.radius);
      }
    }
    expect(z.boss?.species).toBe('unicorn');
    expect(z.boss?.requiresQuest).toBe('q_main_18');
    expect(DB.species.get('unicorn').placeholderModel).toBe(true);
    expect(canStartBattle(ZONE, 'wild')).toBeNull();
    const L = LAYOUTS[ZONE];
    const assets = new Set([...L.placements.map((p) => p.asset), ...L.scatter.flatMap((s) => s.assets)]);
    const ids = new Set(manifest.assets.map((a: { id: string }) => a.id));
    for (const a of assets) expect(ids.has(a), a).toBe(true);
    // NPC nhiệm vụ của khu đứng trong vùng đi được.
    for (const n of DB.npcs.all().filter((x) => x.zone === ZONE)) expect(Math.hypot(...n.pos)).toBeLessThan(L.walkRadius);
  });
});

describe.each(['warrior', 'mage', 'ranger', 'priest'] as const)('Thung Lũng Thánh Quang — %s', (cls) => {
  it('Q14 → Q18: chơi tiếp từ Rừng Hoa Linh, thu phục Tinh Linh Ánh Sáng, đánh bại Độc Giác Thú ở cấp phù hợp', async () => {
    const { save, rng } = playForest(cls);

    // Q14: rèn luyện ở Rừng Hoa Linh tới cấp 26
    expect(accept(save, 'q_main_14')).toBeNull();
    if (save.player.level < 26) expect(zoneAccess(save, ZONE)).toEqual({ ok: false, reason: 'Cần cấp 26' });
    expect(travel(save, 'rung_hoa_linh')).toBeNull();
    grindUntilReady(save, 'q_main_14', () => 'enc_grove');
    complete(save, 'q_main_14', rng);
    expect(save.player.level).toBeGreaterThanOrEqual(26);

    // Q15: vào thung lũng, đánh Tinh Linh Ánh Sáng
    expect(accept(save, 'q_main_15')).toBeNull();
    expect(travel(save, ZONE)).toBeNull();
    onQuestEvent(save, { type: 'enterZone', target: ZONE });
    const battlesAt26 = save.stats.battles;
    const lossesAt26 = save.stats.losses;
    grindUntilReady(save, 'q_main_15', () => 'enc_sprite');
    complete(save, 'q_main_15', rng);
    // Mới vào thung lũng (cấp ~26) thì Độc Giác Thú phải quá sức: thử trên bản sao save.
    const early = structuredClone(save);
    const earlyCtx: BattleContext = { kind: 'boss', zoneId: ZONE, speciesId: 'unicorn', enemies: bossGroup(zone(ZONE)) };
    const earlyFight = fight(early, earlyCtx, 69_999);
    if (process.env.DIAG) console.log(cls, 'early Lv', early.player.level, 'rounds', earlyFight.battle.round, earlyFight.battle.units.map((u) => `${u.name}${u.alive ? '' : '✝'} ${u.hp}/${u.maxHp} dmg${u.dmgDealt}`).join(' ; '));
    expect(earlyFight.rewards.win).toBe(false);

    // Q16: U Linh Hồ Gương + tinh chất → vũ khí cấp 4
    expect(accept(save, 'q_main_16')).toBeNull();
    grindUntilReady(save, 'q_main_16', (s) => (s.player.level < 28 ? 'enc_sprite' : 'enc_wraith'));
    complete(save, 'q_main_16', rng);
    const weapon = save.inventory.find((i) => i.uid === save.player.equipment.weapon);
    expect(weapon?.itemId).toMatch(/^eq_weapon_[a-z]+_4$/);

    // Thu phục Tinh Linh Ánh Sáng qua Album.
    capturePet(save, rng, 'light_sprite', 'enc_sprite', 'enc_wraith', 60_000);
    expect(save.pets.some((p) => p.speciesId === 'light_sprite')).toBe(true);

    // Q17: Golem Pha Lê, đạt cấp 31
    expect(accept(save, 'q_main_17')).toBeNull();
    grindUntilReady(save, 'q_main_17', (s) => (s.player.level < 30 ? 'enc_wraith' : 'enc_golem'), 160);
    complete(save, 'q_main_17', rng);
    autoFormation(save);

    // Boss bị khóa cho tới khi nhận Q18.
    expect(bossReady(save, ZONE, T0)).toMatch(/nhiệm vụ/);
    expect(accept(save, 'q_main_18')).toBeNull();
    expect(bossReady(save, ZONE, T0)).toBeNull();
    // Bản lưu cho E2E (tests/e2e/valley.spec.ts), sinh bằng chính kịch bản này (D-016):
    //   WRITE_E2E_FIXTURE=pre-unicorn npx vitest run tests/integration/thung-lung-thanh-quang.test.ts -t warrior
    if (cls === 'warrior' && process.env.WRITE_E2E_FIXTURE === 'pre-unicorn') fs.writeFileSync('tests/e2e/fixtures/pre-unicorn.json', exportJson(save));
    let bossWon = false;
    let attempts = 0;
    let fightLevel = 0;
    for (; attempts < 6 && !bossWon; attempts++) {
      const ctx: BattleContext = { kind: 'boss', zoneId: ZONE, speciesId: 'unicorn', enemies: bossGroup(zone(ZONE)) };
      fightLevel = save.player.level;
      const fr = fight(save, ctx, 70_000 + attempts);
      bossWon = fr.rewards.win;
      if (process.env.DIAG) console.log(cls, 'Lv', save.player.level, 'pets', save.pets.map((p) => p.speciesId + '@' + p.level).join(','), 'rounds', fr.battle.round, 'winner', fr.battle.winner,
        fr.battle.units.map((u) => `${u.name}${u.alive ? '' : '✝'} ${u.hp}/${u.maxHp} dmg${u.dmgDealt}`).join(' ; '));
      if (!bossWon) grind(save, 'enc_temple', 4, 71_000 + attempts * 10);
    }
    expect(bossWon).toBe(true);
    // Thắng khi người chơi đã đạt cấp yêu cầu của Q18 (31), thấp hơn boss (35).
    expect(fightLevel).toBeGreaterThanOrEqual(31);
    expect(save.stats.kills['unicorn']).toBe(1);
    expect(countItem(save.inventory, 'mat_unicorn_horn')).toBeGreaterThanOrEqual(1);
    expect(travel(save, 'thanh_gio_bac')).toBeNull();
    complete(save, 'q_main_18', rng);
    expect(save.emblems.unlocked).toContain('emblem_light');
    expect(save.player.titles).toContain('Người Thanh Tẩy Thánh Quang');

    const mgr = new SaveManager(new MemoryBackend());
    await mgr.save(save);
    const loaded = await mgr.load(save.slot);
    expect(loaded?.quests.completed).toContain('q_main_18');
    expect(loaded?.world.unlockedZones).toContain(ZONE);

    const valleyBattles = save.stats.battles - battlesAt26;
    // eslint-disable-next-line no-console
    console.log(`[${cls}] Thung Lũng Thánh Quang: cấp ${save.player.level}, ${valleyBattles} trận trong thung lũng (thua ${save.stats.losses - lossesAt26}), boss thắng ở lần ${attempts} khi cấp ${fightLevel}, pet: ${save.pets.map((p) => `${p.speciesId}@${p.level}`).join(', ')}`);
  });
});

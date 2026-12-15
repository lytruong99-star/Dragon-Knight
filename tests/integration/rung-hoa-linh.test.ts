import { describe, expect, it } from 'vitest';
import { DB } from '../../src/data';
import { accept, onQuestEvent, questState, talkTo } from '../../src/quests/quests';
import { bossReady, canStartBattle, travel, zone, zoneAccess } from '../../src/world/zones';
import { bossGroup, challengeGroup, type BattleContext } from '../../src/combat/builder';
import { canChallenge, claimSummon, startSummon } from '../../src/album/album';
import { countItem } from '../../src/inventory/inventory';
import { LAYOUTS } from '../../src/world/layouts';
import fs from 'node:fs';
import { MemoryBackend, SaveManager, exportJson } from '../../src/persistence/save';
import type { SaveData } from '../../src/persistence/schema';
import { fight } from '../helpers';
import manifest from '../../assets/manifest.json';
import { autoFormation, complete, grind, playVerticalSlice, T0 } from './playthrough';

const ZONE = 'rung_hoa_linh';

/** Đánh quái cho tới khi nhiệm vụ đủ điều kiện trả (có giới hạn để test không chạy vô hạn). */
function grindUntilReady(save: SaveData, questId: string, encId: (s: SaveData) => string, max = 120) {
  let n = 0;
  while (questState(save, DB.quests.get(questId)) !== 'ready' && n++ < max) grind(save, encId(save), 2, 20_000 + save.stats.battles);
  expect(questState(save, DB.quests.get(questId))).toBe('ready');
}

describe('Rừng Hoa Linh — dữ liệu và bố cục', () => {
  it('khu đã mở, có bố cục, nhóm quái thuộc đúng khu và boss cần nhiệm vụ Q13', () => {
    const z = zone(ZONE);
    expect(z.implemented).toBe(true);
    expect(z.type).toBe('COMBAT');
    expect(LAYOUTS[ZONE]).toBeDefined();
    expect(z.encounters.length).toBeGreaterThanOrEqual(3);
    for (const e of z.encounters) {
      expect(DB.species.get(e.species).zone).toBe(ZONE);
      expect(e.level[0]).toBeGreaterThanOrEqual(z.levelRange[0]);
      expect(e.level[1]).toBeLessThanOrEqual(z.levelRange[1]);
      // Tâm nhóm quái nằm trong vùng đi được của bản đồ.
      expect(Math.hypot(...e.center)).toBeLessThan(LAYOUTS[ZONE].walkRadius);
    }
    expect(z.boss?.requiresQuest).toBe('q_main_13');
    expect(canStartBattle(ZONE, 'wild')).toBeNull();
    // Mọi asset trong bố cục đều có trong manifest.
    const L = LAYOUTS[ZONE];
    const assets = new Set([...L.placements.map((p) => p.asset), ...L.scatter.flatMap((s) => s.assets)]);
    const ids = new Set(manifest.assets.map((a: { id: string }) => a.id));
    for (const a of assets) expect(ids.has(a), a).toBe(true);
  });
});

describe.each(['warrior', 'mage', 'ranger', 'priest'] as const)('Rừng Hoa Linh — %s', (cls) => {
  it('Q8 → Q13: vào rừng, thu phục pet mới, đánh bại Hoa Tiên Tử ở cấp phù hợp', async () => {
    const { save, rng } = playVerticalSlice(cls);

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
    //   WRITE_E2E_FIXTURE=1 npx vitest run tests/integration/rung-hoa-linh.test.ts -t warrior
    if (cls === 'warrior' && process.env.WRITE_E2E_FIXTURE) fs.writeFileSync('tests/e2e/fixtures/pre-fairy.json', exportJson(save));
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

    // Lưu và tải lại giữ nguyên tiến trình khu 2.
    const mgr = new SaveManager(new MemoryBackend());
    await mgr.save(save);
    const loaded = await mgr.load(save.slot);
    expect(loaded?.quests.completed).toContain('q_main_13');
    expect(loaded?.world.unlockedZones).toContain(ZONE);

    const forestBattles = save.stats.battles - battlesAt16;
    // eslint-disable-next-line no-console
    console.log(`[${cls}] Rừng Hoa Linh: cấp ${save.player.level}, ${forestBattles} trận trong rừng, boss thắng ở lần ${attempts} khi cấp ${fightLevel}, pet: ${save.pets.map((p) => `${p.speciesId}@${p.level}`).join(', ')}`);
  });
});

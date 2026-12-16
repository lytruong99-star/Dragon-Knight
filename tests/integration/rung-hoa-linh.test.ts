import { describe, expect, it } from 'vitest';
import { DB } from '../../src/data';
import { canStartBattle, zone } from '../../src/world/zones';
import { LAYOUTS } from '../../src/world/layouts';
import { MemoryBackend, SaveManager } from '../../src/persistence/save';
import manifest from '../../assets/manifest.json';
import { playForest } from './playthrough';

const ZONE = 'rung_hoa_linh';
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
    const { save, battlesAt16, attempts, fightLevel } = playForest(cls);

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

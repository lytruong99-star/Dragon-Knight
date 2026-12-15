import { describe, expect, it } from 'vitest';
import { MemoryBackend, SaveManager, exportJson, importJson } from '../../src/persistence/save';
import { playVerticalSlice } from './playthrough';

describe.each(['warrior', 'mage', 'ranger', 'priest'] as const)('Vòng lặp Vertical Slice — %s', (cls) => {
  it('tạo nhân vật → thành phố → nhiệm vụ → Bình Nguyên Orc → pet → boss → về thành → nâng cấp', async () => {
    const { save } = playVerticalSlice(cls);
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

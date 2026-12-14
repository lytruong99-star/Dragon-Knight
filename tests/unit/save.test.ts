import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { IdbBackend, MemoryBackend, SaveManager, migrate, importJson, SaveError } from '../../src/persistence/save';
import { SAVE_SCHEMA_VERSION } from '../../src/persistence/schema';
import { freshSave } from '../helpers';

describe('Lưu game', () => {
  it('IndexedDB: lưu, tải, nhiều slot, backup', async () => {
    const mgr = new SaveManager(new IdbBackend(indexedDB, 'test-db-' + Math.random()));
    const a = freshSave('warrior', 1);
    const b = { ...freshSave('mage', 2), slot: 2 };
    await mgr.save(a);
    await mgr.save(b);
    a.player.level = 7;
    await mgr.save(a);
    expect((await mgr.load(1))?.player.level).toBe(7);
    expect((await mgr.restoreBackup(1))?.player.level).toBe(1);
    const list = await mgr.list();
    expect(list.map((x) => x?.classId)).toEqual(['warrior', 'mage', undefined].map((x) => x ?? undefined).map((x, i) => (i === 2 ? undefined : x)));
  });

  it('migration v1 → hiện tại không mất dữ liệu', () => {
    const v2 = freshSave('ranger', 3);
    const v1: any = JSON.parse(JSON.stringify(v2));
    v1.schemaVersion = 1;
    delete v1.storage; delete v1.mounts.mounted; delete v1.settings.devFastTimers; delete v1.world.bossCooldowns;
    v1.player.gold = 12345;
    const m = migrate(v1);
    expect(m.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(m.player.gold).toBe(12345);
    expect(m.storage).toEqual([]);
    expect(m.settings.devFastTimers).toBe(false);
  });

  it('từ chối bản lưu hỏng / mới hơn, đọc lại backup khi bản chính hỏng', async () => {
    expect(() => importJson('xx')).toThrow(SaveError);
    expect(() => migrate({ schemaVersion: 999 })).toThrow(/mới hơn/);
    const be = new MemoryBackend();
    const mgr = new SaveManager(be);
    const s = freshSave();
    await mgr.save(s);
    await mgr.save(s);
    await be.put('slot:1', { broken: true });
    expect((await mgr.load(1))?.player.name).toBe('Tester');
  });
});

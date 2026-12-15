import { Rng } from '../core/rng';
import { DB } from '../data';
import { CLASS_CODE } from '../characters/hero';
import { createItem } from '../equipment/equipment';
import { HERO } from '../formation/formation';
import { todayKey } from '../quests/quests';
import { CITY_ZONE } from '../world/zones';
import { DEFAULT_SETTINGS, SAVE_SCHEMA_VERSION, type SaveData } from './schema';

export interface NewGameOptions {
  name: string;
  classId: SaveData['player']['classId'];
  gender: SaveData['player']['gender'];
  appearance?: Partial<SaveData['player']['appearance']>;
  slot?: number;
  seed?: number;
  now?: number;
}

export function newGame(o: NewGameOptions): SaveData {
  const now = o.now ?? Date.now();
  const seed = o.seed ?? (Math.random() * 2 ** 31) >>> 0;
  const rng = new Rng(seed);
  const code = CLASS_CODE[o.classId];
  const weapon = createItem(`eq_weapon_${code}_1`, 1, rng);
  const armor = createItem('eq_armor_1', 1, rng);
  const cls = DB.classes.get(o.classId);
  const city = DB.zones.get(CITY_ZONE);
  const slots: (string | null)[] = Array(9).fill(null);
  slots[DB.formations.get('iron_wall').coreSlot] = HERO;
  return {
    schemaVersion: SAVE_SCHEMA_VERSION, slot: o.slot ?? 1, createdAt: now, savedAt: now, playTimeSec: 0,
    player: {
      name: o.name.trim().slice(0, 16) || 'Hiệp Sĩ', classId: o.classId, gender: o.gender,
      appearance: { capeColor: o.appearance?.capeColor ?? cls.color, armorColor: o.appearance?.armorColor ?? '#ffffff' },
      level: 1, exp: 0, gold: 300, skillPoints: 0, skillLevels: {}, equipment: { weapon: weapon.uid, armor: armor.uid }, costumeVisible: true, titles: [], reputation: 0,
    },
    inventory: [weapon, armor, createItem('con_exp_book', 2, rng), createItem('mat_enhance_stone', 3, rng)],
    storage: [], pets: [],
    formation: { id: 'iron_wall', slots, levels: {} },
    album: {},
    quests: { active: [], completed: [], daily: { date: todayKey(now), done: [] } },
    emblems: { unlocked: [], levels: {}, active: null },
    mounts: { owned: [], active: null, mounted: false },
    world: { zoneId: CITY_ZONE, pos: [...city.spawn], unlockedZones: [CITY_ZONE], bossCooldowns: {} },
    stats: { battles: 0, wins: 0, losses: 0, kills: {}, totalKills: 0, bossKills: 0, summons: 0, enhances: 0, dmgDealt: 0 },
    achievements: [], flags: {}, settings: { ...DEFAULT_SETTINGS }, rngSeed: seed,
  };
}

// ------------------------------------------------------------------ Migration
type Migration = (d: any) => any;
/** MIGRATIONS[n] nâng dữ liệu từ phiên bản n lên n+1. Không bao giờ xoá dữ liệu người chơi. */
export const MIGRATIONS: Record<number, Migration> = {
  1: (d) => {
    // v1 → v2: thêm kho đồ, thú cưỡi có trạng thái cưỡi, cài đặt devFastTimers, hồi chiêu boss, danh hiệu.
    d.storage ??= [];
    d.mounts = { owned: d.mounts?.owned ?? [], active: d.mounts?.active ?? null, mounted: false };
    d.settings = { ...DEFAULT_SETTINGS, ...(d.settings ?? {}) };
    d.world = { ...d.world, bossCooldowns: d.world?.bossCooldowns ?? {}, unlockedZones: d.world?.unlockedZones ?? [CITY_ZONE] };
    d.player = { ...d.player, titles: d.player?.titles ?? [], reputation: d.player?.reputation ?? 0, costumeVisible: d.player?.costumeVisible ?? true };
    d.schemaVersion = 2;
    return d;
  },
};

export class SaveError extends Error {}

export function migrate(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') throw new SaveError('Dữ liệu lưu không hợp lệ');
  let d: any = JSON.parse(JSON.stringify(raw));
  let v = typeof d.schemaVersion === 'number' ? d.schemaVersion : 1;
  if (v > SAVE_SCHEMA_VERSION) throw new SaveError(`Bản lưu phiên bản ${v} mới hơn game (${SAVE_SCHEMA_VERSION}) — hãy cập nhật game`);
  while (v < SAVE_SCHEMA_VERSION) {
    const m = MIGRATIONS[v];
    if (!m) throw new SaveError(`Thiếu migration từ v${v}`);
    d = m(d);
    v = d.schemaVersion;
  }
  validateSave(d);
  return d as SaveData;
}

/** Kiểm tra cấu trúc tối thiểu và tham chiếu dữ liệu; vật phẩm/pet không còn trong DB được giữ nguyên nhưng báo cảnh báo. */
export function validateSave(d: any): string[] {
  const need = ['player', 'inventory', 'pets', 'formation', 'album', 'quests', 'emblems', 'mounts', 'world', 'stats', 'settings'];
  for (const k of need) if (d[k] == null) throw new SaveError(`Bản lưu thiếu trường "${k}"`);
  if (!DB.classes.find(d.player.classId)) throw new SaveError(`Nghề "${d.player.classId}" không tồn tại`);
  if (!Array.isArray(d.formation.slots) || d.formation.slots.length !== 9) throw new SaveError('Đội hình hỏng');
  const warnings: string[] = [];
  for (const it of d.inventory) if (!DB.items.find(it.itemId)) warnings.push(`Vật phẩm lạ: ${it.itemId}`);
  for (const p of d.pets) if (!DB.species.find(p.speciesId)) warnings.push(`Pet lạ: ${p.speciesId}`);
  if (!DB.zones.find(d.world.zoneId)) d.world.zoneId = CITY_ZONE;
  return warnings;
}

export function exportJson(save: SaveData): string {
  return JSON.stringify({ format: 'tan-lua-long-vuc-save', exportedAt: new Date().toISOString(), data: save }, null, 1);
}

export function importJson(text: string): SaveData {
  let obj: any;
  try { obj = JSON.parse(text); } catch { throw new SaveError('Tệp không phải JSON hợp lệ'); }
  if (obj?.format !== 'tan-lua-long-vuc-save' || !obj.data) throw new SaveError('Không phải tệp lưu của Tàn Lửa Long Vực');
  return migrate(obj.data);
}

// ------------------------------------------------------------------ Lưu trữ IndexedDB
export interface SlotMeta {
  slot: number;
  name: string;
  classId: string;
  level: number;
  zoneId: string;
  savedAt: number;
  playTimeSec: number;
}

export interface SaveBackend {
  get(key: string): Promise<unknown | undefined>;
  put(key: string, value: unknown): Promise<void>;
  del(key: string): Promise<void>;
  keys(): Promise<string[]>;
}

export class IdbBackend implements SaveBackend {
  private dbp: Promise<IDBDatabase>;
  constructor(private factory: IDBFactory = indexedDB, name = 'tan-lua-long-vuc') {
    this.dbp = new Promise((res, rej) => {
      const req = this.factory.open(name, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('saves');
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
  }
  private async tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await this.dbp;
    return new Promise((res, rej) => {
      const t = db.transaction('saves', mode);
      const r = fn(t.objectStore('saves'));
      t.oncomplete = () => res(r.result);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  }
  get(key: string) { return this.tx('readonly', (s) => s.get(key)); }
  async put(key: string, value: unknown) { await this.tx('readwrite', (s) => s.put(value, key)); }
  async del(key: string) { await this.tx('readwrite', (s) => s.delete(key)); }
  async keys() { return (await this.tx('readonly', (s) => s.getAllKeys())).map(String); }
}

export class MemoryBackend implements SaveBackend {
  m = new Map<string, unknown>();
  async get(k: string) { return this.m.has(k) ? structuredClone(this.m.get(k)) : undefined; }
  async put(k: string, v: unknown) { this.m.set(k, structuredClone(v)); }
  async del(k: string) { this.m.delete(k); }
  async keys() { return [...this.m.keys()]; }
}

/**
 * Dùng `primary` (IndexedDB) nếu mở được. Lần truy cập đầu tiên thăm dò bằng keys(): nếu thất bại
 * (vd. khung nhúng sandbox cấm IndexedDB) thì chuyển hẳn sang bộ nhớ tạm và gọi `onFallback` để báo
 * người chơi. Lỗi xảy ra SAU khi thăm dò thành công vẫn được ném ra bình thường, không âm thầm đổi kho.
 */
export class ProbedBackend implements SaveBackend {
  private chosen: Promise<SaveBackend>;
  constructor(primary: SaveBackend, onFallback: (err: unknown) => void) {
    this.chosen = primary.keys().then(
      () => primary,
      (err) => { onFallback(err); return new MemoryBackend(); },
    );
  }
  async get(k: string) { return (await this.chosen).get(k); }
  async put(k: string, v: unknown) { return (await this.chosen).put(k, v); }
  async del(k: string) { return (await this.chosen).del(k); }
  async keys() { return (await this.chosen).keys(); }
}

export const SLOT_COUNT = 3;

/**
 * Quản lý slot lưu. Mỗi lần ghi: bản cũ được chuyển sang khoá "backup" trước, nên một lần ghi hỏng
 * không làm mất dữ liệu. Autosave dùng cùng slot.
 */
export class SaveManager {
  constructor(private backend: SaveBackend) {}

  async save(data: SaveData, now = Date.now()) {
    const key = `slot:${data.slot}`;
    const prev = await this.backend.get(key);
    if (prev) await this.backend.put(`${key}:backup`, prev);
    data.savedAt = now;
    await this.backend.put(key, JSON.parse(JSON.stringify(data)));
  }

  async load(slot: number): Promise<SaveData | null> {
    const key = `slot:${slot}`;
    const raw = await this.backend.get(key);
    if (!raw) return null;
    try {
      return migrate(raw);
    } catch (e) {
      const bak = await this.backend.get(`${key}:backup`);
      if (bak) return migrate(bak);
      throw e;
    }
  }

  async restoreBackup(slot: number): Promise<SaveData | null> {
    const bak = await this.backend.get(`slot:${slot}:backup`);
    return bak ? migrate(bak) : null;
  }

  async list(): Promise<(SlotMeta | null)[]> {
    const out: (SlotMeta | null)[] = [];
    for (let i = 1; i <= SLOT_COUNT; i++) {
      const raw: any = await this.backend.get(`slot:${i}`);
      out.push(raw ? { slot: i, name: raw.player?.name, classId: raw.player?.classId, level: raw.player?.level, zoneId: raw.world?.zoneId, savedAt: raw.savedAt, playTimeSec: raw.playTimeSec ?? 0 } : null);
    }
    return out;
  }

  /** Xoá slot nhưng vẫn giữ bản backup (có thể khôi phục). */
  async remove(slot: number) {
    const raw = await this.backend.get(`slot:${slot}`);
    if (raw) await this.backend.put(`slot:${slot}:backup`, raw);
    await this.backend.del(`slot:${slot}`);
  }
}

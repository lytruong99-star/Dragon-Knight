import type { StatKey } from '../core/stats';
import type { EquipSlot } from '../data/schema';

export const SAVE_SCHEMA_VERSION = 2;

export interface ItemInstance {
  uid: string;
  itemId: string;
  qty: number;
  enhance: number;
  gems: (string | null)[];
  enchant?: { stat: StatKey; value: number };
  affixes: { stat: StatKey; value: number }[];
}

export type AptKey = 'hp' | 'patk' | 'matk' | 'pdef' | 'mdef' | 'spd';

export interface PetInstance {
  uid: string;
  speciesId: string;
  nickname?: string;
  level: number;
  exp: number;
  /** Tư chất: hệ số nhân 0.8–1.25 cho từng chỉ số. */
  aptitude: Record<AptKey, number>;
  /** Hệ số trưởng thành 0.9–1.2. */
  growth: number;
  skillLevels: Record<string, number>;
  /** uid vật phẩm Ấn Thú đang gắn. */
  sigil?: string;
  obtainedAt: number;
  training?: { startedAt: number; endsAt: number; exp: number };
}

export interface AlbumEntry {
  seen: boolean;
  defeated: number;
  challengeWon: boolean;
  summons: number;
  summoning?: { startedAt: number; endsAt: number };
}

export interface QuestProgress {
  id: string;
  progress: number[];
  acceptedAt: number;
}

export interface Settings {
  graphics: 'low' | 'medium' | 'high';
  musicVol: number;
  sfxVol: number;
  battleSpeed: 1 | 2 | 4;
  autoBattle: boolean;
  showDamage: boolean;
  cameraSens: number;
  /** Chế độ phát triển: rút ngắn thời gian triệu hồi (dùng cho kiểm thử). */
  devFastTimers: boolean;
}

export interface SaveData {
  schemaVersion: number;
  slot: number;
  createdAt: number;
  savedAt: number;
  playTimeSec: number;
  player: {
    name: string;
    classId: 'warrior' | 'mage' | 'ranger' | 'priest';
    gender: 'male' | 'female';
    appearance: { capeColor: string; armorColor: string };
    level: number;
    exp: number;
    gold: number;
    skillPoints: number;
    skillLevels: Record<string, number>;
    equipment: Partial<Record<EquipSlot, string>>;
    costume?: string;
    costumeVisible: boolean;
    title?: string;
    titles: string[];
    reputation: number;
  };
  inventory: ItemInstance[];
  storage: ItemInstance[];
  pets: PetInstance[];
  formation: { id: string; slots: (string | null)[]; levels: Record<string, number> };
  album: Record<string, AlbumEntry>;
  quests: { active: QuestProgress[]; completed: string[]; daily: { date: string; done: string[] } };
  emblems: { unlocked: string[]; levels: Record<string, number>; active: string | null };
  mounts: { owned: string[]; active: string | null; mounted: boolean };
  world: { zoneId: string; pos: [number, number]; unlockedZones: string[]; bossCooldowns: Record<string, number> };
  stats: { battles: number; wins: number; losses: number; kills: Record<string, number>; totalKills: number; bossKills: number; summons: number; enhances: number; dmgDealt: number };
  achievements: string[];
  flags: Record<string, boolean>;
  settings: Settings;
  rngSeed: number;
  /** Đấu Trường luyện tập (tùy chọn — không cần migration). */
  arena?: { date: string; wins: number; rating: number };
  /** Nhiệm vụ đang theo dõi trên HUD. */
  trackedQuest?: string;
}

export const DEFAULT_SETTINGS: Settings = {
  graphics: 'medium', musicVol: 0.5, sfxVol: 0.7, battleSpeed: 1, autoBattle: true, showDamage: true, cameraSens: 1, devFastTimers: false,
};

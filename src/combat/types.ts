import type { StatBlock } from '../core/stats';
import type { PassiveDef, StatusId } from '../data/schema';

export type Side = 'A' | 'B';
export type UnitKind = 'hero' | 'pet' | 'monster' | 'boss';

/** Đầu vào thuần dữ liệu cho một đơn vị chiến đấu — không phụ thuộc React hay three.js. */
export interface CombatantInput {
  uid: string;
  name: string;
  side: Side;
  /** Ô lưới 0..8: lane*3 + depth (depth 0 = tiền tuyến). */
  slot: number;
  level: number;
  kind: UnitKind;
  modelId: string;
  speciesId?: string;
  classId?: string;
  race?: string;
  stats: StatBlock;
  basicSkill: string;
  skills: { id: string; level: number }[];
  ultimate?: { id: string; level: number };
  rageThreshold: number;
  passives: PassiveDef[];
  bossAi?: string;
  startRage?: number;
}

export interface TeamEffects {
  healBonus?: number;
  burnOnCrit?: number;
  startShieldPct?: number;
  periodicCleanse?: number;
  dodgeAura?: number;
}

export interface BattleSetup {
  seed: number;
  a: CombatantInput[];
  b: CombatantInput[];
  teamA?: TeamEffects;
  teamB?: TeamEffects;
  maxRounds?: number;
  /** Tạo đơn vị tiếp viện (boss gọi quân). */
  summonFactory?: (speciesId: string, level: number, side: Side, slot: number) => CombatantInput;
}

export interface StatusInst {
  id: StatusId;
  turns: number;
  value: number;
  src: string;
}

export interface Unit extends CombatantInput {
  maxHp: number;
  hp: number;
  rage: number;
  shield: number;
  alive: boolean;
  statuses: StatusInst[];
  cooldowns: Record<string, number>;
  flags: Record<string, boolean>;
  dmgDealt: number;
  healDone: number;
  dmgTaken: number;
  summoned?: boolean;
}

export interface UnitSnapshot {
  uid: string;
  name: string;
  side: Side;
  slot: number;
  level: number;
  kind: UnitKind;
  modelId: string;
  speciesId?: string;
  classId?: string;
  maxHp: number;
  hp: number;
  rage: number;
  rageThreshold: number;
  shield: number;
}

export type BattleEvent =
  | { t: 'start'; units: UnitSnapshot[] }
  | { t: 'round'; round: number }
  | { t: 'turn'; uid: string }
  | { t: 'skip'; uid: string; reason: StatusId }
  | { t: 'action'; uid: string; skillId: string; skillName: string; kind: string; anim: string; vfx: string; targets: string[]; damageType: string; pattern: string }
  | { t: 'damage'; src: string; tgt: string; amount: number; crit: boolean; blocked: boolean; miss: boolean; dmgType: string; absorbed: number; hp: number; source: 'skill' | 'dot' | 'thorns' }
  | { t: 'heal'; src: string; tgt: string; amount: number; hp: number }
  | { t: 'shield'; src: string; tgt: string; amount: number; shield: number }
  | { t: 'status'; src: string; tgt: string; status: StatusId; turns: number }
  | { t: 'statusEnd'; tgt: string; status: StatusId }
  | { t: 'cleanse'; tgt: string; statuses: StatusId[] }
  | { t: 'rage'; uid: string; rage: number }
  | { t: 'death'; uid: string }
  | { t: 'revive'; uid: string; hp: number }
  | { t: 'summon'; unit: UnitSnapshot }
  | { t: 'phase'; uid: string; text: string }
  | { t: 'end'; winner: Side | 'draw'; rounds: number };

export interface ManualDecision {
  skillId: string;
  targetUid?: string;
}

export const DEBUFFS = new Set<StatusId>(['poison', 'burn', 'freeze', 'stun', 'slow', 'silence', 'petrify', 'curse', 'defDown', 'atkDown']);
export const HARD_CC = new Set<StatusId>(['stun', 'freeze', 'petrify']);

export const STATUS_INFO: Record<StatusId, { name: string; color: string; icon: string }> = {
  poison: { name: 'Trúng Độc', color: '#7bd34a', icon: '☠' },
  burn: { name: 'Bỏng', color: '#ff7a2f', icon: '🔥' },
  freeze: { name: 'Đóng Băng', color: '#8fe3ff', icon: '❄' },
  stun: { name: 'Choáng', color: '#ffd24a', icon: '✦' },
  slow: { name: 'Chậm', color: '#9aa8ff', icon: '⌛' },
  silence: { name: 'Câm Lặng', color: '#c58bff', icon: '⊘' },
  petrify: { name: 'Hóa Đá', color: '#b0a89a', icon: '◆' },
  curse: { name: 'Lời Nguyền', color: '#9b5bd6', icon: '✝' },
  atkUp: { name: 'Tăng Công', color: '#ff9a3c', icon: '▲' },
  matkUp: { name: 'Tăng Phép', color: '#b36bff', icon: '▲' },
  defUp: { name: 'Tăng Thủ', color: '#4aa3ff', icon: '⛨' },
  spdUp: { name: 'Tăng Tốc', color: '#6be0a8', icon: '»' },
  critUp: { name: 'Tăng Chí Mạng', color: '#ffcf4a', icon: '✧' },
  dodgeUp: { name: 'Tăng Né', color: '#a6f0ff', icon: '◌' },
  defDown: { name: 'Phá Giáp', color: '#ff5d5d', icon: '▼' },
  atkDown: { name: 'Giảm Công', color: '#ff8b8b', icon: '▼' },
  regen: { name: 'Hồi Phục', color: '#5fd068', icon: '✚' },
  taunt: { name: 'Khiêu Khích', color: '#ff6b6b', icon: '!' },
  enrage: { name: 'Cuồng Nộ', color: '#ff2d2d', icon: '♨' },
};

export const laneOf = (slot: number) => Math.floor(slot / 3);
export const depthOf = (slot: number) => slot % 3;
export const slotAt = (lane: number, depth: number) => lane * 3 + depth;

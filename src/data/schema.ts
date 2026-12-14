import { z } from 'zod';

/** Schema validation cho toàn bộ game data. Data Editor dùng các schema này để kiểm tra trước khi lưu. */
export const statBlockPartial = z
  .object({
    hp: z.number(), patk: z.number(), matk: z.number(), pdef: z.number(), mdef: z.number(), spd: z.number(),
    crit: z.number(), acc: z.number(), dodge: z.number(), block: z.number(), critDmg: z.number(),
  })
  .partial();

export const STATUS_IDS = [
  'poison', 'burn', 'freeze', 'stun', 'slow', 'silence', 'petrify', 'curse',
  'atkUp', 'matkUp', 'defUp', 'spdUp', 'critUp', 'dodgeUp', 'defDown', 'atkDown', 'regen', 'taunt', 'enrage',
] as const;
export const statusId = z.enum(STATUS_IDS);
export type StatusId = z.infer<typeof statusId>;

export const effectSchema = z.object({
  type: z.enum(['status', 'heal', 'shield', 'cleanse', 'revive', 'rage', 'summon']),
  status: statusId.optional(),
  /** % xác suất (0-100). Mặc định 100. */
  chance: z.number().min(0).max(100).optional(),
  duration: z.number().int().min(1).optional(),
  /** Hệ số theo chỉ số người dùng (heal/shield) hoặc % (buff) hoặc giá trị cố định (rage). */
  value: z.number().optional(),
  /** Tăng theo cấp kỹ năng. */
  valuePerLevel: z.number().optional(),
  target: z.enum(['hit', 'self', 'allies', 'lowestAlly', 'deadAlly', 'frontAlly']).optional(),
  minLevel: z.number().int().optional(),
  summonSpecies: z.string().optional(),
  /** Chỉ số gốc để tính heal/shield/revive: mặc định công phép người dùng. */
  basis: z.enum(['matk', 'patk', 'maxHp', 'targetMaxHp']).optional(),
});
export type EffectDef = z.infer<typeof effectSchema>;

export const passiveSchema = z.object({
  type: z.enum([
    'lowHpDefense', 'rageMagic', 'eagleEye', 'healBoost', 'regen', 'counter', 'thorns', 'packHunter',
    'poisonTouch', 'firstStrike', 'tough', 'enrageAtHalf', 'reinforcements', 'spellShield', 'manaFlow', 'burnTouch', 'evasive',
  ]),
  value: z.number(),
  value2: z.number().optional(),
  desc: z.string().optional(),
});
export type PassiveDef = z.infer<typeof passiveSchema>;

export const skillSchema = z.object({
  id: z.string(),
  name: z.string(),
  desc: z.string(),
  kind: z.enum(['basic', 'active', 'ultimate', 'passive']),
  damageType: z.enum(['physical', 'magical', 'none']).default('physical'),
  target: z.enum(['enemy', 'ally', 'self', 'deadAlly']).default('enemy'),
  pattern: z.enum(['single', 'row', 'column', 'area', 'all']).default('single'),
  priority: z.enum(['front', 'back', 'lowestHp', 'lowestHpPct', 'random', 'highestAtk', 'lane']).default('front'),
  power: z.number().default(1),
  powerPerLevel: z.number().default(0.05),
  hits: z.number().int().min(1).default(1),
  cooldown: z.number().int().min(0).default(0),
  /** Lượt đầu tiên có thể dùng (để kỹ năng không dùng ngay lượt 1). */
  initialCooldown: z.number().int().min(0).default(0),
  effects: z.array(effectSchema).default([]),
  maxLevel: z.number().int().min(1).default(10),
  unlockLevel: z.number().int().min(1).default(1),
  /** Điều kiện AI: dùng hồi máu khi đồng minh dưới ngưỡng HP%. */
  aiHealBelow: z.number().optional(),
  anim: z.enum(['melee', 'ranged', 'cast', 'buff', 'slam']).default('melee'),
  vfx: z.string().default('slash'),
  passive: passiveSchema.optional(),
});
export type SkillDef = z.infer<typeof skillSchema>;

export const classSchema = z.object({
  id: z.enum(['warrior', 'mage', 'ranger', 'priest']),
  name: z.string(),
  nameEn: z.string(),
  role: z.string(),
  weapon: z.string(),
  desc: z.string(),
  baseStats: statBlockPartial,
  growth: statBlockPartial,
  basicSkill: z.string(),
  skills: z.array(z.string()),
  ultimate: z.string(),
  passive: z.string(),
  /** Ngưỡng Rage cho Ultimate. Giá trị tham chiếu từ tư liệu cộng đồng — có thể cân bằng lại. */
  rageThreshold: z.number(),
  models: z.object({ male: z.string(), female: z.string() }),
  loadout: z.array(z.string()),
  mythicCostume: z.string(),
  color: z.string(),
});
export type ClassDef = z.infer<typeof classSchema>;

export const RACES = ['humanoid', 'beast', 'sprite', 'demon', 'dragonkin'] as const;
export const QUALITIES = ['white', 'green', 'blue', 'purple', 'orange', 'red'] as const;
export type Quality = (typeof QUALITIES)[number];

export const speciesSchema = z.object({
  id: z.string(),
  name: z.string(),
  race: z.enum(RACES),
  isBoss: z.boolean().default(false),
  quality: z.enum(QUALITIES),
  modelId: z.string(),
  role: z.string(),
  baseStats: statBlockPartial,
  growth: statBlockPartial,
  basicSkill: z.string(),
  skills: z.array(z.string()).default([]),
  ultimate: z.string().optional(),
  rageThreshold: z.number().default(100),
  passives: z.array(passiveSchema).default([]),
  capturable: z.boolean().default(true),
  summonCost: z.object({ gold: z.number(), items: z.array(z.object({ itemId: z.string(), qty: z.number() })).default([]) }),
  summonTimeSec: z.number().default(60),
  challengeLevel: z.number().default(5),
  zone: z.string(),
  desc: z.string(),
  lore: z.string().default(''),
  /** Thời gian chiến đấu: tên các clip animation trong model. */
  anims: z.object({ idle: z.string(), walk: z.string().optional(), attack: z.string().optional(), cast: z.string().optional(), hit: z.string().optional(), death: z.string().optional(), victory: z.string().optional() }),
  scale: z.number().default(1),
  /** Chiều cao hiển thị (mét) — renderer chuẩn hoá model theo giá trị này. */
  height: z.number().default(1.4),
  bossAi: z.string().optional(),
  drops: z.array(z.object({ itemId: z.string(), chance: z.number(), qty: z.number().default(1) })).default([]),
  expBase: z.number().default(20),
  goldBase: z.number().default(8),
  tint: z.string().optional(),
  /** true nếu model hiện tại chỉ là thay thế tạm thời (chưa có model riêng phù hợp). */
  placeholderModel: z.boolean().default(false),
});
export type SpeciesDef = z.infer<typeof speciesSchema>;

export const EQUIP_SLOTS = ['weapon', 'helm', 'armor', 'gloves', 'boots', 'legs', 'necklace', 'ring', 'accessory', 'cloak'] as const;
export type EquipSlot = (typeof EQUIP_SLOTS)[number];

export const itemSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['equipment', 'consumable', 'material', 'gem', 'sigil', 'costume', 'quest']),
  slot: z.enum(EQUIP_SLOTS).optional(),
  classReq: z.array(z.string()).optional(),
  levelReq: z.number().default(1),
  quality: z.enum(QUALITIES).default('white'),
  stats: statBlockPartial.default({}),
  setId: z.string().optional(),
  sockets: z.number().default(0),
  price: z.number().default(10),
  icon: z.string(),
  desc: z.string().default(''),
  /** Tiêu hao: hiệu ứng khi dùng. */
  use: z.object({ type: z.enum(['healHp', 'exp', 'gold', 'petExp', 'summonSpeed']), value: z.number() }).optional(),
  /** Trang phục: id costume. */
  costumeId: z.string().optional(),
  stackable: z.boolean().default(false),
});
export type ItemDef = z.infer<typeof itemSchema>;

export const objectiveSchema = z.object({
  type: z.enum(['talk', 'kill', 'collect', 'albumUnlock', 'summon', 'level', 'equip', 'defeatBoss', 'enterZone', 'formation', 'enhance', 'challenge', 'skillUp']),
  target: z.string().optional(),
  count: z.number().default(1),
  label: z.string(),
  zone: z.string().optional(),
});
export type ObjectiveDef = z.infer<typeof objectiveSchema>;

export const questSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['main', 'side', 'daily']),
  giver: z.string(),
  turnIn: z.string(),
  levelReq: z.number().default(1),
  prereq: z.array(z.string()).default([]),
  desc: z.string(),
  objectives: z.array(objectiveSchema),
  rewards: z.object({
    exp: z.number().default(0),
    gold: z.number().default(0),
    items: z.array(z.object({ itemId: z.string(), qty: z.number() })).default([]),
    pet: z.string().optional(),
    unlocks: z.array(z.string()).default([]),
    title: z.string().optional(),
  }),
  dialog: z.object({ start: z.array(z.string()), progress: z.string(), complete: z.array(z.string()) }),
});
export type QuestDef = z.infer<typeof questSchema>;

export const formationSchema = z.object({
  id: z.string(),
  name: z.string(),
  desc: z.string(),
  unlockLevel: z.number(),
  /** Các ô (0..8) được phép đặt quân. Ô = lane*3 + depth (depth 0 = tiền tuyến). */
  slots: z.array(z.number().int().min(0).max(8)),
  /** Ô "trận nhãn" nhận thêm thưởng. */
  coreSlot: z.number().int().min(0).max(8),
  bonus: statBlockPartial,
  coreBonus: statBlockPartial,
  bonusPerLevel: z.number().default(0.1),
});
export type FormationDef = z.infer<typeof formationSchema>;

export const emblemSchema = z.object({
  id: z.string(),
  name: z.string(),
  element: z.string(),
  desc: z.string(),
  color: z.string(),
  statPct: statBlockPartial,
  statPctPerLevel: statBlockPartial,
  drawback: statBlockPartial.default({}),
  teamEffect: z.object({ type: z.enum(['burnOnCrit', 'healBonus', 'startShield', 'periodicCleanse', 'dodgeAura']), value: z.number(), valuePerLevel: z.number().default(0) }),
  maxLevel: z.number().default(10),
  unlockLevel: z.number().default(1),
});
export type EmblemDef = z.infer<typeof emblemSchema>;

export const mountSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(['ground', 'flying']),
  modelId: z.string(),
  speed: z.number(),
  stats: statBlockPartial,
  unlockLevel: z.number(),
  price: z.number(),
  desc: z.string(),
  /** Chiều cao hiển thị (m). */
  scale: z.number().default(2),
  /** Độ cao yên = tỉ lệ so với chiều cao thú cưỡi. */
  seatHeight: z.number().default(0.6),
  anims: z.object({ idle: z.string(), move: z.string() }),
  available: z.boolean().default(true),
});
export type MountDef = z.infer<typeof mountSchema>;
export type MountInput = z.input<typeof mountSchema>;

export const npcSchema = z.object({
  id: z.string(),
  name: z.string(),
  title: z.string(),
  zone: z.string(),
  modelId: z.string(),
  pos: z.tuple([z.number(), z.number()]),
  rot: z.number().default(0),
  role: z.enum(['quest', 'shop', 'forge', 'summon', 'academy', 'storage', 'stable', 'farm', 'guild', 'fashion', 'arena', 'teleport', 'citizen']),
  greeting: z.string(),
  idleAnim: z.string().default('Idle'),
  wander: z.number().default(0),
  tint: z.string().optional(),
  loadout: z.array(z.string()).default([]),
});
export type NpcDef = z.infer<typeof npcSchema>;

export const zoneSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['SAFE', 'COMBAT']),
  levelRange: z.tuple([z.number(), z.number()]),
  desc: z.string(),
  music: z.string(),
  spawn: z.tuple([z.number(), z.number()]),
  unlock: z.object({ level: z.number(), quest: z.string().optional() }),
  implemented: z.boolean(),
  encounters: z
    .array(
      z.object({
        id: z.string(),
        species: z.string(),
        companions: z.array(z.string()).default([]),
        level: z.tuple([z.number(), z.number()]),
        groupSize: z.tuple([z.number(), z.number()]),
        center: z.tuple([z.number(), z.number()]),
        radius: z.number(),
        count: z.number(),
        respawnSec: z.number().default(25),
      }),
    )
    .default([]),
  boss: z.object({ species: z.string(), level: z.number(), pos: z.tuple([z.number(), z.number()]), escorts: z.array(z.string()).default([]), requiresQuest: z.string().optional(), cooldownSec: z.number().default(0) }).optional(),
  bgColor: z.string().default('#9cc7ff'),
  battleGround: z.string().default('grass'),
});
export type ZoneDef = z.infer<typeof zoneSchema>;
export type ZoneInput = z.input<typeof zoneSchema>;

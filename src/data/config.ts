/** Cấu hình cân bằng toàn cục (chỉnh được qua Game Data Editor). */
export const COMBAT_CONFIG = {
  maxRounds: 30,
  rageOnBasic: 25,
  rageOnSkill: 15,
  rageOnHit: 10,
  rageOnKill: 10,
  rageCap: 200,
  /** Hằng số giảm sát thương: def / (def + K0 + K1 * level). */
  defK0: 100,
  defK1: 8,
  variance: 0.08,
  blockReduction: 50,
  minHit: 30,
  burnHealReduction: 50,
  curseHealReduction: 50,
  slowDefault: 30,
};

export const PROGRESSION = {
  levelCap: 60,
  /** EXP cần để lên cấp L → L+1. */
  expToNext: (level: number) => Math.round(60 + 45 * Math.pow(level, 1.65)),
  petExpToNext: (level: number) => Math.round(50 + 38 * Math.pow(level, 1.6)),
  skillPointsPerLevel: 1,
  /** Số pet được ra trận theo cấp nhân vật. */
  petSlotsByLevel: [
    { level: 1, slots: 1 },
    { level: 4, slots: 2 },
    { level: 9, slots: 3 },
    { level: 13, slots: 4 },
  ],
  skillUpgradeGold: (lvl: number) => 40 * lvl * lvl,
  /** Pet đã khế ước mạnh hơn quái hoang cùng loài (HP/công/thủ). */
  petPowerMult: 1.25,
};

export const QUALITY_INFO = {
  white: { name: 'Thường', color: '#d9d9d9', mult: 0.92, aptitude: [0.8, 1.0] },
  green: { name: 'Tốt', color: '#5fd068', mult: 1.0, aptitude: [0.85, 1.05] },
  blue: { name: 'Hiếm', color: '#4aa3ff', mult: 1.08, aptitude: [0.9, 1.1] },
  purple: { name: 'Sử Thi', color: '#b36bff', mult: 1.18, aptitude: [0.95, 1.15] },
  orange: { name: 'Truyền Thuyết', color: '#ff9a3c', mult: 1.3, aptitude: [1.0, 1.2] },
  red: { name: 'Thần Thoại', color: '#ff4d4d', mult: 1.45, aptitude: [1.05, 1.25] },
} as const;

export const RACE_INFO = {
  humanoid: { name: 'Nhân Hình', en: 'Humanoid', color: '#e2b07a' },
  beast: { name: 'Dã Thú', en: 'Beast', color: '#9ccf6a' },
  sprite: { name: 'Tinh Linh', en: 'Sprite', color: '#7fd8ff' },
  demon: { name: 'Ác Ma', en: 'Demon', color: '#e0628a' },
  dragonkin: { name: 'Long Tộc', en: 'Dragonkin', color: '#ff8a3d' },
} as const;

export const ENHANCE = {
  maxLevel: 15,
  /** % thành công theo cấp hiện tại (0..14). Thất bại chỉ mất nguyên liệu, không giảm cấp, không vỡ đồ. */
  successRate: [100, 100, 95, 90, 85, 75, 65, 55, 45, 40, 35, 30, 25, 20, 15],
  stoneCost: (lvl: number) => 1 + Math.floor(lvl / 3),
  goldCost: (lvl: number, reqLevel: number) => Math.round((60 + reqLevel * 12) * (1 + lvl * 0.6)),
  /** Mỗi cấp cường hóa tăng % chỉ số gốc của trang bị. */
  statPctPerLevel: 8,
};

export const EMBLEM_UPGRADE = {
  essenceCost: (lvl: number) => lvl,
  goldCost: (lvl: number) => 300 * lvl,
};
